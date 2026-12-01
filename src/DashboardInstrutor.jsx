import React, {useEffect,useMemo,useState} from 'react';
import {BarChart3,FileSpreadsheet,RefreshCw,Upload,Users,FileText,AlertTriangle} from 'lucide-react';
import {instrutorAPI} from './supabase';
import {normalizarTexto,vincularPostagens} from './alunosMatching';
import {readSheet} from 'read-excel-file/browser';
import './dashboard.css';

const normaliza = normalizarTexto;
const cabecalho = s => normaliza(s).replace(/[^a-z0-9]/g,'');
const colunas = {
  nome:['nome','aluno','nomedoaluno','nomecompleto'],
  equipe:['equipe','grupo','turma'],
  posto_graduacao:['postograduacao','posto','graduacao','patente']
};
function linhasCsv(texto){
  const linhas=[];let linha=[],campo='',aspas=false;
  texto=texto.replace(/^\uFEFF/,'');
  const primeira=texto.split(/\r?\n/,1)[0]||'';
  const delimitador=(primeira.match(/;/g)||[]).length>(primeira.match(/,/g)||[]).length?';':',';
  for(let i=0;i<texto.length;i++){
    const c=texto[i];
    if(c==='"'&&aspas&&texto[i+1]==='"'){campo+='"';i++;}
    else if(c==='"')aspas=!aspas;
    else if(c===delimitador&&!aspas){linha.push(campo);campo='';}
    else if((c==='\n'||c==='\r')&&!aspas){if(c==='\r'&&texto[i+1]==='\n')i++;linha.push(campo);if(linha.some(v=>v.trim()))linhas.push(linha);linha=[];campo='';}
    else campo+=c;
  }
  if(aspas)throw new Error('CSV com aspas não fechadas.');
  linha.push(campo);if(linha.some(v=>v.trim()))linhas.push(linha);
  return linhas;
}
async function lerPlanilha(file){
  if(file.size>5*1024*1024)throw new Error('A planilha deve ter no máximo 5 MB.');
  const ext=file.name.split('.').pop()?.toLowerCase();
  let linhas;
  if(ext==='xlsx')linhas=await readSheet(file);
  else if(ext==='csv')linhas=linhasCsv(await file.text());
  else throw new Error('Selecione uma planilha .xlsx ou .csv.');
  if(linhas.length<2)throw new Error('A planilha precisa conter cabeçalho e alunos.');
  const indice={};
  Object.entries(colunas).forEach(([key,sinonimos])=>{indice[key]=linhas[0].findIndex(c=>sinonimos.includes(cabecalho(c)));});
  if(indice.nome<0||indice.equipe<0)throw new Error('Cabeçalho obrigatório: Nome e Equipe. Posto/Graduação é opcional.');
  const dados=linhas.slice(1).filter(r=>r.some(c=>String(c??'').trim())).map((r,i)=>{
    const nome=String(r[indice.nome]??'').trim(),equipe=String(r[indice.equipe]??'').trim();
    if(!nome||!equipe)throw new Error(`Linha ${i+2}: preencha Nome e Equipe.`);
    return {nome,equipe,posto_graduacao:indice.posto_graduacao<0?'':String(r[indice.posto_graduacao]??'').trim()};
  });
  if(!dados.length||dados.length>500)throw new Error('A planilha deve conter de 1 a 500 alunos por importação.');
  return dados;
}
const agrupar=(dados,chave)=>Object.entries(dados.reduce((acc,d)=>{const k=chave(d)||'Não informado';acc[k]=(acc[k]||0)+1;return acc;},{})).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'pt-BR'));
function Barras({titulo,items}){
  const max=Math.max(...items.map(x=>x[1]),1);
  return <section className="dash-panel"><h4>{titulo}</h4>{!items.length?<p className="dash-muted">Sem postagens registradas.</p>:items.map(([rotulo,n])=><div className="dash-bar-row" key={rotulo}><div className="dash-bar-label"><span title={rotulo}>{rotulo}</span><strong>{n}</strong></div><div className="dash-bar-track"><div className="dash-bar-fill" style={{width:`${n/max*100}%`}} role="img" aria-label={`${rotulo}: ${n} postagem(ns)`}/></div></div>)}</section>
}
export default function DashboardInstrutor({codigo}){
  const [dados,setDados]=useState(null),[erro,setErro]=useState(''),[aviso,setAviso]=useState('');
  const [carregando,setCarregando]=useState(false),[importando,setImportando]=useState(false),[arquivo,setArquivo]=useState(null);
  const [filtroEquipe,setFiltroEquipe]=useState('Todas');
  async function carregar(){setCarregando(true);setErro('');try{setDados(await instrutorAPI('dashboard-cicm',codigo));}catch(e){setErro(e.message);}finally{setCarregando(false);}}
  useEffect(()=>{carregar()},[codigo]);
  async function importar(e){
    e.preventDefault();setImportando(true);setErro('');setAviso('');
    try{
      if(!arquivo)throw new Error('Escolha uma planilha.');
      const alunos=await lerPlanilha(arquivo);
      const resultado=await instrutorAPI('importar-alunos',codigo,{alunos});
      setAviso(`${resultado.importados} aluno(s) importado(s) ou atualizado(s). Os já cadastrados foram preservados.`);
      setArquivo(null);e.target.reset();await carregar();
    }catch(err){setErro(err.message);}finally{setImportando(false);}
  }
  const resumo=useMemo(()=>{
    const alunos=(dados?.alunos||[]).filter(a=>a.ativo);
    const pedidos=dados?.pedidos||[];
    const equipes=['Todas',...new Set([...alunos.map(a=>a.equipe),...pedidos.map(p=>p.equipe)].filter(Boolean))].sort((a,b)=>a==='Todas'?-1:b==='Todas'?1:a.localeCompare(b,'pt-BR'));
    const filtrados=pedidos.filter(p=>filtroEquipe==='Todas'||normaliza(p.equipe)===normaliza(filtroEquipe));
    const alunosFiltrados=alunos.filter(a=>filtroEquipe==='Todas'||normaliza(a.equipe)===normaliza(filtroEquipe));
    const associadosTodos=vincularPostagens(alunos,pedidos);
    const associados=associadosTodos.filter(p=>filtroEquipe==='Todas'||normaliza(p.equipe)===normaliza(filtroEquipe));
    const autores=agrupar(associados,p=>p.aluno?.nome||`${p.nome} (não cadastrado)`);
    const semCadastro=associados.filter(p=>!p.aluno);
    const vinculadosPorNome=associados.filter(p=>p.criterio==='nome_unico');
    const ambiguos=associados.filter(p=>p.criterio==='ambiguo');
    const cadastradosComPostagem=new Set(associados.filter(p=>p.aluno).map(p=>p.aluno.id));
    return {equipes,alunosFiltrados,filtrados,autores,semCadastro,vinculadosPorNome,ambiguos,cadastradosComPostagem,
      categorias:agrupar(filtrados,p=>p.categoria),porEquipe:agrupar(filtrados,p=>p.equipe),porPosto:agrupar(alunosFiltrados,a=>a.posto_graduacao||'Não informado'),
      semPostagem:alunosFiltrados.filter(a=>!cadastradosComPostagem.has(a.id)),
      ultimos:[...associados].sort((a,b)=>String(b.criado_em).localeCompare(String(a.criado_em))).slice(0,20)};
  },[dados,filtroEquipe]);
  return <section className="dash-area">
    <div className="recados-heading"><div><h3>Dashboard dos instrutores</h3><p>Postagens dos alunos e tipos de documentos enviados. Acesso exclusivo da área do instrutor.</p></div><button className="light" type="button" onClick={carregar} disabled={carregando}><RefreshCw size={16}/>{carregando?'Atualizando...':'Atualizar'}</button></div>
    {erro&&<div className="alert error" role="alert"><AlertTriangle size={17}/>{erro}</div>}
    {aviso&&<div className="alert success" role="status">{aviso}</div>}
    <div className="dash-panel dash-import"><h4><FileSpreadsheet size={19}/> Importar cadastro de alunos</h4>
      <p className="dash-muted">Planilha .xlsx ou .csv com colunas <b>Nome</b>, <b>Equipe</b> e, opcionalmente, <b>Posto/Graduação</b>. Até 500 alunos por arquivo. Alunos existentes são atualizados sem apagar os demais.</p>
      <form onSubmit={importar} className="dash-upload"><input type="file" accept=".xlsx,.csv" onChange={e=>setArquivo(e.target.files?.[0]||null)} aria-label="Selecionar planilha de alunos"/><button type="submit" className="primary" disabled={importando||!arquivo}><Upload size={17}/>{importando?'Importando...':'Importar planilha'}</button></form>
      <a download="modelo_alunos_cicm.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent('Nome;Equipe;Posto/Graduação\r\nAluno Exemplo;Equipe Alfa;Soldado\r\n')}>Baixar modelo CSV</a>
    </div>
    <div className="dash-filters"><label>Equipe <select value={filtroEquipe} onChange={e=>setFiltroEquipe(e.target.value)}>{resumo.equipes.map(e=><option key={e} value={e}>{e}</option>)}</select></label></div>
    <div className="dash-kpis"><div><Users size={20}/><strong>{resumo.alunosFiltrados.length}</strong><span>Alunos cadastrados</span></div><div><FileText size={20}/><strong>{resumo.filtrados.length}</strong><span>Postagens</span></div><div><BarChart3 size={20}/><strong>{resumo.cadastradosComPostagem.size}</strong><span>Alunos que postaram</span></div><div><AlertTriangle size={20}/><strong>{resumo.semCadastro.length}</strong><span>Postagens sem aluno vinculado</span></div></div>
    <div className="dash-grid"><Barras titulo="Postagens por aluno" items={resumo.autores.slice(0,30)}/><Barras titulo="Tipos de postagem" items={resumo.categorias}/><Barras titulo="Postagens por equipe" items={resumo.porEquipe}/><Barras titulo="Alunos por posto/graduação" items={resumo.porPosto}/><section className="dash-panel"><h4>Alunos sem postagem identificada ({resumo.semPostagem.length})</h4><div className="dash-scroll">{resumo.semPostagem.length?resumo.semPostagem.map(a=><p key={a.id}>{a.nome} <small>· {a.equipe}</small></p>):<p className="dash-muted">Nenhum nesta seleção.</p>}</div></section></div>
    <section className="dash-panel"><h4>Últimas postagens</h4><div className="dash-table-scroll"><table className="dash-table"><thead><tr><th>Data</th><th>Aluno informado</th><th>Equipe</th><th>Categoria</th><th>Cadastro</th></tr></thead><tbody>{resumo.ultimos.map(p=><tr key={p.id}><td>{new Date(p.criado_em).toLocaleDateString('pt-BR')}</td><td>{p.nome}</td><td>{p.equipe}</td><td>{p.categoria}</td><td>{p.criterio==='nome_e_equipe'?'Vinculado':p.criterio==='nome_unico'?'Vinculado por nome único':p.criterio==='apelido_confirmado'?'Apelido confirmado':p.criterio==='ambiguo'?'Nome ambíguo':'Não identificado'}</td></tr>)}</tbody></table></div>{!resumo.ultimos.length&&<p className="dash-muted">Nenhuma postagem para exibir.</p>}</section>
    <p className="dash-muted">Nomes são comparados sem acentos, pontuação, diferenças de maiúsculas e qualificações de posto/graduação (ex.: Cap. QOEM PM Isabele Prestes Kozak = Isabele Prestes Kozak). O apelido CAP SIMOES foi associado, por confirmação, a Alex Ferreira Simões. A vinculação prioriza nome e equipe; quando a equipe/OPM diverge, usa apenas um nome que seja único no cadastro. Nomes ambíguos não são vinculados automaticamente. O relatório considera pedidos/relatórios enviados, não as leituras de recados.</p><p className="dash-muted">Vinculadas por nome único (equipe diferente): {resumo.vinculadosPorNome.length}. Postagens com nome ambíguo para revisão: {resumo.ambiguos.length}.</p>
  </section>;
}

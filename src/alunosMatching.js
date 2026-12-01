// Padronização do vínculo de postagens sem alterar os nomes exibidos no cadastro.
export function normalizarTexto(valor) {
  return String(valor ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

// Remover somente prefixos de posto/graduação no INÍCIO do campo nome.
// "cap. simões" e "Simões" ficam iguais, mas "Capistrano" não perde letras.
export function normalizarNome(valor) {
  let nome = normalizarTexto(valor);
  const prefixo = /^(?:(?:1|2|3)\s*(?:o|a)?\s*)?(?:soldado|sd|cabo|cb|(?:sub\s*tenente|subten|st)|(?:sargento|sgt)|(?:tenente\s*coronel|ten\s*cel|tc)|(?:tenente|ten)|(?:capitao|cap)|(?:major|maj)|(?:coronel|cel))\s+/;
  // Pode haver mais de um prefixo (ex.: "1º Ten PM João").
  for (let i=0;i<2;i++) {
    const anterior=nome;
    nome=nome.replace(prefixo,'').replace(/^pm\s+/, '');
    if(nome===anterior)break;
  }
  // Qualificações profissionais no início do nome, não fazem parte do nome civil.
  nome=nome.replace(/^(?:(?:qoem|qopm|qppm|qpm|qoe)\s+)?pm\s+/, '');
  nome=nome.replace(/^(?:qoem|qopm|qppm|qpm|qoe)\s+/, '');
  return nome;
}

// Apelidos/nomes abreviados CONFIRMADOS pelos instrutores.
// Não usar correspondência por sobrenome indiscriminadamente: pode identificar outra pessoa.
const APELIDOS_CONFIRMADOS = new Map([
  ['simoes', 'alex ferreira simoes'],
]);

// A OPM cadastrada pode ser diferente da equipe digitada na postagem.
// Nesses casos, aceita nome único entre os alunos, nunca nomes duplicados.
export function vincularPostagens(alunos, pedidos) {
  const porNomeEquipe = new Map();
  const porNome = new Map();
  for (const aluno of alunos) {
    const nome=normalizarNome(aluno.nome);
    const equipe=normalizarTexto(aluno.equipe);
    if (!nome)continue;
    const par=`${nome}|${equipe}`;
    porNomeEquipe.set(par,[...(porNomeEquipe.get(par)||[]),aluno]);
    porNome.set(nome,[...(porNome.get(nome)||[]),aluno]);
  }
  return pedidos.map(p=>{
    const nome=normalizarNome(p.nome);
    const equipe=normalizarTexto(p.equipe);
    const naEquipe=porNomeEquipe.get(`${nome}|${equipe}`)||[];
    const apenasNome=porNome.get(nome)||[];
    let aluno=null,criterio='nao_identificado';
    if(naEquipe.length===1){aluno=naEquipe[0];criterio='nome_e_equipe';}
    else if(naEquipe.length>1){criterio='ambiguo';}
    else if(apenasNome.length===1){aluno=apenasNome[0];criterio='nome_unico';}
    else if(apenasNome.length>1){criterio='ambiguo';}
    // Só aplica apelido autorizado caso não exista correspondência exata
    // e o destino identifique um único aluno no cadastro.
    if(!aluno && criterio==='nao_identificado') {
      const destino=APELIDOS_CONFIRMADOS.get(nome);
      if(destino){
        const candidatos=porNome.get(destino)||[];
        if(candidatos.length===1){aluno=candidatos[0];criterio='apelido_confirmado';}
        else if(candidatos.length>1){criterio='ambiguo';}
      }
    }
    return {...p,aluno,criterio};
  });
}

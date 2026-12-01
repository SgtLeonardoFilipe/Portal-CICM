# Portal CICM — Dashboard exclusivo de instrutores

Esta versão parte do Portal CICM com anexos 100 MB e preserva os pedidos, respostas e mural de recados.

## Instalação

1. Faça backup da pasta existente. Substitua os arquivos pelos deste ZIP, **sem apagar seu `.env`**.
2. No Supabase do CICM (`ighfivcwykpyqfluifnf`), abra o SQL Editor e execute `supabase/migracao_dashboard_alunos.sql`.
3. Na pasta do projeto, execute `npm install`, depois `npm run build`. O `npm install` atualizará o `package-lock.json` com a dependência `read-excel-file`. Faça o commit do lock atualizado junto com o código.
4. Confirme que o CLI está conectado ao CICM e publique:
   `npx supabase functions deploy area-instrutor --project-ref ighfivcwykpyqfluifnf --no-verify-jwt`
5. Abra `/instrutores` e entre com o código. Aparecerá uma aba **Dashboard**.
6. Envie `.xlsx` ou `.csv` com os cabeçalhos `Nome`, `Equipe` e opcionalmente `Posto/Graduação`.

## O que os gráficos contam

- **Postagens por aluno**: pedidos ou relatórios enviados em `cicm_portal_pedidos`.
- **Tipos**: valores da coluna `categoria` do pedido.
- **Por equipe** e **alunos sem postagem identificada**.
- **Postagens não vinculadas**: nome + equipe do formulário não encontrados na planilha.
- Respostas de instrutores e leitura de recados não entram nesses totais.

## Privacidade

A tabela `cicm_portal_alunos` não permite acesso por `anon` ou `authenticated` e possui RLS ativado. Os dados e estatísticas são consultados exclusivamente pela Edge Function após validar o código de instrutor. Não use apenas CSS para esconder o Dashboard.

## Limites

Até 500 alunos e 5 MB por arquivo de importação; importações sucessivas preservam registros prévios e atualizam alunos com o mesmo nome + equipe normalizados. O dashboard recupera até 20 mil postagens históricas e 5 mil alunos; acima disso, adicionar paginação no backend. `Posto/Graduação` é apenas cadastro, não é inferido das postagens.

**Atenção ao modelo:** as linhas `Aluno Exemplo` e `Outro Exemplo` são fictícias; exclua-as da planilha antes da importação.

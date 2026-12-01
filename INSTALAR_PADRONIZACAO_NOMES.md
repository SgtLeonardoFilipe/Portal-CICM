# Portal CICM — padronização de nomes no Dashboard

Esta versão mantém o dashboard privado e os recursos anteriores.

## Atualização
1. Faça backup da pasta do Portal CICM.
2. Copie os arquivos desta versão para o projeto, preservando o `.env` e os dados do Supabase.
3. Execute `npm install` e `npm run build`.
4. Reinicie o Vite (`npm run dev`).
5. Abra `/instrutores`, autentique-se e abra Dashboard.

**Não precisa executar SQL nem publicar a função `area-instrutor` novamente:** a mudança ocorre somente no cruzamento de dados exibido no Dashboard.

## Regras de associação
- Ignora maiúsculas, acentos, pontuação, espaços repetidos e prefixos de posto/graduação no início dos nomes.
- Prioriza nome normalizado + equipe normalizada.
- Caso a equipe do pedido seja diferente da OPM cadastrada, vincula pelo nome somente quando há um único aluno cadastrado com aquele nome normalizado.
- Se vários alunos compartilham um mesmo nome normalizado, a postagem fica marcada como **Nome ambíguo**, sem associação automática.
- Não inventa correspondências para nomes abreviados, apelidos ou apenas sobrenomes de alunos cadastrados com nome completo.
- Os nomes originais da planilha não são alterados no banco.

**Importante:** ainda não há identificador individual nos envios (CPF, matrícula ou ID do aluno). Para eliminar ambiguidades com total confiabilidade, o ideal é que novos pedidos sejam feitos com seleção do aluno cadastrado.

# Portal CICM — atualização de vínculos dos alunos

## Corrigido
- `Cap. QOEM PM Isabele Prestes Kozak` é reconhecida como `Isabele Prestes Kozak` (remoção de posto e qualificação).
- `CAP SIMOES` é vinculado a `Alex Ferreira Simões` por uma associação explícita confirmada pelo instrutor.
- Permanecem as regras anteriores de comparação por nome e equipe e proteção contra homônimos.
- Os nomes originais das postagens e do cadastro continuam intactos.

## Instalar
Faça backup de seu projeto CICM. Copie **src/alunosMatching.js** e **src/DashboardInstrutor.jsx** para a pasta `src` do projeto. Os outros arquivos do ZIP são incluídos para referência e não precisam ser substituídos. Execute `npm run build`, depois reinicie `npm run dev` e abra Área do Instrutor → Dashboard. **Não é necessário SQL nem deploy da Edge Function** para este ajuste visual.

## Observação
A identificação por apelido depende de existir somente um cadastro do nome completo `Alex Ferreira Simões`. Caso existam alunos com o mesmo nome completo, essa correspondência não é automática. Para novos casos de apelidos, acrescente apenas correspondências confirmadas à lista `APELIDOS_CONFIRMADOS` em `src/alunosMatching.js`.

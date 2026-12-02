# Portal CICM — liberar qualquer extensão de arquivo

A versão preserva o Dashboard dos Instrutores, a associação de nomes e os recados.

## O que mudou
- **Postagens dos alunos:** aceita qualquer extensão, limite de 15 MiB por arquivo.
- **Respostas dos instrutores:** aceita qualquer extensão, limite de 15 MiB por arquivo.
- **Anexos de recados:** aceita qualquer extensão, limite de 100 MiB por arquivo e até cinco por envio (sujeito ao limite global do Supabase).
- Os arquivos são armazenados sob caminhos UUID sem extensão e enviados como `application/octet-stream`, para favorecer download em vez de visualização/execução automática. O nome original do arquivo continua no cadastro e no download.

## Instalação
1. Faça backup do projeto e do banco. Preserve seu `.env` atual.
2. Substitua os arquivos do projeto pelos deste ZIP.
3. No **SQL Editor** do projeto CICM (`ighfivcwykpyqfluifnf`), execute `supabase/migracao_qualquer_extensao.sql`. A migração é idempotente e preserva registros anteriores.
4. Verifique em Storage > Buckets que `cicm_publico`, `cicm_respostas_privado` e `cicm_recados_privado` estão configurados para **Any MIME type**.
5. Rode `npm install` e `npm run build`.
6. Publique a Edge Function: `npx supabase functions deploy area-instrutor --project-ref ighfivcwykpyqfluifnf --no-verify-jwt`.
7. Teste uma postagem, uma resposta e um recado com um arquivo de extensão não tradicional, por exemplo `.zip`, confirmando o download.

## Atenção
- A alteração é **de extensão**, não de tamanho. Pedidos e respostas continuam com 15 MiB.
- Anexos do mural acima do limite global do plano Supabase continuarão recebendo erro 413. No plano Free, o máximo global por arquivo pode impedir o upload de 100 MiB.
- **Qualquer extensão** não significa que arquivos enviados são seguros. Não abra anexos executáveis desconhecidos.
- Postagens dos alunos e arquivos publicados podem ser baixados pela turma; utilize apenas conteúdo apropriado para compartilhamento.
- O dashboard continua exclusivo da Área do Instrutor.

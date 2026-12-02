-- Portal CICM: aceita qualquer extensão em pedidos e respostas (até 15 MiB cada).
-- Mural mantém o limite já configurado de 100 MiB, sujeito ao limite global do plano.
-- Execute SOMENTE no SQL Editor do projeto CICM ighfivcwykpyqfluifnf.
-- Não altera nem remove registros anteriores.
BEGIN;

-- Nomes armazenados são os originais; caminhos novos são UUIDs sem extensão.
-- Aceitamos também caminhos antigos, com extensões, para preservar o histórico.
ALTER TABLE public.cicm_portal_pedidos
  DROP CONSTRAINT IF EXISTS cicm_portal_pedidos_arquivo_path_check;
ALTER TABLE public.cicm_portal_pedidos
  ADD CONSTRAINT cicm_portal_pedidos_arquivo_path_check
  CHECK (arquivo_path ~ '^pedidos/[0-9a-f-]{36}(\.[A-Za-z0-9]{1,20})?$');

ALTER TABLE public.cicm_portal_respostas
  DROP CONSTRAINT IF EXISTS cicm_portal_respostas_arquivo_path_check;
ALTER TABLE public.cicm_portal_respostas
  ADD CONSTRAINT cicm_portal_respostas_arquivo_path_check
  CHECK (arquivo_path ~ '^(privado|respostas)/[0-9a-f-]{36}(\.[A-Za-z0-9]{1,20})?$');

-- Sem restrição de MIME; arquivos são enviados como application/octet-stream.
-- Preserve o limite de 15 MiB já utilizado nos dois buckets.
UPDATE storage.buckets SET allowed_mime_types = NULL
WHERE id IN ('cicm_publico','cicm_respostas_privado');

-- Os alunos continuam podendo inserir apenas em pedidos/UUID, sem editar/excluir.
-- Não amplia as permissões de autenticação nem permite upload no bucket privado.
DROP POLICY IF EXISTS "cicm_upload_publico" ON storage.objects;
CREATE POLICY "cicm_upload_publico" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'cicm_publico'
    AND name ~ '^pedidos/[0-9a-f-]{36}$');

-- Anexos do mural: libera todas as extensões/MIMEs sem mudar privacidade.
UPDATE storage.buckets SET allowed_mime_types = NULL
WHERE id = 'cicm_recados_privado';

COMMIT;
NOTIFY pgrst, 'reload schema';

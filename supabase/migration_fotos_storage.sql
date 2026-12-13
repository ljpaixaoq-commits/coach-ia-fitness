-- ==========================================================================
-- MIGRATION: BUCKET DE FOTOS DE EVOLUÇÃO (Supabase Storage)
-- Cria o bucket `fotos` (público) e libera leitura/upload/update/delete
-- pela chave anon -- o app usa autenticação própria (contas_usuario),
-- sem Supabase Auth, então as fotos são públicas e qualquer usuário
-- autenticado pelo app (chave anon) pode enviar e apagar arquivos.
-- Idempotente: pode rodar quantas vezes quiser sem erro.
-- Se este bucket não existir, o app ainda salva a foto como data URL
-- (base64) na coluna `url_foto`, porém ocupa espaço no banco.
-- ==========================================================================

insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do update set public = true;

drop policy if exists "fotos public read" on storage.objects;
create policy "fotos public read" on storage.objects
  for select using (bucket_id = 'fotos');

drop policy if exists "fotos anon upload" on storage.objects;
create policy "fotos anon upload" on storage.objects
  for insert with check (bucket_id = 'fotos');

drop policy if exists "fotos anon update" on storage.objects;
create policy "fotos anon update" on storage.objects
  for update using (bucket_id = 'fotos');

drop policy if exists "fotos anon delete" on storage.objects;
create policy "fotos anon delete" on storage.objects
  for delete using (bucket_id = 'fotos');

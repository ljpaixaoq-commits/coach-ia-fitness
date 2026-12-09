-- ==========================================================================
-- MIGRATION: PERFIL PROFESSOR E VÍNCULO ALUNO -> PROFESSOR
-- Adiciona a coluna `professor_id` na tabela `perfis`.
-- O aluno escolhe o professor no cadastro ou depois em Perfil > Professor.
-- Idempotente: pode rodar quantas vezes quiser sem erro.
-- ==========================================================================
ALTER TABLE IF EXISTS perfis
    ADD COLUMN IF NOT EXISTS professor_id TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_perfis_professor'
    ) THEN
        ALTER TABLE perfis
            ADD CONSTRAINT fk_perfis_professor
            FOREIGN KEY (professor_id) REFERENCES perfis(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_perfis_professor ON perfis(professor_id);

-- ====================================================================
-- WEBCAD PRO - SUPABASE DATABASE & STORAGE BUCKET CONFIGURATION
-- Copie e cole este script no Editor SQL do seu Painel do Supabase
-- (Supabase Dashboard -> SQL Editor -> New Query -> Run)
-- ====================================================================

-- 1. CRIAR O BUCKET DE ARMAZENAMENTO PARA OBJETOS 3D (.GLB) E TEXTURAS
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'custom-cad-objects',
  'custom-cad-objects',
  true,
  52428800, -- 50 MB limite por arquivo
  ARRAY['model/gltf-binary', 'model/gltf+json', 'image/jpeg', 'image/png', 'image/webp', 'application/octet-stream']
)
ON CONFLICT (id) DO UPDATE SET public = true;


-- 2. POLITICAS DE SEGURANÇA (RLS) PARA O BUCKET 'custom-cad-objects'

-- Permitir leitura pública dos modelos 3D e texturas
CREATE POLICY "Permitir Leitura Pública de Objetos 3D"
ON storage.objects FOR SELECT
USING (bucket_id = 'custom-cad-objects');

-- Permitir upload de arquivos no bucket (usuários autenticados ou anônimos)
CREATE POLICY "Permitir Upload de Objetos 3D"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'custom-cad-objects');

-- Permitir atualização dos arquivos no bucket
CREATE POLICY "Permitir Atualização de Objetos 3D"
ON storage.objects FOR UPDATE
USING (bucket_id = 'custom-cad-objects');

-- Permitir exclusão dos arquivos no bucket
CREATE POLICY "Permitir Exclusão de Objetos 3D"
ON storage.objects FOR DELETE
USING (bucket_id = 'custom-cad-objects');


-- 3. TABELA PARA BIBLIOTECA DE OBJETOS CAD CUSTOMIZADOS DO USUÁRIO
CREATE TABLE IF NOT EXISTS public.custom_cad_objects (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  category TEXT NOT NULL,
  base_tool TEXT NOT NULL,
  glb_model_url TEXT,
  dimensions JSONB DEFAULT '{"width": 1.0, "height": 1.0}'::jsonb,
  color TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ativar RLS na tabela custom_cad_objects
ALTER TABLE public.custom_cad_objects ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para a tabela custom_cad_objects

-- Leitura: Usuário visualiza seus próprios objetos ou objetos públicos
CREATE POLICY "Usuários leem seus próprios objetos 3D"
ON public.custom_cad_objects FOR SELECT
USING (auth.uid() = user_id OR user_id IS NULL);

-- Inserção: Usuário pode criar novos objetos 3D
CREATE POLICY "Usuários criam seus próprios objetos 3D"
ON public.custom_cad_objects FOR INSERT
WITH CHECK (auth.uid() = user_id OR auth.uid() IS NOT NULL);

-- Atualização: Usuário pode atualizar seus objetos 3D
CREATE POLICY "Usuários atualizam seus próprios objetos 3D"
ON public.custom_cad_objects FOR UPDATE
USING (auth.uid() = user_id);

-- Exclusão: Usuário pode deletar seus objetos 3D
CREATE POLICY "Usuários deletam seus próprios objetos 3D"
ON public.custom_cad_objects FOR DELETE
USING (auth.uid() = user_id);

-- Índice para busca rápida por usuário
CREATE INDEX IF NOT EXISTS idx_custom_cad_objects_user_id ON public.custom_cad_objects(user_id);


-- 4. TABELA PARA PROJETOS DE CAD DO USUÁRIO (USER PROJECTS)
CREATE TABLE IF NOT EXISTS public.user_projects (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  area NUMERIC DEFAULT 0,
  rooms_count INT DEFAULT 0,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ativar RLS na tabela user_projects
ALTER TABLE public.user_projects ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para user_projects
CREATE POLICY "Usuários leem seus próprios projetos CAD"
ON public.user_projects FOR SELECT
USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Usuários criam seus próprios projetos CAD"
ON public.user_projects FOR INSERT
WITH CHECK (auth.uid() = user_id OR auth.uid() IS NOT NULL);

CREATE POLICY "Usuários atualizam seus próprios projetos CAD"
ON public.user_projects FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Usuários deletam seus próprios projetos CAD"
ON public.user_projects FOR DELETE
USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_user_projects_user_id ON public.user_projects(user_id);

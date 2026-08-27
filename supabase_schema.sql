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

DROP POLICY IF EXISTS "Permitir Leitura Pública de Objetos 3D" ON storage.objects;
CREATE POLICY "Permitir Leitura Pública de Objetos 3D"
ON storage.objects FOR SELECT
USING (bucket_id = 'custom-cad-objects');

DROP POLICY IF EXISTS "Permitir Upload de Objetos 3D" ON storage.objects;
CREATE POLICY "Permitir Upload de Objetos 3D"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'custom-cad-objects');

DROP POLICY IF EXISTS "Permitir Atualização de Objetos 3D" ON storage.objects;
CREATE POLICY "Permitir Atualização de Objetos 3D"
ON storage.objects FOR UPDATE
USING (bucket_id = 'custom-cad-objects');

DROP POLICY IF EXISTS "Permitir Exclusão de Objetos 3D" ON storage.objects;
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

DROP POLICY IF EXISTS "Usuários leem seus próprios objetos 3D" ON public.custom_cad_objects;
CREATE POLICY "Usuários leem seus próprios objetos 3D"
ON public.custom_cad_objects FOR SELECT
USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Usuários criam seus próprios objetos 3D" ON public.custom_cad_objects;
CREATE POLICY "Usuários criam seus próprios objetos 3D"
ON public.custom_cad_objects FOR INSERT
WITH CHECK (auth.uid() = user_id OR auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Usuários atualizam seus próprios objetos 3D" ON public.custom_cad_objects;
CREATE POLICY "Usuários atualizam seus próprios objetos 3D"
ON public.custom_cad_objects FOR UPDATE
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários deletam seus próprios objetos 3D" ON public.custom_cad_objects;
CREATE POLICY "Usuários deletam seus próprios objetos 3D"
ON public.custom_cad_objects FOR DELETE
USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_custom_cad_objects_user_id ON public.custom_cad_objects(user_id);


-- 4. TABELA PARA PROJETOS DE CAD DO USUÁRIO (USER PROJECTS)
CREATE TABLE IF NOT EXISTS public.user_projects (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  area NUMERIC DEFAULT 0,
  rooms_count INT DEFAULT 0,
  data JSONB NOT NULL,
  in_portfolio BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Garantir adição da coluna in_portfolio caso a tabela já existisse
ALTER TABLE public.user_projects ADD COLUMN IF NOT EXISTS in_portfolio BOOLEAN DEFAULT false;

-- Ativar RLS na tabela user_projects
ALTER TABLE public.user_projects ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para user_projects (permitindo leitura pública de projetos no portfólio)
DROP POLICY IF EXISTS "Usuários leem seus próprios projetos CAD" ON public.user_projects;
CREATE POLICY "Usuários leem seus próprios projetos CAD"
ON public.user_projects FOR SELECT
USING (auth.uid() = user_id OR user_id IS NULL OR in_portfolio = true OR (data->>'inPortfolio')::boolean = true);

DROP POLICY IF EXISTS "Usuários criam seus próprios projetos CAD" ON public.user_projects;
CREATE POLICY "Usuários criam seus próprios projetos CAD"
ON public.user_projects FOR INSERT
WITH CHECK (auth.uid() = user_id OR auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Usuários atualizam seus próprios projetos CAD" ON public.user_projects;
CREATE POLICY "Usuários atualizam seus próprios projetos CAD"
ON public.user_projects FOR UPDATE
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários deletam seus próprios projetos CAD" ON public.user_projects;
CREATE POLICY "Usuários deletam seus próprios projetos CAD"
ON public.user_projects FOR DELETE
USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_user_projects_user_id ON public.user_projects(user_id);


-- 5. TABELA DE PERFIS DE USUÁRIOS (USER PROFILES)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  profession TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  avatar_url TEXT,
  plan TEXT DEFAULT 'enterprise',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir Leitura Pública de Perfis" ON public.user_profiles;
CREATE POLICY "Permitir Leitura Pública de Perfis"
ON public.user_profiles FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Usuários gerenciam seu próprio perfil" ON public.user_profiles;
CREATE POLICY "Usuários gerenciam seu próprio perfil"
ON public.user_profiles FOR ALL
USING (auth.uid() = id);

CREATE INDEX IF NOT EXISTS idx_user_profiles_slug ON public.user_profiles(slug);


-- 6. TABELA DE CLIENTES (CLIENTS MANAGEMENT)
CREATE TABLE IF NOT EXISTS public.clients (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  company TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuários gerenciam seus próprios clientes" ON public.clients;
CREATE POLICY "Usuários gerenciam seus próprios clientes"
ON public.clients FOR ALL
USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_clients_user_id ON public.clients(user_id);

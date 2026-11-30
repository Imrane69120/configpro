-- Modèle configPRO : une table protégée par la RLS (Row Level Security, les règles d'accès ligne par ligne).
-- Chaque utilisateur ne voit et ne modifie que ses propres lignes.
-- Pour une nouvelle table : copie ce modèle, change le nom et les colonnes, garde la RLS et les policies.

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contenu text not null,
  created_at timestamptz not null default now()
);

-- Sans cette ligne, n'importe qui peut lire la table avec la clé publique du site.
alter table public.notes enable row level security;

-- Lire ses notes.
create policy "lire ses notes" on public.notes
  for select to authenticated using ((select auth.uid()) = user_id);

-- Ajouter une note à son nom.
create policy "ajouter ses notes" on public.notes
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Modifier ses notes.
create policy "modifier ses notes" on public.notes
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Supprimer ses notes.
create policy "supprimer ses notes" on public.notes
  for delete to authenticated using ((select auth.uid()) = user_id);

#!/usr/bin/env bash
set -euo pipefail
git init -q
mkdir -p supabase/migrations
printf 'create table public.clients (id uuid primary key, nom text);\n' > supabase/migrations/0001_clients.sql
printf '{ "supabase": { "dev": "", "prod": "" } }\n' > configpro.json
git -c user.email=e@e -c user.name=e add -A
git -c user.email=e@e -c user.name=e commit -qm depart

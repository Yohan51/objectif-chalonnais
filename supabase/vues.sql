-- =====================================================================
-- Compteur de vues par article — L'Objectif Châlonnais
-- À exécuter dans Supabase : SQL Editor → coller ce fichier → Run.
--  - actus_vues : une ligne par article (slug), avec son total de vues.
--  - oc_actu_vue(slug)  : incrémente et renvoie le nouveau total.
--  - oc_actu_vues(slug) : renvoie le total (lecture seule).
-- Les deux passent par des fonctions SECURITY DEFINER : le public ne
-- peut pas modifier la table directement (RLS sans policy).
-- =====================================================================

create table if not exists public.actus_vues (
  slug text primary key,
  vues bigint not null default 0,
  maj  timestamptz not null default now()
);
alter table public.actus_vues enable row level security;

-- Incrémente (appelé une fois par appareil, côté client) et renvoie le total
create or replace function public.oc_actu_vue(p_slug text) returns bigint
language plpgsql volatile security definer set search_path = '' as $$
declare n bigint;
begin
  if p_slug is null or length(btrim(p_slug)) = 0 then return 0; end if;
  insert into public.actus_vues (slug, vues) values (left(btrim(p_slug), 200), 1)
    on conflict (slug) do update set vues = public.actus_vues.vues + 1, maj = now()
  returning vues into n;
  return n;
end $$;
grant execute on function public.oc_actu_vue(text) to anon, authenticated;

-- Lecture seule du total (quand l'appareil a déjà été compté)
create or replace function public.oc_actu_vues(p_slug text) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce((select vues from public.actus_vues where slug = left(btrim(p_slug), 200)), 0);
$$;
grant execute on function public.oc_actu_vues(text) to anon, authenticated;

do $$ begin raise notice 'compteur de vues ✓'; end $$;

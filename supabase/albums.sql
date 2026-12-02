-- =====================================================================
-- Albums photo PROGRAMMÉS — L'Objectif Châlonnais
-- À exécuter dans Supabase : SQL Editor → coller ce fichier → Run.
--
-- Permet de choisir une date + heure de publication pour un album :
--  - l'album reste CACHÉ de la galerie tant que l'heure n'est pas arrivée
--    (la galerie appelle oc_albums_caches à chaque chargement) ;
--  - l'alerte « Nouvel album » part AUTOMATIQUEMENT à l'heure choisie,
--    via le robot GitHub qui appelle déjà la fonction toutes les 15 min
--    (mode {auto:true} → oc_alertes_albums).
--
-- ⚠️ Les photos sont déposées dans le stockage public dès l'envoi : elles
-- sont cachées de la galerie, mais restent accessibles par leur adresse
-- directe. Convient à un usage associatif local.
-- =====================================================================

-- ---------- Table ----------
create table if not exists public.albums_programmes (
  dossier     text primary key,
  titre       text,
  publier_le  timestamptz not null,
  nb_photos   int         default 0,
  credit      text,
  alerte_auto boolean     default true,
  alerte_le   timestamptz,                 -- rempli quand l'alerte a été envoyée (une seule fois)
  cree_le     timestamptz default now()
);

-- Accès uniquement via les fonctions ci-dessous (jamais en direct depuis le navigateur)
alter table public.albums_programmes enable row level security;

-- ---------- Programmer / mettre à jour un album (code équipe vérifié) ----------
create or replace function public.oc_album_programmer(
  p_code text, p_dossier text, p_titre text, p_publier_le timestamptz,
  p_nb int, p_credit text, p_alerte boolean
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare msg text := oc_private.controle_code(p_code);
begin
  if msg is not null then return jsonb_build_object('erreur', msg); end if;
  if p_dossier is null or btrim(p_dossier) = '' then return jsonb_build_object('erreur', 'Dossier manquant.'); end if;
  if p_publier_le is null then return jsonb_build_object('erreur', 'Date de publication manquante.'); end if;

  insert into public.albums_programmes (dossier, titre, publier_le, nb_photos, credit, alerte_auto)
  values (left(btrim(p_dossier), 200), left(coalesce(p_titre, ''), 100), p_publier_le,
          greatest(coalesce(p_nb, 0), 0), nullif(left(coalesce(p_credit, ''), 120), ''), coalesce(p_alerte, true))
  on conflict (dossier) do update set
    titre       = excluded.titre,
    publier_le  = excluded.publier_le,
    nb_photos   = greatest(public.albums_programmes.nb_photos, excluded.nb_photos),
    credit      = excluded.credit,
    alerte_auto = excluded.alerte_auto,
    -- si on change l'heure de publication, l'alerte pourra repartir
    alerte_le   = case when public.albums_programmes.publier_le <> excluded.publier_le
                       then null else public.albums_programmes.alerte_le end;

  return jsonb_build_object('ok', true, 'publier_le', p_publier_le);
end $$;
grant execute on function public.oc_album_programmer(text, text, text, timestamptz, int, text, boolean) to anon, authenticated;

-- ---------- Annuler la programmation d'un album (le publie tout de suite) ----------
create or replace function public.oc_album_deprogrammer(p_code text, p_dossier text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare msg text := oc_private.controle_code(p_code);
begin
  if msg is not null then return jsonb_build_object('erreur', msg); end if;
  delete from public.albums_programmes where dossier = btrim(p_dossier);
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.oc_album_deprogrammer(text, text) to anon, authenticated;

-- ---------- Dossiers encore cachés (publication future) : la galerie les exclut ----------
create or replace function public.oc_albums_caches() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(dossier), '{}') from public.albums_programmes where publier_le > now();
$$;
grant execute on function public.oc_albums_caches() to anon, authenticated;

-- ---------- Alertes des albums dont l'heure est arrivée (chacune une seule fois) ----------
-- Appelée par l'edge function en mode {auto:true} (service_role), pas par le public.
create or replace function public.oc_alertes_albums() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare res jsonb := '[]'::jsonb; r record; v_msg text;
begin
  for r in
    update public.albums_programmes a set alerte_le = now()
    where a.alerte_auto and a.alerte_le is null
      and a.publier_le <= now() and a.publier_le > now() - interval '1 day'
    returning a.titre, a.nb_photos
  loop
    v_msg := coalesce(nullif(btrim(r.titre), ''), 'Nouvel album')
      || case when r.nb_photos > 0
              then ' — ' || r.nb_photos || ' photo' || case when r.nb_photos > 1 then 's' else '' end || ' à découvrir dans la galerie.'
              else ' à découvrir dans la galerie.' end;
    res := res || jsonb_build_object('type', 'album', 'titre', '📸 Nouvel album', 'message', left(v_msg, 240), 'lien', './galerie.html');
  end loop;
  return res;
end $$;
revoke execute on function public.oc_alertes_albums() from public, anon;
grant  execute on function public.oc_alertes_albums() to service_role;

-- Contrôle : doit afficher « albums programmés ✓ »
do $$ begin
  if to_regclass('public.albums_programmes') is not null then raise notice 'albums programmés ✓'; end if;
end $$;

// Vérification de la Vigilance Météo-France — Marne (dép. 51)
const MF_TOKEN = process.env.METEOFRANCE_TOKEN;
const SB_URL   = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SB_KEY   = process.env.SUPABASE_ANON_KEY;
const MOD_CODE = process.env.OC_MOD_CODE;
const DEPT     = '51';

const NIVEAUX = { 1: 'vert', 2: 'jaune', 3: 'orange', 4: 'rouge' };
const PHENOS  = { 1:'Vent violent',2:'Pluie-inondation',3:'Orages',4:'Crues',5:'Neige-verglas',6:'Canicule',7:'Grand-froid',8:'Avalanches',9:'Vagues-submersion' };

function stop(msg) { console.error('STOP  ' + msg); process.exit(0); }
function log(...a) { console.log(...a); }
function isoOrNull(s) { if (!s) return null; const d = new Date(s); return isNaN(d.getTime()) ? null : d.toISOString(); }

const sbHeaders = { apikey: SB_KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + SB_KEY };

async function vigilanceMarne() {
  const url = 'https://public-api.meteofrance.fr/public/DPVigilance/v1/cartevigilance/encours';
  let r;
  try {
    r = await fetch(url, { headers: { apikey: MF_TOKEN, accept: 'application/json', 'User-Agent': 'ObjectifChalonnais-Vigilance/1.0' } });
  } catch (e) {
    const cause = e && e.cause ? ((e.cause.code || '') + ' ' + (e.cause.message || e.cause)) : '';
    stop('Meteo-France injoignable : ' + e.message + (cause ? ' | cause: ' + cause : ''));
  }
  if (!r.ok) stop('Meteo-France a repondu ' + r.status + ' : ' + (await r.text().catch(() => '')).slice(0, 200));

  const data = await r.json();
  const periods = data?.product?.periods || data?.periods || [];
  if (!periods.length) { log('Structure inattendue :', JSON.stringify(data).slice(0, 600)); stop('Aucune periode.'); }

  const per = periods.find(p => p.echeance === 'J') || periods[0];
  const domains = per?.timelaps?.domain_ids || per?.domain_ids || [];
  const d = domains.find(x => String(x.domain_id) === DEPT);
  if (!d) { log('Departement ' + DEPT + ' introuvable. Domaines :', domains.slice(0,5).map(x=>x.domain_id).join(', ')); stop('Vigilance Marne illisible.'); }

  const couleur = Number(d.max_color_id) || 1;
  const phenos = (d.phenomenon_items || []).filter(it => Number(it.phenomenon_max_color_id) >= 3).map(it => PHENOS[Number(it.phenomenon_id)]).filter(Boolean);

  return { couleur, phenos: phenos.join(', '), debut: isoOrNull(per?.begin_validity_time || per?.begin_time), fin: isoOrNull(per?.end_validity_time || per?.end_time) };
}

async function definir(v) {
  const payload = { p_code: MOD_CODE, p_couleur: v.couleur, p_phenomenes: v.phenos, p_debut: v.debut, p_fin: v.fin };
  const r = await fetch(SB_URL + '/rest/v1/rpc/oc_vigilance_definir', { method: 'POST', headers: sbHeaders, body: JSON.stringify(payload) });
  const txt = await r.text();
  if (!r.ok) stop('oc_vigilance_definir HTTP ' + r.status + ' | reponse: ' + txt.slice(0, 500));
  let j = {}; try { j = JSON.parse(txt); } catch (e) {}
  if (j.erreur) stop('oc_vigilance_definir : ' + j.erreur);
  return j;
}

async function notifier(niveau, phenos) {
  const titre = 'Vigilance ' + niveau + ' - Marne';
  const message = (phenos ? phenos + '. ' : '') + 'Soyez prudents et suivez les consignes de securite.';
  const r = await fetch(SB_URL + '/functions/v1/envoyer-notification', { method: 'POST', headers: sbHeaders, body: JSON.stringify({ code: MOD_CODE, titre, message, lien: '' }) });
  const txt = await r.text();
  if (!r.ok) stop('Envoi notification HTTP ' + r.status + ' | reponse: ' + txt.slice(0, 300));
  let j = {}; try { j = JSON.parse(txt); } catch (e) {}
  if (j.erreur) stop('Envoi notification : ' + j.erreur);
  log('Notification envoyee : ' + titre);
}

(async () => {
  if (!MF_TOKEN || !SB_URL || !SB_KEY || !MOD_CODE) stop('Secrets manquants.');
  const v = await vigilanceMarne();
  log('Vigilance Marne : ' + (NIVEAUX[v.couleur] || v.couleur) + (v.phenos ? ' - ' + v.phenos : ''));
  const res = await definir(v);
  if (res.notifier) await notifier(res.niveau, res.phenomenes);
  else log('Pas de notification (niveau ' + res.niveau + ').');
})();

// Vérification de la Vigilance Météo-France — Marne (dép. 51)
// Lancé par GitHub Actions toutes les 2 h. Node 20+ (fetch intégré).

const MF_TOKEN = process.env.METEOFRANCE_TOKEN;
const SB_URL   = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SB_KEY   = process.env.SUPABASE_ANON_KEY;
const MOD_CODE = process.env.OC_MOD_CODE;
const DEPT     = '51'; // Marne

const NIVEAUX = { 1: 'vert', 2: 'jaune', 3: 'orange', 4: 'rouge' };
const PHENOS  = {
  1: 'Vent violent', 2: 'Pluie-inondation', 3: 'Orages', 4: 'Crues',
  5: 'Neige-verglas', 6: 'Canicule', 7: 'Grand-froid', 8: 'Avalanches',
  9: 'Vagues-submersion'
};

function stop(msg) { console.error('STOP  ' + msg); process.exit(0); }
function log(...a) { console.log(...a); }
function isoOrNull(s) { if (!s) return null; const d = new Date(s); return isNaN(d.getTime()) ? null : d.toISOString(); }

const sbHeaders = { apikey: SB_KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + SB_KEY };

async function vigilanceMarne() {
  const url = 'https://public-api.meteofrance.fr/public/DPVigilance/v1/cartevigilance/encours';
  let r;
  try {
    r = await fetch(url, { headers: {
      apikey: MF_TOKEN, accept: 'application/json',
      'User-Agent': 'ObjectifChalonnais-Vigilance/1.0'
    } });
  } catch (e) {
    const cause = e && e.cause ? ((e.cause.code || '') + ' ' + (e.cause.message || e.cause)) : '';
    stop('Météo-France injoignable : ' + e.message + (cause ? ' | cause: ' + cause : ''));
  }
  if (!r.ok) stop('Météo-France a répondu ' + r.status + ' : ' + (await r.text().catch(() => '')).slice(0, 200));

  const data = await r.json();
  const periods = data?.product?.periods ||

// Rappel du vendredi — L'Objectif Châlonnais
// Lit l'agenda ; s'il y a au moins une sortie ce week-end, notifie les abonnés.
const BASE = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const CLE  = process.env.SUPABASE_ANON_KEY || '';
const CODE = process.env.OC_MOD_CODE || '';
const LIEN = 'https://lobjectifchalonnais.fr/agenda.html';

const H = { apikey: CLE, Authorization: 'Bearer ' + CLE, 'Content-Type': 'application/json' };
const stop = (m) => { console.log(m); process.exit(0); };

if (!BASE || !CLE || !CODE) stop('Secrets manquants. Rien envoyé.');

const p2 = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const ajoute = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// Date du jour en heure de Paris, puis fenêtre vendredi → dimanche
const auj = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' }));
auj.setHours(12, 0, 0, 0);
const dow = (auj.getDay() + 6) % 7 + 1;              // 1 = lundi … 7 = dimanche
const ven = dow <= 4 ? ajoute(auj, 5 - dow) : ajoute(auj, -(dow - 5));
const dim = ajoute(ven, 2);
const debutWE = iso(dow >= 5 ? auj : ven), finWE = iso(dim);

const evts = await fetch(`${BASE}/rest/v1/rpc/oc_agenda_public`, {
  method: 'POST', headers: H, body: JSON.stringify({ p_jours: 10 })
}).then(r => r.ok ? r.json() : Promise.reject(new Error('oc_agenda_public : ' + r.status)))
  .catch(e => { console.error(String(e)); return null; });

if (!Array.isArray(evts)) stop('Agenda illisible. Rien envoyé.');

const weekend = evts.filter(e => {
  const fin = e.jour_fin || e.jour;
  return e.jour <= finWE && fin >= debutWE;
});

if (!weekend.length) stop('Aucune sortie ce week-end. Pas de notification.');

const n = weekend.length;
const apercu = weekend.slice(0, 3).map(e => e.titre).filter(Boolean).join(' · ');
const titre = n > 1 ? `${n} sorties ce week-end à Châlons` : 'Une sortie ce week-end à Châlons';
const message = (apercu ? apercu + ' — ' : '') + 'le programme du week-end est en ligne.';

const r = await fetch(`${BASE}/functions/v1/envoyer-notification`, {
  method: 'POST', headers: H,
  body: JSON.stringify({ code: CODE, titre, message, lien: LIEN })
});
const txt = await r.text();
if (!r.ok) { console.error('Envoi échoué : ' + r.status + ' ' + txt); process.exit(1); }
console.log(`Notification envoyée (${n} sortie(s)). Réponse : ${txt}`);

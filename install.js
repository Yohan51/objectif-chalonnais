/* ============================================================
   COMPTEUR D'INSTALLATIONS — L'Objectif Châlonnais
   Compte 1 installation la première fois que l'appli installée
   (ajoutée à l'écran d'accueil) est ouverte — iPhone comme Android.
   Aucun cookie, aucun identifiant ; une seule fois par appareil.
   ============================================================ */
(function(){
  var cfg = window.OC_CONFIG || {};
  var BASE = (cfg.supabaseUrl || '').replace(/\/+$/, ''), CLE = cfg.supabaseCle || '';
  if(!BASE || !CLE) return;
  var installe = (window.matchMedia && matchMedia('(display-mode: standalone)').matches)
               || window.navigator.standalone === true;
  if(!installe) return;
  try{
    if(localStorage.getItem('oc-installe')) return;
    localStorage.setItem('oc-installe', '1');
  }catch(e){ return; }
  var H = { apikey: CLE, 'Content-Type':'application/json' };
  if(CLE.indexOf('eyJ') === 0) H.Authorization = 'Bearer ' + CLE;
  fetch(BASE + '/rest/v1/rpc/oc_installation', { method:'POST', headers:H, body:'{}', keepalive:true }).catch(function(){});
})();

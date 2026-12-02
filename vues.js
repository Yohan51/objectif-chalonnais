/* ============================================================
   Compteur de vues par article — L'Objectif Châlonnais
   - À l'ouverture d'un article : incrémente UNE fois par appareil
     (mémorisé dans localStorage, pas d'inflation au rechargement),
     puis affiche « 👁 X vues » dans la ligne d'infos.
   - Additif : ajouter <script src="vues.js"></script> avant </body>
     dans actus.html, et exécuter vues.sql dans Supabase.
   ============================================================ */
(function(){
  var cfg = window.OC_CONFIG || {};
  var BASE = (cfg.supabaseUrl || '').replace(/\/+$/, '');
  var CLE  = cfg.supabaseCle || '';
  if(!BASE || !CLE) return;
  var H = { apikey: CLE, 'Content-Type': 'application/json' };
  if(CLE.indexOf('eyJ') === 0) H.Authorization = 'Bearer ' + CLE;

  function slugCourant(){
    var h = location.hash.slice(1);
    if(!h) return null;
    try{ return decodeURIComponent(h); }catch(e){ return h; }
  }
  function dejaVu(slug){ try{ return localStorage.getItem('oc-vu:' + slug) === '1'; }catch(e){ return false; } }
  function marquer(slug){ try{ localStorage.setItem('oc-vu:' + slug, '1'); }catch(e){} }

  function rpc(nom, params){
    return fetch(BASE + '/rest/v1/rpc/' + nom, { method:'POST', headers:H, body: JSON.stringify(params) })
      .then(function(r){ return r.ok ? r.json() : null; })
      .catch(function(){ return null; });
  }
  function fmt(n){ try{ return Number(n).toLocaleString('fr-FR'); }catch(e){ return String(n); } }

  function afficher(n){
    if(n == null) return;
    var meta = document.querySelector('#article .meta');
    if(!meta || meta.querySelector('.vues')) return;
    var span = document.createElement('span');
    span.className = 'vues';
    span.textContent = '👁 ' + fmt(n) + (Number(n) > 1 ? ' vues' : ' vue');
    meta.appendChild(span);
  }

  function traiter(){
    var slug = slugCourant();
    var meta = document.querySelector('#article .meta');
    if(!slug || !meta || meta.dataset.vues) return;   // pas d'article, ou déjà traité
    meta.dataset.vues = '1';
    var p = dejaVu(slug)
      ? rpc('oc_actu_vues', { p_slug: slug })
      : rpc('oc_actu_vue', { p_slug: slug }).then(function(n){ if(n != null) marquer(slug); return n; });
    p.then(afficher);
  }

  var art = document.getElementById('article');
  if(art){ new MutationObserver(traiter).observe(art, { childList:true, subtree:true }); }
  traiter();
})();

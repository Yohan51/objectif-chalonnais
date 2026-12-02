/* ============================================================
   Bandeau défilant (ticker) — L'Objectif Châlonnais
   - Fait défiler des accroches + les derniers titres d'articles
     (lus en direct depuis Supabase / OCActus).
   - Remplit #ticker-move (doublé pour une boucle sans couture),
     vitesse constante quel que soit le nombre de titres.
   - Additif : markup #ticker dans index.html + ce script.
   ============================================================ */
(function(){
  var track = document.getElementById('ticker-move');
  if(!track) return;
  var cfg = window.OC_CONFIG || {};
  var BASE = (cfg.supabaseUrl || '').replace(/\/+$/, '');
  var CLE  = cfg.supabaseCle || '';

  var ACCROCHES = [
    '<b>Châlons, vu par ceux qui y vivent</b>',
    'Le média associatif de Châlons-en-Champagne',
    'Actualité · Culture · Sport · Événements'
  ];
  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  function construire(titres){
    var items = ['<span class="it">' + ACCROCHES[0] + '</span>'];
    (titres || []).forEach(function(a){
      if(a && a.slug && a.titre)
        items.push('<a class="it" href="actus.html#' + encodeURIComponent(a.slug) + '">' + esc(a.titre) + '</a>');
    });
    if(!titres || titres.length < 2){
      items.push('<span class="it">' + ACCROCHES[1] + '</span>');
      items.push('<span class="it">' + ACCROCHES[2] + '</span>');
    }
    var seq = items.join('');
    track.innerHTML = seq + seq;                 // doublé = boucle sans couture
    requestAnimationFrame(function(){
      var demi = track.scrollWidth / 2;
      track.style.animationDuration = Math.max(16, Math.round(demi / 70)) + 's';  // ~70 px/s
    });
  }

  construire(null);   // affichage immédiat avec les accroches

  function derniersTitres(){
    if(window.OCActus && OCActus.configure) return OCActus.liste({ limite: 6 }).catch(function(){ return null; });
    if(BASE && CLE){
      var H = { apikey: CLE, 'Content-Type': 'application/json' };
      if(CLE.indexOf('eyJ') === 0) H.Authorization = 'Bearer ' + CLE;
      return fetch(BASE + '/rest/v1/actus?select=slug,titre&order=publie_le.desc&limit=6', { headers: H })
        .then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
    }
    return Promise.resolve(null);
  }
  derniersTitres().then(function(a){ if(a && a.length) construire(a); });
})();

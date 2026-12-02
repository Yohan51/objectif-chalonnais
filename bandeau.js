/* ============================================================
   Bandeau défilant (ticker) — L'Objectif Châlonnais
   - Accueil : accroches + derniers titres d'articles (en direct).
   - Autres pages : accroches seulement si <div id="ticker" data-titres="non">.
   - Remplit #ticker-move (doublé = boucle sans couture), vitesse constante.
   ============================================================ */
(function(){
  var track  = document.getElementById('ticker-move');
  var ticker = document.getElementById('ticker');
  if(!track) return;
  var avecTitres = !ticker || ticker.dataset.titres !== 'non';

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
    track.innerHTML = seq + seq;
    requestAnimationFrame(function(){
      var demi = track.scrollWidth / 2;
      track.style.animationDuration = Math.max(16, Math.round(demi / 70)) + 's';
    });
  }

  construire(null);              // accroches tout de suite
  if(!avecTitres) return;        // pages "accroches seulement" : on s'arrête là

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

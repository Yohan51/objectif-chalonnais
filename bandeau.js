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
    'Châlons, vu par ceux qui y vivent',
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
  meteoBandeau();                // bandeau météo (indépendant), sous le ticker

  // ---------- Bandeau météo du jour (Open-Meteo, sans clé) ----------
  function meteoBandeau(){
    if(!ticker || !ticker.parentNode) return;
    if(document.getElementById('meteo-bandeau')) return;
    var band = document.createElement('div');
    band.className = 'meteo-bandeau'; band.id = 'meteo-bandeau'; band.hidden = true;
    band.setAttribute('aria-label', 'Météo du jour à Châlons-en-Champagne');
    band.innerHTML = '<div class="meteo-label">Météo</div>'
      + '<div class="meteo-contenu" id="meteo-contenu"></div>';
    ticker.parentNode.insertBefore(band, ticker.nextSibling);
    var mv = band.querySelector('#meteo-contenu');

    var CODES = {0:'Ciel dégagé',1:'Plutôt dégagé',2:'Partiellement nuageux',3:'Couvert',
      45:'Brouillard',48:'Brouillard givrant',51:'Bruine légère',53:'Bruine',55:'Bruine forte',
      56:'Bruine verglaçante',57:'Bruine verglaçante',61:'Pluie faible',63:'Pluie',65:'Pluie forte',
      66:'Pluie verglaçante',67:'Pluie verglaçante',71:'Neige faible',73:'Neige',75:'Neige forte',
      77:'Neige en grains',80:'Averses',81:'Averses',82:'Averses fortes',85:'Averses de neige',
      86:'Averses de neige',95:'Orages',96:'Orages, grêle',99:'Orages, grêle'};
    function deg(x){ return Math.round(x) + '°'; }
    function hm(iso){ try{ var d=new Date(iso); return d.getHours()+' h '+('0'+d.getMinutes()).slice(-2); }catch(e){ return ''; } }

    var url = 'https://api.open-meteo.com/v1/forecast?latitude=48.9566&longitude=4.3637'
      + '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m'
      + '&daily=temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset'
      + '&timezone=Europe%2FParis&forecast_days=1';
    function lireMeteo(){
      return fetch(url).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
    }
    function lireVigilance(){
      if(!BASE || !CLE) return Promise.resolve(null);
      var H = { apikey: CLE, 'Content-Type': 'application/json' };
      if(CLE.indexOf('eyJ') === 0) H.Authorization = 'Bearer ' + CLE;
      return fetch(BASE + '/rest/v1/rpc/oc_vigilance_etat', { method: 'POST', headers: H, body: '{}' })
        .then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
    }

    Promise.all([lireMeteo(), lireVigilance()]).then(function(res){
      var d = res[0], vig = res[1];
      var items = [];

      // Vigilance Marne (orange/rouge) : recolore la bande, phénomène en tête
      if(vig && Number(vig.couleur) >= 3){
        band.classList.add(Number(vig.couleur) >= 4 ? 'vig-rouge' : 'vig-orange');
        var lbl = band.querySelector('.meteo-label'); if(lbl) lbl.textContent = 'Vigilance';
        var txt = (vig.niveau || '').toUpperCase() + (vig.phenomenes ? ' · ' + vig.phenomenes : '');
        items.push('<span class="it vig">' + txt + '</span>');
      }

      // Météo du jour
      if(d && d.current){
        var c = d.current, dy = d.daily || {};
        var code = (dy.weather_code && dy.weather_code[0] != null) ? dy.weather_code[0] : c.weather_code;
        var cond = CODES[code] || '';
        items.push('<span class="it sec">Châlons-en-Champagne</span>');
        if(cond) items.push('<span class="it">' + cond + '</span>');
        if(c.temperature_2m != null) items.push('<span class="it"><span class="lab">Maintenant </span><b>' + deg(c.temperature_2m) + '</b>'
          + (c.apparent_temperature != null ? '<span class="sec"> (ressenti ' + deg(c.apparent_temperature) + ')</span>' : '') + '</span>');
        if(dy.temperature_2m_min && dy.temperature_2m_max)
          items.push('<span class="it sec2"><span class="lab">Min </span>' + deg(dy.temperature_2m_min[0]) + ' / <span class="lab">Max </span><b>' + deg(dy.temperature_2m_max[0]) + '</b></span>');
        if(c.wind_speed_10m != null) items.push('<span class="it sec">Vent ' + Math.round(c.wind_speed_10m) + ' km/h</span>');
        if(dy.sunrise && dy.sunset) items.push('<span class="it sec">Lever ' + hm(dy.sunrise[0]) + ' / Coucher ' + hm(dy.sunset[0]) + '</span>');
      }

      if(items.length < 1) return;   // ni météo ni vigilance : on laisse masqué
      mv.innerHTML = items.join('');
      band.hidden = false;
    });
  }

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

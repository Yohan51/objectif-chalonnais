/* « Le saviez-vous ? » — encart d'accueil (brève hebdo) — L'Objectif Châlonnais */
(function(){
  var ancre = document.getElementById('dernieres-actus');
  if(!ancre) return; // seulement sur l'accueil

  var cfg = window.OC_CONFIG || {};
  var BASE = (cfg.supabaseUrl || '').replace(/\/+$/, '');
  var CLE  = cfg.supabaseCle || '';
  if(!BASE || !CLE) return;

  var H = { apikey: CLE, 'Content-Type': 'application/json' };
  if(CLE.indexOf('eyJ') === 0) H.Authorization = 'Bearer ' + CLE;

  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  fetch(BASE + '/rest/v1/rpc/oc_saviezvous_courant', { method:'POST', headers:H, body:'{}' })
    .then(function(r){ return r.ok ? r.json() : null; })
    .then(function(d){
      if(!d || !d.texte) return;

      if(!document.getElementById('sv-style')){
        var st = document.createElement('style'); st.id = 'sv-style';
        st.textContent =
          '.sv-encart{display:block;margin:18px 0 0;padding:16px 18px;border:1px solid var(--line);'
          + 'border-left:4px solid var(--sky-deep);border-radius:8px;background:var(--surface);color:var(--ink);}'
          + '.sv-encart .sv-tag{display:inline-block;font-family:var(--font-mono);font-size:11px;'
          + 'letter-spacing:.1em;text-transform:uppercase;color:var(--sky-deep);margin-bottom:6px;}'
          + '.sv-encart p{margin:0;font-size:15.5px;line-height:1.5;}'
          + '.sv-encart .sv-src{display:inline-block;margin-top:8px;font-size:12.5px;color:var(--ink-soft);}'
          + '.sv-encart .sv-src a{color:var(--sky-deep);}';
        document.head.appendChild(st);
      }

      var src = '';
      if(d.source_nom || d.source_lien){
        var nom = esc(d.source_nom || 'Source');
        src = d.source_lien
          ? '<span class="sv-src">Source : <a href="' + esc(d.source_lien) + '" target="_blank" rel="noopener">' + nom + '</a></span>'
          : '<span class="sv-src">Source : ' + nom + '</span>';
      }

      var wrap = document.createElement('div'); wrap.className = 'wrap';
      wrap.innerHTML = '<div class="sv-encart"><span class="sv-tag">Le saviez-vous ?</span><p>'
        + esc(d.texte) + '</p>' + src + '</div>';
      ancre.parentNode.insertBefore(wrap, ancre);
    })
    .catch(function(){});
})();

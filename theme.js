/* ============================================================
   Bouton mode clair / sombre — L'Objectif Châlonnais
   - Le site suit par défaut le réglage du téléphone (automatique).
   - Ce bouton force « clair » ou « sombre » et mémorise le choix
     (localStorage). Il s'ajoute tout seul dans la barre du menu.
   - Additif : ajouter <script src="theme.js"></script> dans le <head>
     de la page (juste après <link ... site.css>), pour éviter tout
     clignotement au chargement.
   ============================================================ */
(function(){
  // 1) Appliquer le choix mémorisé TOUT DE SUITE (évite le flash clair→sombre)
  try{
    var t0 = localStorage.getItem('oc-theme');
    if(t0 === 'light' || t0 === 'dark') document.documentElement.dataset.theme = t0;
  }catch(e){}

  var SOLEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1Zm0 16a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1ZM4 11a1 1 0 1 1 0 2H2a1 1 0 1 1 0-2h2Zm18 0a1 1 0 1 1 0 2h-2a1 1 0 1 1 0-2h2ZM5.64 4.22l1.42 1.42A1 1 0 0 1 5.64 7.06L4.22 5.64a1 1 0 0 1 1.42-1.42Zm12.72 12.72 1.42 1.42a1 1 0 0 1-1.42 1.42l-1.42-1.42a1 1 0 0 1 1.42-1.42ZM18.36 4.22a1 1 0 0 1 1.42 1.42L18.36 7.06A1 1 0 0 1 16.94 5.64l1.42-1.42ZM5.64 16.94l1.42 1.42A1 1 0 0 1 5.64 19.78L4.22 18.36a1 1 0 0 1 1.42-1.42Z"/></svg>';
  var LUNE   = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 13.2A9 9 0 1 1 10.8 2.5a7 7 0 0 0 10.7 10.7Z"/></svg>';

  function effectif(){
    var t = document.documentElement.dataset.theme;
    if(t === 'light' || t === 'dark') return t;
    return (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }

  function poser(){
    var nav = document.querySelector('.oc-nav');
    if(!nav || nav.querySelector('.oc-theme')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'oc-theme';

    function maj(){
      var e = effectif();
      // On affiche l'icône de l'action : en sombre → soleil (revenir au clair)
      btn.innerHTML = (e === 'dark') ? SOLEIL : LUNE;
      btn.setAttribute('aria-label', e === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre');
      btn.setAttribute('title', e === 'dark' ? 'Mode clair' : 'Mode sombre');
      var m = document.querySelector('meta[name="theme-color"]');
      if(m) m.setAttribute('content', e === 'dark' ? '#0F2230' : '#FBFAF6');
    }

    btn.addEventListener('click', function(){
      var suivant = (effectif() === 'dark') ? 'light' : 'dark';
      document.documentElement.dataset.theme = suivant;
      try{ localStorage.setItem('oc-theme', suivant); }catch(e){}
      maj();
    });

    nav.appendChild(btn);
    maj();
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poser);
  else poser();
})();

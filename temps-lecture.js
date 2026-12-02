/* ============================================================
   Temps de lecture d'un article — L'Objectif Châlonnais
   Ajoute « ⏱ X min de lecture » dans la ligne d'infos de l'article.
   - Additif : rien d'autre à modifier. Il suffit d'ajouter
       <script src="temps-lecture.js"></script>
     juste avant </body> dans actus.html.
   - Le calcul : nombre de mots du corps ÷ 200 (vitesse de lecture
     moyenne en français), minimum 1 minute.
   ============================================================ */
(function(){
  function compterMots(t){ return (String(t || '').trim().match(/\S+/g) || []).length; }

  function poser(){
    var corps = document.querySelector('#article .corps');
    // déjà posé pour cet article ? on ne double pas
    if(!corps || document.querySelector('#article .temps-lecture')) return;
    var min = Math.max(1, Math.round(compterMots(corps.textContent) / 200));
    var span = document.createElement('span');
    span.className = 'temps-lecture';
    span.textContent = '⏱ ' + min + ' min de lecture';
    var meta = document.querySelector('#article .meta');   // la ligne rubrique · date
    if(meta){ meta.appendChild(span); }
    else { corps.parentNode.insertBefore(span, corps); }
  }

  var art = document.getElementById('article');
  if(art){
    // l'article se charge en différé et change à chaque ouverture → on observe
    new MutationObserver(poser).observe(art, { childList:true, subtree:true });
  }
  poser();
})();

/* ============================================================
   Écouter l'article (synthèse vocale) — L'Objectif Châlonnais
   - Ajoute un bouton « 🔊 Écouter l'article » qui lit à voix haute
     le titre + le chapô + le corps, avec Pause / Reprendre.
   - Utilise la voix française du téléphone (gratuit, hors-ligne).
     Si le navigateur ne sait pas lire, aucun bouton n'apparaît.
   - Additif : ajouter <script src="ecoute.js"></script> avant </body>
     dans actus.html, et le style .oc-ecoute dans site.css.
   ============================================================ */
(function(){
  if(!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
  var synth = window.speechSynthesis;
  try{ synth.getVoices(); synth.onvoiceschanged = function(){ synth.getVoices(); }; }catch(e){}

  function voixFr(){
    var vs = synth.getVoices() || [];
    return vs.filter(function(v){ return /^fr/i.test(v.lang); })[0] || null;
  }
  function texteArticle(){
    var z = document.getElementById('article'); if(!z) return '';
    var out = [];
    var h1 = z.querySelector('h1'); if(h1) out.push(h1.textContent);
    var ch = z.querySelector('.chapo'); if(ch) out.push(ch.textContent);
    var co = z.querySelector('.corps'); if(co) out.push(co.textContent);
    return out.join('. ').replace(/\s+/g, ' ').trim();
  }
  function morceaux(txt){
    var phrases = txt.match(/[^.!?]+[.!?]*/g) || [txt];
    var out = [], buf = '';
    phrases.forEach(function(p){
      if((buf + p).length > 200){ if(buf.trim()) out.push(buf.trim()); buf = p; }
      else buf += p;
    });
    if(buf.trim()) out.push(buf.trim());
    return out;
  }

  var btn = null, etat = 'idle';  // idle | lecture | pause
  function rendre(){
    if(!btn) return;
    btn.textContent = etat === 'lecture' ? '⏸ Pause'
                    : etat === 'pause'   ? '▶ Reprendre'
                    :                      '🔊 Écouter l\'article';
  }
  function stop(){ try{ if(synth.speaking || synth.pending) synth.cancel(); }catch(e){} etat = 'idle'; rendre(); }

  function lire(){
    var txt = texteArticle(); if(!txt) return;
    try{ if(synth.speaking || synth.pending) synth.cancel(); }catch(e){}
    var bouts = morceaux(txt), v = voixFr();
    bouts.forEach(function(b, i){
      var u = new SpeechSynthesisUtterance(b);
      u.lang = 'fr-FR'; if(v) u.voice = v; u.rate = 1; u.pitch = 1;
      if(i === bouts.length - 1) u.onend = function(){ if(etat !== 'pause'){ etat = 'idle'; rendre(); } };
      synth.speak(u);
    });
    etat = 'lecture'; rendre();
  }
  function clic(){
    if(etat === 'idle') lire();
    else if(etat === 'lecture'){ try{ synth.pause(); }catch(e){} etat = 'pause'; rendre(); }
    else { try{ synth.resume(); }catch(e){} etat = 'lecture'; rendre(); }
  }

  function poser(){
    var z = document.getElementById('article');
    var corps = z && z.querySelector('.corps');
    if(!corps || z.querySelector('.oc-ecoute')) return;
    stop();                                   // nouvel article → on coupe toute lecture
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'oc-ecoute';
    btn.addEventListener('click', clic);
    var chapo = z.querySelector('.chapo');
    if(chapo) chapo.parentNode.insertBefore(btn, chapo.nextSibling);
    else corps.parentNode.insertBefore(btn, corps);
    etat = 'idle'; rendre();
  }

  var art = document.getElementById('article');
  if(art){ new MutationObserver(poser).observe(art, { childList:true, subtree:true }); }
  window.addEventListener('hashchange', stop);
  window.addEventListener('pagehide', stop);
  poser();
})();

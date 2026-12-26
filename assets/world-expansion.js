/* Tree & Ember world map. Progressive enhancement only: all routes remain
   ordinary hash links/radio destinations and work without this script. */
(function(){
  'use strict';
  function init(){
    var menu=document.getElementById('tree-world-guide');
    if(!menu)return;
    var summary=menu.querySelector('summary');
    var radios=Array.from(document.querySelectorAll('input.state[name="r"]'));
    function activeRoute(){
      var checked=radios.find(function(r){return r.checked});
      return checked?checked.id:'r-gate';
    }
    function sync(){
      var id=activeRoute();
      var isIntro=id==='r-gate'||id==='r-walk';
      menu.hidden=isIntro;
      if(isIntro)menu.open=false;
      menu.querySelectorAll('a[href^="#"]').forEach(function(a){
        var match=a.getAttribute('href')===window.location.hash;
        if(match&&!isIntro)a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      });
    }
    menu.querySelectorAll('a').forEach(function(a){
      a.addEventListener('click',function(){
        menu.open=false;
        // Native hash routing handles radio selection; do not intercept links.
      });
    });
    menu.addEventListener('keydown',function(event){
      if(event.key==='Escape'&&menu.open){
        menu.open=false;
        event.preventDefault();
        summary.focus();
      }
    });
    document.addEventListener('pointerdown',function(event){
      if(menu.open&&!menu.contains(event.target))menu.open=false;
    });
    radios.forEach(function(r){r.addEventListener('change',sync)});
    window.addEventListener('hashchange',sync);
    sync();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();

/* Progressive entrance handoff. Preserve the existing radio/hash routing and
   media controller: reveal the Forest through its existing dark background. */
(function(){
  'use strict';
  function init(){
    var gate=document.querySelector('.gate-video-current');
    var gateVideo=document.getElementById('tePage1Video');
    var forestVideo=document.getElementById('tePage2Video');
    var radios=Array.from(document.querySelectorAll('input.state[name="r"]'));
    if(!gate||!gateVideo||!forestVideo||!radios.length)return;
    var motion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)');
    var timer=null;
    function active(){
      var checked=radios.find(function(r){return r.checked});
      return checked?checked.id:null;
    }
    var previous=active();
    // A sole <source> can fail without emitting an error on its parent video.
    // Keep the pre-existing error routes available even in that browser case.
    var failed=new Set();
    function checkFailure(video){
      if(!failed.has(video)&&!video.error&&video.networkState!==3)return false;
      var id=video===gateVideo?'r-gate':'r-walk';
      if(active()===id){
        window.setTimeout(function(){
          if(active()!==id)return;
          var target=document.getElementById(id==='r-gate'?'r-walk':'r-hub');
          target.checked=true;
          target.dispatchEvent(new Event('change',{bubbles:true}));
        },0);
      }
      return true;
    }
    [gateVideo,forestVideo].forEach(function(video){
      video.querySelectorAll('source').forEach(function(source){
        source.addEventListener('error',function(){failed.add(video);checkFailure(video)});
      });
      checkFailure(video);
    });
    var forest=document.querySelector('.walk-video-current');
    if(!forest)return;
    function clear(){
      window.clearTimeout(timer);
      timer=null;
      forest.classList.remove('forest-handoff');
    }
    function onRoute(){
      var next=active(), from=previous;
      if(next===from)return;
      previous=next;
      clear();
      if(next==='r-gate'&&checkFailure(gateVideo))return;
      if(next==='r-walk'&&checkFailure(forestVideo))return;
      if(from!=='r-gate'||next!=='r-walk'||document.hidden||
         (motion&&motion.matches)||forestVideo.error)return;
      forest.classList.add('forest-handoff');
      timer=window.setTimeout(clear,1200);
    }
    forest.addEventListener('animationend',function(event){
      if(event.target===forest&&event.animationName==='teForestReveal')clear();
    });
    radios.forEach(function(r){r.addEventListener('change',onRoute);});
    document.addEventListener('visibilitychange',function(){if(document.hidden)clear()});
    if(motion){
      var cancelForMotion=function(){if(motion.matches)clear()};
      if(typeof motion.addEventListener==='function')motion.addEventListener('change',cancelForMotion);
      else if(typeof motion.addListener==='function')motion.addListener(cancelForMotion);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();

/* Animate only the existing Oaken doorway; all other destinations remain untouched. */
(function(){
  function init(){
    const link=document.querySelector('.hub a.h-market'),frame=document.querySelector('.hub .hub-frame'),hub=document.querySelector('.hub');
    if(!link||!frame||!hub)return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let leaving=false,timer=0;
    function clear(){clearTimeout(timer);leaving=false;frame.classList.remove('oaken-approach');hub.classList.remove('oaken-leaving')}
    link.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||reduced.matches)return;
      event.preventDefault();if(leaving)return;leaving=true;
      hub.classList.add('oaken-leaving');frame.classList.add('oaken-approach');
      timer=setTimeout(()=>location.assign(link.href),780);
    });
    document.querySelectorAll('input.state[name="r"]').forEach(el=>el.addEventListener('change',()=>{if(el.checked&&el.id!=='r-hub')clear()}));
    window.addEventListener('pageshow',clear);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&leaving)clear()});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

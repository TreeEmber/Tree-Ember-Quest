/* Living Tree Hub interiors: progressive enhancement only.
   No private records or third-party APIs. Approved hub video and hotspots untouched. */
(function(){
  function initRealms(){
    document.querySelectorAll('.realm label[for][role="button"]').forEach(function(label){
      label.addEventListener('keydown',function(event){
        if(event.key==='Enter'||event.key===' '){
          event.preventDefault();
          label.click();
        }
      });
    });
    // Keep internal book jumps within the current Living Library route. The
    // Hub's hash router only recognizes room hashes, not shelf anchor hashes.
    document.querySelectorAll('.library a[href^="#library-"]').forEach(function(book){
      book.addEventListener('click',function(event){
        var id=book.getAttribute('href').slice(1);
        var target=document.getElementById(id);
        if(!target)return;
        event.preventDefault();
        if(document.getElementById(window.location.hash.slice(1))?.matches('.library details.legend-entry'))
          window.history.replaceState(null,'','#living-library');
        target.scrollIntoView({behavior:window.matchMedia &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',
          block:'start'});
        target.setAttribute('tabindex','-1');
        target.focus({preventScroll:true});
      });
    });
    var search=document.getElementById('living-archive-search');
    var list=document.getElementById('living-archive-results');
    var empty=document.getElementById('living-archive-empty');
    if(search&&list&&empty){
      var entries=Array.from(list.querySelectorAll('[data-realm-query]'));
      var noteMatches=document.getElementById('living-archive-note-matches');
      var noteResults=document.getElementById('living-archive-note-results');
      var status=document.getElementById('living-archive-count');
      function normalize(value){
        return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
      }
      var notes=Array.from(document.querySelectorAll('.library details.legend-entry[id]')).map(function(note){
        return {
          id:note.id,
          title:note.querySelector('.legend-entry-title').textContent,
          collection:note.closest('.legend-collection').querySelector('h3').textContent,
          text:normalize(note.querySelector('summary').textContent+' '+note.querySelector('.legend-entry-body').textContent)
        };
      });
      function filterShelf(){
        var query=normalize(search.value).trim().split(/\s+/).filter(Boolean);
        var count=0;
        entries.forEach(function(entry){
          var haystack=normalize(entry.textContent+' '+entry.getAttribute('data-realm-query'));
          var show=query.every(function(word){return haystack.includes(word);});
          entry.hidden=!show;
          if(show)count++;
        });
        var matches=query.length?notes.filter(function(note){
          return query.every(function(word){return note.text.includes(word);});
        }):[];
        if(noteResults&&noteMatches){
          noteResults.replaceChildren(...matches.map(function(note){
            var item=document.createElement('li');
            var label=document.createElement('strong');
            var link=document.createElement('a');
            link.href='#'+note.id;
            link.textContent=note.title;
            label.append(link);
            var detail=document.createElement('small');
            detail.textContent='Field note · '+note.collection;
            item.append(label,detail);
            return item;
          }));
          noteMatches.hidden=matches.length===0;
        }
        empty.hidden=count+matches.length!==0;
        list.setAttribute('aria-label',count+' matching archive titles');
        if(status)status.textContent=query.length
          ?count+' shelf '+(count===1?'title':'titles')+' and '+matches.length+' field '+(matches.length===1?'note':'notes')+' match.'
          :'';
      }
      search.addEventListener('input',filterShelf);
      search.addEventListener('search',filterShelf);
      filterShelf();
    }
  }
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',initRealms,{once:true});
  }else{
    initRealms();
  }
})();
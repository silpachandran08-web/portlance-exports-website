// Mobile menu disclosure, shared by every page.
(function(){
  var hd=document.querySelector('.hd'),b=hd&&hd.querySelector('.hd-menu');
  if(!b)return;
  b.addEventListener('click',function(){var o=hd.classList.toggle('open');b.setAttribute('aria-expanded',o)});
  function close(){hd.classList.remove('open');b.setAttribute('aria-expanded','false')}
  matchMedia('(max-width:860px)').addEventListener('change',function(e){if(!e.matches)close()});
  hd.addEventListener('focusout',function(e){if(hd.classList.contains('open')&&!hd.contains(e.relatedTarget))close()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&hd.classList.contains('open')){hd.classList.remove('open');b.setAttribute('aria-expanded','false');b.focus()}});
})();

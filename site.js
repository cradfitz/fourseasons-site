(function(){
  var me=document.currentScript;
  var BASE=(me&&me.getAttribute('data-base'))||'';
  var INDEX=window.FST_INDEX||[];

  // ---------- traffic stats (Cloudflare Web Analytics, free, no cookies) ----------
  // Paste the site token from the Cloudflare dashboard between the quotes to turn it on.
  var CF_TOKEN='33e3fdc789524bda97fd8c90858e494d';
  if(CF_TOKEN){
    var cf=document.createElement('script');cf.type='module';
    cf.src='https://static.cloudflareinsights.com/beacon.min.js';
    cf.setAttribute('data-cf-beacon',JSON.stringify({token:CF_TOKEN}));
    document.head.appendChild(cf);
  }
  function $(s,r){return (r||document).querySelector(s);}
  function $$(s,r){return [].slice.call((r||document).querySelectorAll(s));}
  function norm(s){return (s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}

  // ---------- mobile menu ----------
  var btn=$('#menuBtn'),nav=$('#mobileNav');
  if(btn&&nav){
    btn.addEventListener('click',function(){var open=nav.hidden;nav.hidden=!open;btn.setAttribute('aria-expanded',String(open));if(open){var i=$('#q-mob');if(i)setTimeout(function(){i.focus();},50);}});
    nav.addEventListener('click',function(e){if(e.target.closest('a')){nav.hidden=true;btn.setAttribute('aria-expanded','false');}});
  }

  // ---------- site search (top bar + mobile menu) ----------
  function score(e,toks){
    var t=norm(e.t),all=t+' '+norm(e.s)+' '+norm(e.k);
    for(var i=0;i<toks.length;i++){if(all.indexOf(toks[i])<0)return -1;}
    var q=toks.join(' '),sc=0;
    if(t.indexOf(q)===0)sc+=50; else if(t.indexOf(q)>-1)sc+=30;
    if(e.d)sc+=20;              // destinations first
    if(e.u.indexOf('destinations/')<0&&!e.d)sc+=5;
    return sc;
  }
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  $$('[data-search]').forEach(function(form){
    var input=$('input',form),box=$('.ss-results',form),sel=-1;
    function render(){
      var q=norm(input.value).trim();
      if(!q){box.hidden=true;box.innerHTML='';return;}
      var toks=q.split(/\s+/);
      var hits=INDEX.map(function(e){return {e:e,s:score(e,toks)};}).filter(function(x){return x.s>=0;})
        .sort(function(a,b){return b.s-a.s;});
      var seen={},out=[];
      hits.forEach(function(h){var key=h.e.t+'|'+h.e.u;if(!seen[key]&&out.length<8){seen[key]=1;out.push(h.e);}});
      sel=-1;
      if(!out.length){
        box.innerHTML='<div class="ss-none">No matches. We build custom trips too. <a href="'+BASE+'contact.html">Ask us about it</a>.</div>';
      }else{
        box.innerHTML=out.map(function(e){return '<a role="option" href="'+BASE+e.u+'"><b>'+esc(e.t)+'</b><span>'+esc(e.s)+'</span></a>';}).join('');
      }
      box.hidden=false;
    }
    function move(d){
      var items=$$('a[role="option"]',box);if(!items.length)return;
      sel=(sel+d+items.length)%items.length;
      items.forEach(function(a,i){a.classList.toggle('on',i===sel);});
      items[sel].scrollIntoView({block:'nearest'});
    }
    input.addEventListener('input',render);
    input.addEventListener('focus',function(){if(input.value)render();});
    input.addEventListener('keydown',function(e){
      if(e.key==='ArrowDown'){e.preventDefault();move(1);}
      else if(e.key==='ArrowUp'){e.preventDefault();move(-1);}
      else if(e.key==='Enter'){
        e.preventDefault();
        var items=$$('a[role="option"]',box);
        var go=items[sel>=0?sel:0];if(go)window.location.href=go.getAttribute('href');
      }else if(e.key==='Escape'){box.hidden=true;input.blur();}
    });
    document.addEventListener('click',function(e){if(!form.contains(e.target))box.hidden=true;});
  });

  // ---------- travel packages: search + auto-open groups ----------
  var pk=$('#pkList');
  if(pk){
    var ps=$('#pkSearch'),pe=$('#pkEmpty');
    var groups=$$('.pk-group',pk);
    var initialOpen=groups.map(function(g){return g.open;});
    ps.addEventListener('input',function(){
      var q=norm(ps.value).trim(),toks=q?q.split(/\s+/):[],shown=0;
      groups.forEach(function(g,gi){
        var any=0;
        $$('.trips li',g).forEach(function(li){
          var t=norm(li.textContent),ok=toks.every(function(k){return t.indexOf(k)>-1;});
          li.hidden=!ok;if(ok)any++;
        });
        g.hidden=!any;shown+=any;
        g.open=q?any>0:initialOpen[gi];
      });
      pe.hidden=shown>0;
    });
  }

  // ---------- destinations index: search + distance chips ----------
  var dl=$('#destList');
  if(dl){
    var ds=$('#destSearch'),de=$('#destEmpty'),tier='all';
    var chips=$$('.tier-chips button');
    function applyD(){
      var q=norm(ds.value).trim(),toks=q?q.split(/\s+/):[],shown=0;
      $$('.dtier',dl).forEach(function(sec){
        var tierOk=tier==='all'||sec.getAttribute('data-tier')===tier,any=0;
        $$('.dtile',sec).forEach(function(t){
          var txt=t.getAttribute('data-text')||'',ok=tierOk&&toks.every(function(k){return txt.indexOf(k)>-1;});
          t.hidden=!ok;if(ok)any++;
        });
        sec.hidden=!any;shown+=any;
      });
      de.hidden=shown>0;
    }
    ds.addEventListener('input',applyD);
    chips.forEach(function(c){c.addEventListener('click',function(){tier=c.getAttribute('data-tier');chips.forEach(function(x){x.setAttribute('aria-pressed',String(x===c));});applyD();});});
  }

  // ---------- quote form (contact page) ----------
  // Sends through FormSubmit (https://formsubmit.co) to the office inbox.
  // The first submission triggers a one-time "Activate Form" email to this address;
  // click it once and every request after that is delivered.
  var FORM_TO='travel@fourseasonstoursmemphis.com';
  var form=$('#quoteForm');
  if(form){
    var note=$('#formNote'),dep=$('#f-depart'),ret=$('#f-return'),dest=$('#f-dest');
    // prefill destination when arriving from a destination page (contact.html#nashville)
    var slug=(location.hash||'').slice(1);
    if(slug&&dest&&!dest.value){
      var hit=INDEX.filter(function(e){return e.d===slug;})[0];
      if(hit)dest.value=hit.t;
    }
    dep.addEventListener('change',function(){ret.min=dep.value;if(ret.value&&dep.value&&ret.value<dep.value)ret.value=dep.value;});
    form.addEventListener('submit',function(e){
      e.preventDefault();note.classList.remove('ok','err');
      var missing=$$('[required]',form).filter(function(el){return !el.value.trim();});
      if(missing.length){note.textContent='Please fill in the fields marked with *.';note.classList.add('err');missing[0].focus();return;}
      if(ret.value<dep.value){note.textContent='Return date needs to be on or after the departure date.';note.classList.add('err');ret.focus();return;}
      var fallback='Please call us at (901) 458-4433 or email travel@fourseasonstoursmemphis.com with your trip details.';
      var data={_subject:'Quote request: '+$('#f-name').value.trim(),_template:'table',_captcha:'false',_replyto:$('#f-email').value.trim()};
      $$('input,select,textarea',form).forEach(function(el){
        if(!el.id)return;
        var lab=form.querySelector('label[for="'+el.id+'"]');
        var k=lab?[].filter.call(lab.childNodes,function(n){return n.nodeType===3;}).map(function(n){return n.textContent;}).join(' ').replace(/\*/g,'').replace(/\s+/g,' ').trim():'';k=k||el.id;
        var v=el.type==='checkbox'?(el.checked?'Yes':''):el.value.trim();
        if(v)data[k]=v;
      });
      var btn=$('button[type=submit]',form);btn.disabled=true;note.textContent='Sending...';
      fetch('https://formsubmit.co/ajax/'+FORM_TO,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)})
        .then(function(r){return r.json();})
        .then(function(j){
          if(j&&(j.success===true||j.success==='true')){form.reset();note.textContent='Thank you! Your request was sent. We will be in touch soon.';note.classList.add('ok');}
          else throw 0;
        })
        .catch(function(){note.textContent='Sorry, that did not go through. '+fallback;note.classList.add('err');})
        .then(function(){btn.disabled=false;});
    });
  }
})();

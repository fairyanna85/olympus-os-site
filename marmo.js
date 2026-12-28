'use strict';
const one = (selector,root=document)=>root.querySelector(selector);
const all = (selector,root=document)=>Array.from(root.querySelectorAll(selector));
const section=document.body.dataset.page;
const data=JSON.parse(one('#catalogue')?.textContent || '{}');
const menu=one('#sitemap'),menuBtn=one('#menubtn'),dialog=one('#detail');
function element(tag,cls='',text=''){
  const node=document.createElement(tag);
  node.className=cls; node.textContent=text;
  return node;
}
function icon(name){
  const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use=document.createElementNS(node.namespaceURI,'use');
  node.setAttribute('class','icon');node.setAttribute('aria-hidden','true');
  use.setAttribute('href','marks.svg#'+name);node.append(use);
  return node;
}
menuBtn.onclick=()=>{menu.showModal();menuBtn.setAttribute('aria-expanded',true)};
menu.onclose=()=>menuBtn.setAttribute('aria-expanded',false);
for (const modal of all('dialog')){
  const dismiss=()=>{
    if(modal===dialog && data[location.hash.slice(1)]){
      if(history.state?.card){ history.back();return; }
      history.replaceState(null,'',location.pathname+location.search);
    }
    modal.close();
  };
  one('[data-close]',modal).onclick=dismiss;
  modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  modal.onclick=e=>{
    if(e.target!==modal) return;
    const rect=modal.getBoundingClientRect();
    if(e.clientY<rect.top||e.clientY>rect.bottom||e.clientX<rect.left||e.clientX>rect.right) dismiss();
  };
}
const targets={books:'View book',movies:'View title',youtube:'Visit channel',newsletters:'Read publication',podcasts:'Listen'};
function entryLink(url,label,symbol='external'){
  const a=element('a','button',label);
  a.href=url;a.rel='noopener noreferrer';a.target='_blank';
  a.prepend(icon(symbol));return a;
}
function openCard(value){
  const root=one('#entry');root.replaceChildren();
  dialog.dataset.kind=section;
  if(section==='books'){
    const plate=one('[data-item="'+value.id+'"] .visual').cloneNode(true);
    one('img',plate).loading='eager';root.append(plate);
  }else if(value.img && section!=='newsletters'){
    const source='art/'+value.img+'.webp';
    const art=element('img');art.src=one('[data-art="'+source+'"]')?.src||source;art.alt='';
    root.append(art);
  }
  if(section!=='photography'){
    const meta=[value.category,value.year,value.type==='movie'?'Movie':value.type==='show'?'Show':null].filter(Boolean);
    root.append(element('p','eyebrow',meta.join(' · ')));
  }
  const h=element('h2','',value.title);h.id='entry-name';root.append(h);
  if(value.author && value.author!==value.title)root.append(element('p','credit',value.author));
  if(value.description)root.append(element('p','note',value.description));
  const links=element('div','actions');
  if(value.instagram)links.append(entryLink(value.instagram,'Instagram','instagram'));
  if(value.website)links.append(entryLink(value.website,'Website','website'));
  if(value.url)links.append(entryLink(value.url,value.action||targets[section]));
  root.append(links);
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function route(){
  if(!dialog)return;
  const value=data[location.hash.slice(1)];
  if(value)openCard(value);
  else if(dialog.open)dialog.close();
}
document.addEventListener('click',ev=>{
  const card=ev.target.closest('[data-item]');
  if(!card||ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey)return;
  ev.preventDefault();
  history.pushState({card:true},'',card.href);
  route();
});
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’'".-]/g,'').trim();
function filterGallery(){
  const facets=one('#facets'),toggle=one('#topics'),search=one('#lookup input'),lookup=one('#lookup'),find=one('#find');
  const params=new URLSearchParams(location.search);
  const groupLabels=all('.gallery .group-label');
  const cards=all('.pick'),format=one('#format');
  const normal=cards.map(a=>{
    const v=data[a.dataset.item];return fold([v.title,v.author,v.category,v.year,v.type,a.innerText].filter(Boolean).join(' '));
  });
  let topic=params.get('topic')||'',kind=params.get('type')||'';
  if(!all('[data-facet]').some(b=>b.dataset.facet===topic))topic='';
  if(!all('[data-kind]').some(b=>b.dataset.kind===kind))kind='';
  search.value=params.get('q')||'';
  if(format)format.value=params.get('format')||'';
  const drawer=one('#filters'),shelf=one('.shelf');
  const wide=matchMedia('(min-width:850px)');
  function restore(){
    if(drawer.open)return;
    shelf.prepend(facets);toggle.setAttribute('aria-expanded','false');
  }
  function panel(open){
    if(open&&!wide.matches){
      drawer.append(facets);drawer.showModal();facets.scrollTop=0;
      toggle.setAttribute('aria-expanded','true');
    }else if(drawer.open){drawer.close();restore()}
  }
  drawer.addEventListener('close',restore);
  wide.addEventListener('change',()=>panel(false));
  function showLookup(yes){
    lookup.hidden=!yes;find.setAttribute('aria-expanded',yes);
    if(yes){panel(false);search.focus();search.select()}
    else find.focus();
  }
  function update(){
    const query=fold(search.value),form=format?.value||'';
    const words=query.split(/\s+/);
    const narrow=Boolean(topic||kind||query||form);
    for(const label of groupLabels)label.hidden=narrow;
    let count=0;
    cards.forEach((card,i)=>{
      const v=data[card.dataset.item];
      card.hidden=!!((topic&&v.category!==topic)||(kind&&v.type!==kind)||(form&&v.form!==form)||words.some(w=>!normal[i].includes(w)));
      if(!card.hidden)count++;
      if(section==='movies')one('small',card).textContent=kind?v.year:v.year+' · '+(v.type==='movie'?'Movie':'Show');
    });
    for(const btn of all('[data-facet]'))btn.setAttribute('aria-pressed',btn.dataset.facet===topic);
    for(const btn of all('[data-kind]'))btn.setAttribute('aria-pressed',btn.dataset.kind===kind);
    one('#none').hidden=!!count;
    one('#results').textContent=count+(count===1?' pick':' picks');
    let active=[topic,form?format.selectedOptions[0].textContent:'',query?'“'+search.value+'”':''].filter(Boolean);
    one('#criteria').hidden=!active.length;
    one('#criteria span').textContent=active.join(' · ')+' ('+count+')';
    const here=new URL(location.href);here.searchParams.delete('genres');
    for(const [key,val] of Object.entries({topic,type:kind,format:form,q:search.value.trim()})){
      if(val)here.searchParams.set(key,val);else here.searchParams.delete(key);
    }
    if(location.href!==here.href)history.replaceState(history.state,'',here);
  }
  toggle.onclick=()=>panel(true);
  function realign(){
    if(one('.toolbar').getBoundingClientRect().top<0)one('.toolbar').scrollIntoView({block:'start'});
  }
  for(const btn of all('[data-facet]'))btn.onclick=()=>{topic=btn.dataset.facet;panel(false);update();realign()};
  for(const btn of all('[data-kind]'))btn.onclick=()=>{kind=btn.dataset.kind;panel(false);update()};
  if(format)format.onchange=()=>{panel(false);update();realign()};
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'&&!one('dialog[open]')&&!lookup.hidden)showLookup(false);
  });
  find.onclick=()=>showLookup(true);
  one('#end-search').onclick=()=>{search.value='';showLookup(false);update()};
  search.oninput=update;search.onkeydown=ev=>{if(ev.key==='Enter')showLookup(false)};
  one('#clear').onclick=one('#reset').onclick=()=>{
    topic='';kind='';search.value='';if(format)format.value='';
    lookup.hidden=true;find.setAttribute('aria-expanded',false);panel(false);update();
  };
  update();
  if(params.get('genres')==='open'&&!location.hash)panel(true);
}
if(one('.gallery'))filterGallery();
window.addEventListener('popstate',route);
window.addEventListener('hashchange',route);
route();


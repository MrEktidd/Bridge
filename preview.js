'use strict';
const personalities = {
  rocky: {name:'Rocky', detail:'Engineering · direct and curious', intro:'Rocky here. What are we fixing?', reply:'Check the smallest part first. Find what changed, test it once, and make the next move from there.'},
  athena: {name:'Athena', detail:'Strategy · clear and deliberate', intro:'Athena here. What are we trying to achieve?', reply:'Let’s name the outcome first, then pick the smallest step that gives us useful feedback.'},
  default: {name:'Default', detail:'Everyday · friendly and concise', intro:'Hi. What can I help you with?', reply:'Start with the part you can check quickly. Then you’ll know what’s worth doing next.'}
};
const get = id => document.getElementById(id);
const chat = get('chat'), picker = get('select-crew'), stop = get('stop');
let active = 'rocky', pending = null, readyTimer = null;
try { const saved = localStorage.getItem('the-bridge-preview-crew'); if(Object.hasOwn(personalities,saved)) active=saved; } catch {}
function state(value) {
  get('state').textContent=value.toUpperCase();
  document.querySelector('.left').dataset.state=value;
  stop.disabled=value==='ready';
}
function entry(name,text,isUser=false) {
  const card=document.createElement('div'), label=document.createElement('strong'), body=document.createElement('p');
  card.className=isUser?'entry you':'entry'; label.textContent=name; body.textContent=text;
  card.append(label,body); chat.append(card); chat.scrollTop=chat.scrollHeight; return card;
}
function interrupt(mark=false) {
  if(pending && mark) { const hint=document.createElement('small'); hint.textContent='Reply interrupted'; pending.card.append(hint); }
  if(pending) clearTimeout(pending.timer);
  clearTimeout(readyTimer); pending=null; readyTimer=null; state('ready');
}
function switchTo(name) {
  if(!Object.hasOwn(personalities,name))return;
  interrupt();
  active=name; document.querySelector('.left').dataset.crew=name; picker.value=name; get('persona').textContent=personalities[name].name;
  get('tagline').textContent=personalities[name].detail;
  for(const button of document.querySelectorAll('[data-crew]'))button.setAttribute('aria-pressed',button.dataset.crew===name);
  try { localStorage.setItem('the-bridge-preview-crew',name); } catch {}
  chat.replaceChildren(); entry(personalities[name].name,personalities[name].intro);
}
function tab(name) {
  for(const button of document.querySelectorAll('[data-tab]')){
    const selected=button.dataset.tab===name; button.setAttribute('aria-pressed',selected); get(button.dataset.tab).hidden=!selected;
  }
}
function sample(text) {
  const simulation={card:entry(personalities[active].name,''), timer:null};
  pending=simulation; state('thinking');
  const body=simulation.card.querySelector('p'), words=text.split(' ');
  let shown=0;
  function next(){
    if(pending!==simulation)return;
    state('speaking'); body.textContent=words.slice(0,++shown).join(' '); chat.scrollTop=chat.scrollHeight;
    if(shown<words.length)simulation.timer=setTimeout(next,110);
    else{ pending=null; readyTimer=setTimeout(()=>state('ready'),160); }
  }
  simulation.timer=setTimeout(next,320);
}
for(const [id,p] of Object.entries(personalities)){
  picker.add(new Option(p.name,id));
  const button=document.createElement('button'), title=document.createElement('strong'), desc=document.createElement('p');
  button.type='button'; button.dataset.crew=id; title.textContent=p.name; desc.textContent=p.detail;
  button.append(title,desc); button.addEventListener('click',()=>{switchTo(id);tab('talk');get('message').focus()});
  get('crew-grid').append(button);
}
for(const button of document.querySelectorAll('[data-tab]'))button.addEventListener('click',()=>tab(button.dataset.tab));
picker.addEventListener('change',()=>switchTo(picker.value));
get('preview').addEventListener('click',()=>{interrupt(true);tab('talk');sample(personalities[active].intro);get('talk').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
get('composer').addEventListener('submit',event=>{
  event.preventDefault(); const field=get('message'), value=field.value.trim(); if(!value)return;
  interrupt(true); field.value=''; entry('You',value,true); sample(personalities[active].reply);
});
get('clear').addEventListener('click',()=>{interrupt();chat.replaceChildren();entry(personalities[active].name,personalities[active].intro)});
stop.addEventListener('click',()=>{interrupt(true);get('message').focus()});
switchTo(active);

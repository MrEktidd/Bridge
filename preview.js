'use strict';
const personalities = {
  rocky: {name:'Rocky', detail:'Engineering · direct and curious', intro:'Rocky here. What are we fixing?', reply:'Check the smallest part first. Find what changed, test it once, and make the next move from there.'},
  athena: {name:'Athena', detail:'Strategy · clear and deliberate', intro:'Athena here. What are we trying to achieve?', reply:'Let’s name the outcome first, then pick the smallest step that gives us useful feedback.'},
  default: {name:'Default', detail:'Everyday · friendly and concise', intro:'Hi. What can I help you with?', reply:'Start with the part you can check quickly. Then you’ll know what’s worth doing next.'}
};
const get = id => document.getElementById(id);
const basePalettes={rocky:['#c5e8ff','#820627'],athena:['#642885','#29a857'],default:['#a8f2cc','#315567']};
const paletteKey='the-bridge-preview-palettes';
const hex=/^#[0-9a-f]{6}$/i, overrides=Object.create(null);
try{
 const saved=JSON.parse(localStorage.getItem(paletteKey)||'{}');
 for(const key of Object.keys(basePalettes)){
  const pair=saved?.[key];
  if(Array.isArray(pair)&&pair.length===2&&pair.every(v=>typeof v==='string'&&hex.test(v)))overrides[key]=pair;
 }
}catch{}
const colorInputs=[get('core-color'),get('field-color')];
function applyPalette(){
 const pair=overrides[active]||basePalettes[active], body=document.body;
 body.style.setProperty('--core-color',pair[0]);body.style.setProperty('--field-color',pair[1]);
 body.dataset.coreColor=pair[0];body.dataset.fieldColor=pair[1];
 for(let i=0;i<2;i++){colorInputs[i].value=pair[i];get(i===0?'core-code':'field-code').textContent=pair[i].toUpperCase();}
}
function savePalettes(){try{localStorage.setItem(paletteKey,JSON.stringify(overrides));}catch{}}
for(const input of colorInputs){
 input.addEventListener('input',()=>{
  const pair=colorInputs.map(x=>x.value);
  if(pair.every(x=>hex.test(x))){overrides[active]=pair;applyPalette();}
 });
 input.addEventListener('change',savePalettes);
}
get('reset-colors').addEventListener('click',()=>{delete overrides[active];applyPalette();savePalettes()});
let lastCaption=null;
function caption(name,text){
  get('caption-name').textContent=name;
  get('caption-text').textContent=text;
}
const chat = get('chat'), picker = get('select-crew'), stop = get('stop');
let active = 'rocky', pending = null, readyTimer = null, held=false;
try { const saved = localStorage.getItem('the-bridge-preview-crew'); if(Object.hasOwn(personalities,saved)) active=saved; } catch {}
function state(value) {
  if(document.body.dataset.state===value&&get('state').textContent===value.toUpperCase())return;
  get('state').textContent=value.toUpperCase();
  document.body.dataset.state=value;
  get('phase-copy').textContent={ready:'AWAITING INPUT',listening:'LISTENING SIMULATION',thinking:'BUILDING SAMPLE REPLY',speaking:'TRANSMISSION ACTIVE'}[value];
  stop.disabled=value==='ready';
}
function entry(name,text,isUser=false) {
  const card=document.createElement('div'), label=document.createElement('strong'), body=document.createElement('p');
  card.className=isUser?'entry you':'entry'; label.textContent=name; body.textContent=text;
  card.append(label,body); chat.append(card); if(!isUser&&text){lastCaption=card;caption(name,text)} chat.scrollTop=chat.scrollHeight; return card;
}
function interrupt(mark=false) {
  held=false; get('listen').setAttribute('aria-pressed','false');
  if(pending && mark) { const hint=document.createElement('small'); hint.textContent='Reply interrupted'; pending.card.append(hint); if(lastCaption===pending.card)caption(personalities[active].name,pending.card.querySelector('p').textContent||'Transmission interrupted.'); }
  if(pending) clearTimeout(pending.timer);
  clearTimeout(readyTimer); pending=null; readyTimer=null; state('ready');
}
function switchTo(name) {
  if(!Object.hasOwn(personalities,name))return;
  interrupt();
  active=name; document.body.dataset.crew=name; applyPalette(); picker.value=name; get('persona').textContent=personalities[name].name;
  get('tagline').textContent=personalities[name].detail;
  for(const button of document.querySelectorAll('[data-crew]'))button.setAttribute('aria-pressed',button.dataset.crew===name);
  try { localStorage.setItem('the-bridge-preview-crew',name); } catch {}
  chat.replaceChildren(); entry(personalities[name].name,personalities[name].intro);
}
function tab(name) {
  document.body.dataset.view=name;
  for(const button of document.querySelectorAll('[data-tab]')){
    const selected=button.dataset.tab===name; button.setAttribute('aria-pressed',selected); get(button.dataset.tab).hidden=!selected;
  }
}
function sample(text) {
  const simulation={card:entry(personalities[active].name,''), timer:null};
  pending=simulation; state('thinking');lastCaption=simulation.card;
  const body=simulation.card.querySelector('p'), words=text.split(' ');
  let shown=0;
  function next(){
    if(pending!==simulation)return;
    state('speaking'); body.textContent=words.slice(0,++shown).join(' '); if(lastCaption===simulation.card)caption(personalities[active].name,body.textContent); chat.scrollTop=chat.scrollHeight;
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
get('preview').addEventListener('click',()=>{interrupt(true);tab('talk');sample(personalities[active].intro)});
get('composer').addEventListener('submit',event=>{
  event.preventDefault(); const field=get('message'), value=field.value.trim(); if(!value)return;
  interrupt(true); field.value=''; entry('You',value,true); sample(personalities[active].reply);
});
get('clear').addEventListener('click',()=>{interrupt();chat.replaceChildren();entry(personalities[active].name,personalities[active].intro)});
stop.addEventListener('click',()=>{interrupt(true);get('message').focus()});
const logButton=get('toggle-log'), logLens=get('log-lens');
logButton.addEventListener('click',()=>{
 logLens.hidden=!logLens.hidden;
 logButton.setAttribute('aria-expanded',String(!logLens.hidden));
 if(!logLens.hidden)chat.scrollTop=chat.scrollHeight;
});
for(let j=0;j<32;j++){
 const bar=document.createElement('i');
 bar.style.setProperty('--bar',(4+Math.round(13*Math.pow(Math.sin(j*.68),2)*Math.sin(Math.PI*j/31)))+'px');
 bar.style.setProperty('--phase',(-j*.034)+'s');document.querySelector('.signal-meter').append(bar);
}
const hold=get('listen');
function startHold(){
  if(held)return;
  interrupt(true);tab('talk');held=true;hold.setAttribute('aria-pressed','true');state('listening');
}
function releaseHold(send){
  if(!held)return;
  held=false;hold.setAttribute('aria-pressed','false');
  if(send){entry('You · demo','Bridge, report in.',true);sample(personalities[active].intro);}else state('ready');
}
hold.addEventListener('pointerdown',e=>{if(e.button!==0)return;hold.setPointerCapture(e.pointerId);startHold()});
hold.addEventListener('pointerup',()=>releaseHold(true));
hold.addEventListener('pointercancel',()=>releaseHold(false));
hold.addEventListener('lostpointercapture',()=>releaseHold(false));
hold.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)startHold()}});
hold.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();releaseHold(true)}});
hold.addEventListener('blur',()=>releaseHold(false));
window.addEventListener('blur',()=>releaseHold(false));
const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
let override=null;
const motionButton=get('motion');
function showMotion(){
 const yes=!systemMotion.matches&&override!==false;
 document.body.dataset.motion=yes?'on':'off';
 motionButton.setAttribute('aria-pressed',String(yes));
 motionButton.querySelector('span').textContent=systemMotion.matches?'System off':yes?'On':'Off';
 motionButton.disabled=systemMotion.matches;
}
motionButton.addEventListener('click',()=>{override=document.body.dataset.motion!=='on';showMotion()});
systemMotion.addEventListener('change',showMotion);
showMotion();
switchTo(active);

const warmDemo=get('warm-demo');
warmDemo.addEventListener('click',()=>{
 const status=warmDemo.querySelector('span');
 status.textContent='Simulating';warmDemo.disabled=true;
 setTimeout(()=>{status.textContent='Preview complete';warmDemo.disabled=false},620);
});

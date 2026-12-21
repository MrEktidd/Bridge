'use strict';
// Procedural artwork, rendered once. Only the small viewport layers move.
(() => {
  const canvas=document.getElementById('orbital');
  const c=canvas && canvas.getContext('2d');
  if(!c)return;
  const W=canvas.width,H=canvas.height, cx=830,cy=422, r=336;
  const pi=Math.PI, TAU=2*pi;
  let seed=217;
  const random=()=> ((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const stars=c.createLinearGradient(0,0,W,H);
  stars.addColorStop(0,'#0c111a'); stars.addColorStop(.53,'#101b29'); stars.addColorStop(1,'#080c13');
  c.fillStyle=stars;c.fillRect(0,0,W,H);
  for(let i=0;i<920;i++){
    const x=random()*W,y=random()*H,v=random(),rad=v>.987?1.75: v>.92?.9:.43;
    c.fillStyle='rgba(178,218,245,'+(v*.64+.04)+')';
    c.beginPath(); c.arc(x,y,rad,0,TAU);c.fill();
    if(v>.987){ c.fillStyle='rgba(133,209,248,.23)'; c.fillRect(x-5,y-.35,10,.7);c.fillRect(x-.35,y-5,.7,10); }
  }
  const air=c.createRadialGradient(cx,cy,r-3,cx,cy,r+58);
  air.addColorStop(0,'rgba(115,183,246,.55)');air.addColorStop(.12,'rgba(63,140,225,.28)');air.addColorStop(1,'rgba(42,112,196,0)');
  c.fillStyle=air;c.fillRect(cx-r-60,cy-r-60,r*2+120,r*2+120);
  const layer=document.createElement('canvas');
  const size=590;layer.width=layer.height=size;
  const p=layer.getContext('2d'), bitmap=p.createImageData(size,size), pixels=bitmap.data;
  function hash(x,y){
    let h=Math.imul(x,0x27d4eb2d)^Math.imul(y,0x165667b1);
    h=Math.imul(h^(h>>>15),0x85ebca6b);
    return ((h^(h>>>15))>>>0)/4294967295;
  }
  function noise(x,y){
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
    const a=hash(ix,iy)*(1-u)+hash(ix+1,iy)*u;
    const b=hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u;
    return a*(1-v)+b*v;
  }
  function ridges(x,y){
    return (1-Math.abs(2*noise(x,y)-1))*.62+(1-Math.abs(2*noise(x*2.15+11,y*2.15)-1))*.25+noise(x*5.01,y*5.01)*.13;
  }
  const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const nx=(x+.5-size*.5)/(size*.5-1), ny=(y+.5-size*.5)/(size*.5-1);
    const rr=nx*nx+ny*ny;
    if(rr>1)continue;
    const z=Math.sqrt(1-rr), lat=Math.asin(ny), lon=Math.atan2(nx,z);
    const u=lon*4+26, v=lat*6+13;
    const grain=hash(x,y)-.5;
    const base=noise(u,v)*.66+noise(u*2.06,v*2.06)*.24+noise(u*4.03,v*4.03)*.10;
    const fold=ridges(u*2.3+base*2.5,v*2.3);
    const shelf=clamp((base-.455)*9);
    const high=clamp((fold-.51)*2.4);
    const relief=(fold-ridges(u*2.3+base*2.5+.055,v*2.3-.055))*220;
    const ice=clamp((high*.9+Math.abs(ny)*.63-.49)*1.7)*shelf;
    const darkBlue=15+base*26;
    let red=darkBlue+shelf*(20+high*60+relief)+ice*58;
    let green=darkBlue+19+shelf*(22+high*62+relief)+ice*57;
    let blue=darkBlue+35+shelf*(28+high*53+relief)+ice*64;
    const cloud1=noise(u*1.8+noise(v*2.5,u*1.9)*2.55,v*2.8);
    const cloud2=noise(u*4.2+cloud1,v*6);
    const clouds=clamp((cloud1*.77+cloud2*.23-.54)*2.4) * (.45+.55*z);
    red+=clouds*114;green+=clouds*122;blue+=clouds*131;
    const lit=clamp((nx*-.46+ny*-.77+z*.34+.14)*1.55);
    const rim=Math.pow(1-z,4.4)*lit;
    const terminator=clamp(1-Math.abs(lit-.19)*5)*rim;
    const light=.07+.91*lit;
    const i=(y*size+x)*4;
    pixels[i]=red*light+rim*49+terminator*20+grain*6;
    pixels[i+1]=green*light+rim*105+grain*7;
    pixels[i+2]=blue*light+rim*143+grain*8;
    pixels[i+3]=clamp((1-rr)*152)*255;
  }
  p.putImageData(bitmap,0,0);c.drawImage(layer,cx-r,cy-r,r*2,r*2);
  c.save(); c.setLineDash([2,7]); c.strokeStyle='rgba(131,197,231,.52)'; c.lineWidth=1.15;
  c.beginPath();c.ellipse(cx-5,cy-24,441,102,-.32,-3.11,.33);c.stroke();
  c.setLineDash([]);c.strokeStyle='rgba(117,186,228,.22)';
  c.beginPath();c.ellipse(cx-5,cy-24,441,102,-.32,.31,2.64);c.stroke();
  c.restore();
  const fl=c.createLinearGradient(0,0,W,0);
  fl.addColorStop(0,'#070b11');fl.addColorStop(.24,'rgba(7,11,17,.97)');fl.addColorStop(.45,'rgba(7,11,17,.52)');fl.addColorStop(.7,'rgba(7,11,17,0)');
  c.fillStyle=fl;c.fillRect(0,0,W,H);
  const deck=document.querySelector('.left');
  const motion=matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
  let frame=0;
  deck.addEventListener('pointermove',e=>{
    if(!motion.matches||frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;const box=deck.getBoundingClientRect();
      deck.style.setProperty('--px',((e.clientX-box.left)/box.width-.5)*13+'px');
      deck.style.setProperty('--py',((e.clientY-box.top)/box.height-.5)*10+'px');
    });
  });
  deck.addEventListener('pointerleave',()=>{
    if(frame)cancelAnimationFrame(frame);frame=0;
    deck.style.removeProperty('--px');deck.style.removeProperty('--py');
  });
})();
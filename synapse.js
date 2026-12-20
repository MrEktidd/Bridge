'use strict';
(() => {
 const canvas=document.getElementById('core-art'), display=canvas.parentElement, core=display.parentElement;
 const label=document.getElementById('render-mode'), motion=matchMedia('(prefers-reduced-motion: reduce)');
 let gl;try{gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false})}catch{}
 if(!gl){label.textContent='LITE VISUALIZER';return}
 const vertex='attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}';
 const frag=`
 precision highp float;
 uniform vec2 res, aim;
 uniform float tm,state,signature,strike;
 uniform vec3 tint, fieldTint;
 vec2 spin(vec2 p,float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c)*p;}
 float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
 float waves(vec3 p,float t){
   p+=.26*sin(p.zxy*3.8+vec3(.24*t,-.29*t,.21*t));
   return sin(p.x)*cos(p.y)+sin(p.y)*cos(p.z)+sin(p.z)*cos(p.x);
 }
 void main(){
 vec2 uv=(2.*gl_FragCoord.xy-res)/min(res.x,res.y);
 vec2 centered=uv-aim*.045;
 vec3 ray=normalize(vec3(centered*.56,1.));
 vec3 cam=vec3(0.,0.,-3.15);
 float t=tm*(.32+.24*state);
 float rad=length(centered);
 float beat=.5+.5*sin(tm*(3.4+state*1.15)+sin(tm*1.7)*1.5);
 float rhythm=state<2.5?.027:beat*.18;
 float focus=state==1.? .22 : (state==2.? .06 : 0.);
 vec3 sum=vec3(0.);
 float power=0.;
 for(int i=0;i<40;i++){
   float k=float(i), z=2.0+k*.058;
   vec3 p=cam+ray*z;
   p.xz=spin(p.xz,t*.24+signature*.6); p.xy=spin(p.xy,-t*.11+aim.x*.14);
   float r=length(p);
   float b=sin(p.x*4.+p.z*3.+t)*sin(p.y*4.2-t)*.074; if(state==2.){p.yz=spin(p.yz,1.4*t);b+=.032*sin(p.x*21.+t*1.4);}
   float edge=.80+rhythm-focus+b*1.65;
   float mask=(1.-smoothstep(edge-.25,edge+.18,r));
   float flow=waves(p*(8.4+signature*.55),t);
   float thread=pow(max(0.,1.-abs(flow)*4.5),7.);
   float nested=pow(max(0.,1.-abs(waves(p*18.2,t)*6.)),5.);
   float web=(thread*.72+nested*.24)*mask;
   float surface=exp(-abs(r-edge)*46.)*(.17+.83*pow(abs(sin(flow*2.5+t*.6)),4.));
   float knot=exp(-r*r*16.)*(.24+.56*beat);
   float beam=web*(.5+.6*pow(abs(sin(p.z*11.+p.x*18.-t*2.3)),5.))+surface*.25+knot*.15;
   vec3 heat=mix(mix(fieldTint,tint,smoothstep(.23,.75,mask)),mix(tint,vec3(.94,.96,1.),.58),smoothstep(.32,.95,beam));
   sum+=heat*beam*.22;
   power+=beam*.063;
 }
 float angle=atan(centered.y,centered.x);
 float radius=.51+(.04*sin(angle*5.+t*.4)+.025*sin(angle*11.-t*.8))*(.8+.32*signature);
 float plasma=exp(-abs(rad-radius)*71.)*(.32+.68*pow(abs(sin(angle*13.+t)),7.));
 float branch=0.;
 for (int j=0;j<7;j++){
   float f=float(j);
   float a=(f/7.)*6.283+.19*sin(t*.32+f)+signature*.15;
   vec2 q=spin(centered,-a);
   float curve=.046*sin(q.x*18.+t+f*1.8)+.016*sin(q.x*51.-t*1.8+f);
   float thin=exp(-abs(q.y-curve)*87.);
   float fade=smoothstep(.25,.43,q.x)*(1.-smoothstep(.56,.95,q.x));
   branch+=thin*fade*(.32+.32*sin(q.x*27.-t*2.+f));
 }
 float ripple=exp(-abs(rad-(.42+strike*.46))*79.)*strike*(.34+.66*state/3.);
 float dust=h(vec3(floor(centered*91.),.14))*h(vec3(floor(centered*122.),.15));
 float glow=exp(-rad*4.7)*(.22+beat*.067);
 float pulsePhase=fract(tm*(state==3.?1.06:.73));
 float ringPath=state==1.?mix(.92,.29,pulsePhase):mix(.26,1.,pulsePhase);
 float cadence=sin(pulsePhase*3.14159);
 float wave=(state==1.||state==3.)?exp(-abs(rad-ringPath)*64.)*cadence*.46:0.;
 sum+=fieldTint*(glow+plasma*.38+branch*.76);
 sum+=tint*(wave+ripple*.53+pow(dust,12.)*(1.-smoothstep(.37,1.12,rad))*.7);
 sum+=mix(tint,vec3(.95,.96,1.),.52)*pow(max(0.,power-.12),1.14)*.64;
 float spine=exp(-abs(centered.y)*87.)*exp(-abs(centered.x)*8.5);
 sum+=mix(tint,vec3(1.,.94,.86),.6)*(.43*spine+exp(-rad*25.)*.49);
 float alpha=clamp(max(max(sum.r,sum.g),sum.b)*1.78,0.,1.)*(1.-smoothstep(.77,1.18,rad));
 gl_FragColor=vec4(clamp(sum/max(alpha,.1),0.,1.),alpha);
 }`;
 const compile=(kind,src)=>{const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 let prog;
 try{
   prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);
   if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 }catch(e){console.warn('Synapse lite visualizer:',e.message);label.textContent='LITE VISUALIZER';return}
 gl.useProgram(prog);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(prog,'a');gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(a);
 const loc={};for(const key of ['res','aim','tm','state','signature','strike','tint','fieldTint'])loc[key]=gl.getUniformLocation(prog,key);
 const signature={rocky:0,athena:1,default:2}, toRgb=(hex)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 const phases={ready:0,listening:1,thinking:2,speaking:3};
 const body=document.body, start=performance.now();let last=0,req=0,changed=start,x=0,y=0,lost=false,phase=body.dataset.state;
 const animated=()=>!motion.matches&&body.dataset.motion!=='off'&&!document.hidden&&!lost;
 function draw(now){
  if(lost)return;
  const size=Math.max(120,Math.min(460,Math.round(display.clientWidth*.85)));
  if(canvas.width!==size||canvas.height!==size){canvas.width=canvas.height=size;gl.viewport(0,0,size,size)}
  const palette=toRgb(body.dataset.coreColor||'#c5e8ff'), fieldTone=toRgb(body.dataset.fieldColor||'#820627');
  const phaseTints={listening:[.26,1.,.81],thinking:[.55,.42,1.],speaking:[1,.72,.32]};
  const mood=phaseTints[body.dataset.state];
  const tone=palette.slice(0,3).map((c,i)=>mood?c*.31+mood[i]*.69:c);
  if(phase!==body.dataset.state){phase=body.dataset.state;changed=now}
  const time=animated()?(now-start)/1000:1.3;
  gl.viewport(0,0,size,size);gl.uniform2f(loc.res,size,size);gl.uniform2f(loc.aim,x,y);gl.uniform1f(loc.tm,time);
  gl.uniform1f(loc.state,phases[phase]||0);gl.uniform1f(loc.signature,signature[body.dataset.crew]||0);gl.uniform1f(loc.strike,animated()?Math.exp(-(now-changed)/415):0);
  gl.uniform3f(loc.tint,...tone);gl.uniform3f(loc.fieldTint,...fieldTone);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 }
 function loop(now){req=0;if(now-last>=(phase==='ready'?76:42)){last=now;draw(now)}if(animated())req=requestAnimationFrame(loop)}
 function refresh(){if(lost)return;draw(performance.now());if(animated()&&!req)req=requestAnimationFrame(loop);if(!animated()&&req){cancelAnimationFrame(req);req=0}}
 core.addEventListener('pointermove',e=>{if(!animated())return;const b=core.getBoundingClientRect();x=(e.clientX-b.left)/b.width-.5;y=.5-(e.clientY-b.top)/b.height;});
 core.addEventListener('pointerleave',()=>{x=y=0;});
 new MutationObserver(refresh).observe(body,{attributes:true,attributeFilter:['data-state','data-crew','data-motion','data-core-color','data-field-color']});
 new ResizeObserver(refresh).observe(display);motion.addEventListener('change',refresh);
 document.addEventListener('visibilitychange',refresh);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;if(req)cancelAnimationFrame(req);display.dataset.render='lite';label.textContent='LITE VISUALIZER'});
 display.dataset.render='shader';label.textContent='SHADER ONLINE';refresh();
})();
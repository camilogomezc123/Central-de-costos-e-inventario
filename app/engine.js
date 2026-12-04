/* UCI Occidente WebGL voxel renderer.
 * Motor 3D real escrito con WebGL nativo; cero librerías externas.
 * No representa a pacientes reales ni constituye un dispositivo médico.
 */
(function(){
'use strict';
const PI=Math.PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function norm(a){const l=Math.hypot(...a)||1;return a.map(x=>x/l)}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0])}
function lookAt(eye,target){const z=norm(eye.map((x,i)=>x-target[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function multiply(a,b){const o=new Float32Array(16);for(let col=0;col<4;col++)for(let row=0;row<4;row++){let r=0;for(let k=0;k<4;k++)r+=a[k*4+row]*b[col*4+k];o[col*4+row]=r}return o}
function project(p,m,w,h){const x=p[0],y=p[1],z=p[2];let a=m[0]*x+m[4]*y+m[8]*z+m[12],b=m[1]*x+m[5]*y+m[9]*z+m[13],cw=m[3]*x+m[7]*y+m[11]*z+m[15];if(cw<=.01)return null;return [(a/cw*.5+.5)*w,(-b/cw*.5+.5)*h]}
// Un color fuerte por condición (igual en la cama, la etiqueta, la lista y el Modo fácil). Gris = cama vacía.
const H={tot:'#ff6b6b',tqt:'#ffa94d',vaso:'#c084fc',estable:'#51cf66',piso:'#4dabf7',vacia:'#8b9aa5'};
const BEDNAME={tot:'Intubado (TOT)',tqt:'Traqueostomía',vaso:'Vasoactivo',estable:'Estable',piso:'Para piso',vacia:'Vacía'};
function rgb(hex){let h=hex.replace('#','');if(h.length===3)h=h.split('').map(a=>a+a).join('');let n=parseInt(h,16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}
function hash(a,b,s){let h=Math.sin(a*127.1+b*311.7+s*74.7)*43758.5453;return h-Math.floor(h)}
function darken(hex,f){return '#'+rgb(hex).map(v=>clamp(Math.round(v*255*f),0,255).toString(16).padStart(2,'0')).join('')}
function shader(gl,type,source){let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
function createProgram(gl){let vs=shader(gl,gl.VERTEX_SHADER,`attribute vec3 aPos; attribute vec3 aNorm; attribute vec3 aColor; uniform mat4 uVP; varying vec3 vColor; varying float vFog; void main(){ vec4 clip=uVP*vec4(aPos,1.);gl_Position=clip; float diff=max(0.,dot(normalize(aNorm),normalize(vec3(-0.6,1.,0.75)))); vColor=aColor*(0.64+0.36*diff); vFog=clamp((clip.z/clip.w-0.3)*0.36,0.,0.19); }`);
let fs=shader(gl,gl.FRAGMENT_SHADER,`precision mediump float; varying vec3 vColor; varying float vFog; void main(){vec3 color=mix(vColor,vec3(.05,.16,.23),vFog);gl_FragColor=vec4(color,1.);}`);const p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p}
const C={floor:'#24475c',tile1:'#264e61',tile2:'#2b566a',seam:'#122d43',wall:'#b9d9e6',wallTrim:'#6fa6ba',glass:'#6b9fba',scrub:'#368cbc',scrubDark:'#266e9c',pillow:'#f2f9f6',white:'#eaf4f0',skin:'#ecc19a',hair:'#64473d',shadow:'#102638',bed:'#758d9e',metal:'#becfd8',monitor:'#10334b',screen:'#091d2b',ecg:'#65f8b3',red:'#df6e78'};
class Uci3D{
 constructor(canvas,overlay,onSelect){this.canvas=canvas;this.overlay=overlay;this.onSelect=onSelect;this.gl=canvas.getContext('webgl',{antialias:true,alpha:false})||canvas.getContext('experimental-webgl',{antialias:true,alpha:false});this.software=!this.gl;this.ctx=this.software?canvas.getContext('2d'):null;if(!this.gl&&!this.ctx)throw Error('No existe contexto gráfico disponible');if(this.gl){this.program=createProgram(this.gl);const gl=this.gl;this.buffer=gl.createBuffer();this.aPos=gl.getAttribLocation(this.program,'aPos');this.aNorm=gl.getAttribLocation(this.program,'aNorm');this.aColor=gl.getAttribLocation(this.program,'aColor');this.uVP=gl.getUniformLocation(this.program,'uVP');gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.035,.10,.15,1)}this.scene=[];this.vertices=[];this.faces=[];this.beds=[];this.labels=[];this.yaw=.42;this.elev=.88;this.dist=27;this.wantedDist=27;this.target=[0,0,0];this.wantedTarget=[0,0,0];this.selected=0;this.unit=null;this.profiles=[];this.avatars=[];this.down=null;this.drag=false;this.bind();this.loop();}
 bind(){const c=this.canvas,pts=new Map();let pinch=null;c.style.touchAction='none';
  c.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});try{c.setPointerCapture(e.pointerId)}catch(_){}if(pts.size===2){const [p,q]=[...pts.values()];pinch={d:Math.hypot(p.x-q.x,p.y-q.y)||1,dist:this.wantedDist};this.down=null;this.drag=true;return}if(pts.size>2)return;this.down={x:e.clientX,y:e.clientY,yaw:this.yaw,elev:this.elev};this.drag=false});
  c.addEventListener('pointermove',e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&pts.size>=2){const [p,q]=[...pts.values()];const d=Math.hypot(p.x-q.x,p.y-q.y)||1;this.wantedDist=clamp(pinch.dist*pinch.d/d,9,56);return}if(!this.down)return;let dx=e.clientX-this.down.x,dy=e.clientY-this.down.y;if(Math.abs(dx)+Math.abs(dy)>(e.pointerType==='touch'?10:6))this.drag=true;if(this.drag){this.yaw=this.down.yaw+dx*.008;this.elev=clamp(this.down.elev+dy*.006,.27,1.38)}});
  const end=e=>{const was=!!pinch;pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(e.type==='pointerup'&&!was&&!this.drag&&this.down){const b=this.pick(e.clientX,e.clientY);if(b>=0)this.focus(b)}if(was||pts.size===0){this.down=null;if(pts.size===0)this.drag=false}};
  c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
  c.addEventListener('wheel',e=>{e.preventDefault();this.wantedDist=clamp(this.wantedDist+Math.sign(e.deltaY)*2,9,56)},{passive:false});window.addEventListener('resize',()=>this.resize())}
 setUnit(unit,profiles){this.unit=unit;this.profiles=profiles||[];this.selected=0;this.makeBeds();this.build();this.reset();this.refreshLabels()}
 setProfile(index,p){this.profiles[index]=p;this.build();this.refreshLabels()}
 setAvatars(arr){this.avatars=Array.isArray(arr)?arr:[];this.build()}
 setAvatar(index,id){this.avatars[index]=id;this.build()}
 setStaffVisible(v){this.showStaff=!!v;this.build()}
 setSelected(index){this.selected=index;this.build();this.refreshLabels()}
 focus(index){if(index<0||index>=this.beds.length)return;this.selected=index;let b=this.beds[index];this.wantedTarget=[b.x*.55,0,b.z*.53];this.wantedDist=clamp(this.unit.beds>14?17:14,11,25);this.build();this.refreshLabels();if(this.onSelect)this.onSelect(index)}
 reset(){this.wantedTarget=[0,0,this.unit?.beds>14?1.0:-1.6];this.wantedDist=this.unit?.beds>14?34:25;this.yaw=.46;this.elev=.93}
 zoom(dir){this.wantedDist=clamp(this.wantedDist+dir*2.8,9,56)}
 pick(clientX,clientY){let r=this.canvas.getBoundingClientRect(),x=clientX-r.left,y=clientY-r.top,best=-1,d=95;for(let i=0;i<this.beds.length;i++){const b=this.beds[i],p=project([b.x,1.2,b.z],this.vp,r.width,r.height);if(!p)continue;let dd=Math.hypot(x-p[0],y-p[1]);if(dd<d){d=dd;best=i}}return best}
 makeBeds(){let n=this.unit.beds,side=Math.ceil(n*.34),back=n-side*2;if(back<1){side=Math.floor((n-1)/2);back=n-side*2}const zstep=2.66,zStart=-6.2;const a=[];for(let i=0;i<side;i++)a.push({x:-6.1,z:zStart+i*zstep,r:PI/2,wing:'Izquierda'});for(let i=0;i<side;i++)a.push({x:6.1,z:zStart+i*zstep,r:-PI/2,wing:'Derecha'});for(let i=0;i<back;i++)a.push({x:(i-(back-1)/2)*1.75,z:-8.95,r:0,wing:'Fondo'});this.beds=a}
 addBox(x,y,z,w,h,d,color,rot=0){const co=rgb(color),hx=w/2,hy=h/2,hz=d/2;const P=[[-hx,-hy,-hz],[hx,-hy,-hz],[hx,hy,-hz],[-hx,hy,-hz],[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]];const faces=[[[0,3,2,1],[0,0,-1]],[[4,5,6,7],[0,0,1]],[[0,4,7,3],[-1,0,0]],[[1,2,6,5],[1,0,0]],[[3,7,6,2],[0,1,0]],[[0,1,5,4],[0,-1,0]]];const cs=Math.cos(rot),sn=Math.sin(rot);for(const [inds,n] of faces){const seq=[inds[0],inds[1],inds[2],inds[0],inds[2],inds[3]];let nn=[n[0]*cs+n[2]*sn,n[1],-n[0]*sn+n[2]*cs];const corners=inds.map(v=>{let p=P[v];return [p[0]*cs+p[2]*sn+x,p[1]+y,-p[0]*sn+p[2]*cs+z]});if(this.software){let center=[0,0,0];corners.forEach(q=>q.forEach((v,k)=>center[k]+=v/4));let df=.64+.36*Math.max(0,dot(nn,norm([-.6,1,.75])));let shaded='#'+co.map(t=>clamp(Math.round(t*255*df),0,255).toString(16).padStart(2,'0')).join('');this.faces.push({corners,center,normal:nn,color:shaded})}for(let v of seq){let p=P[v],px=p[0]*cs+p[2]*sn+x,pz=-p[0]*sn+p[2]*cs+z;this.vertices.push(px,p[1]+y,pz,...nn,...co)}}}
 addQuad(x,y,z,w,d,color,rot=0){const co=rgb(color),hx=w/2,hz=d/2,cs=Math.cos(rot),sn=Math.sin(rot);const L=[[-hx,-hz],[-hx,hz],[hx,hz],[hx,-hz]];const corners=L.map(([a,c])=>[a*cs+c*sn+x,y,-a*sn+c*cs+z]);if(this.software){let center=[0,0,0];corners.forEach(q=>q.forEach((v,k)=>center[k]+=v/4));let df=.64+.36*Math.max(0,dot([0,1,0],norm([-.6,1,.75])));this.faces.push({corners,center,normal:[0,1,0],color:'#'+co.map(t=>clamp(Math.round(t*255*df),0,255).toString(16).padStart(2,'0')).join('')})}for(const k of [0,1,2,0,2,3])this.vertices.push(...corners[k],0,1,0,...co)}
 unitQuad(b,x,y,z,w,d,color){const cs=Math.cos(b.r),sn=Math.sin(b.r);this.addQuad(b.x+x*cs+z*sn,y,b.z-x*sn+z*cs,w,d,color,b.r)}
 pixelTop(b,x,y,z,w,d,color,step,seed){const nx=Math.max(1,Math.round(w/step)),nz=Math.max(1,Math.round(d/step)),sx=w/nx,sz=d/nz;for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++)this.unitQuad(b,x-w/2+(ix+.5)*sx,y+.003,z-d/2+(iz+.5)*sz,sx*.999,sz*.999,darken(color,.9+.16*hash(ix,iz,seed)))}
 unitBox(b,x,y,z,w,h,d,color){const cs=Math.cos(b.r),sn=Math.sin(b.r);this.addBox(b.x+x*cs+z*sn,y,b.z-x*sn+z*cs,w,h,d,color,b.r)}
 build(){this.vertices=[];this.faces=[];const gl=this.gl,n=this.unit?.beds||8;let maxwing=Math.ceil(n*.34),floorZ=Math.max(7,(-6.2+(maxwing-1)*2.66)+3.5),back=-12;for(let x=-9;x<9;x+=1.5){for(let z=back;z<floorZ;z+=1.5){let parity=(Math.round((x+9)/1.5)+Math.round((z-back)/1.5))%2;this.addBox(x+.75,-.12,z+.75,1.46,.16,1.46,parity?C.tile1:C.tile2);if(!this.software)for(let a=0;a<4;a++)for(let c=0;c<4;c++)this.addQuad(x+.02+a*.365+.1825,-.037,z+.03+c*.365+.1825,.36,.36,darken(parity?C.tile1:C.tile2,.92+.14*hash(Math.round(x*4)+a,Math.round(z*4)+c,3)))}}
 // Walls of the U, thick white modules with teal details
 this.addBox(-8.8,.7,(floorZ+back)/2,.32,1.45,floorZ-back,C.wall);this.addBox(8.8,.7,(floorZ+back)/2,.32,1.45,floorZ-back,C.wall);this.addBox(0,.7,back,17.5,1.45,.34,C.wall);this.addBox(-8.8,1.52,(floorZ+back)/2,.36,.16,floorZ-back,C.wallTrim);this.addBox(8.8,1.52,(floorZ+back)/2,.36,.16,floorZ-back,C.wallTrim);this.addBox(0,1.52,back,17.8,.16,.36,C.wallTrim);
 // Wall ventilation windows and instrument cabinets
 for(let z=-9.5;z<floorZ-1;z+=3){for(let x of [-8.57,8.57]){this.addBox(x,1.05,z,.09,.59,1.3,'#6b9fba');this.addBox(x,1.05,z,.12,.03,1.2,'#2a647f')}}
 // Entrance, corridor line and nursing station
 for(let z=-6.6;z<floorZ;z+=1.4)this.addBox(0,-.016,z,.14,.025,1.0,'#426d80');this.addBox(0,.34,-.6,2.75,.7,1.55,'#d7e5e9');this.addBox(0,.72,-.6,2.9,.16,1.72,'#77b0c8');this.addBox(-.77,1.0,-.65,.7,.57,.11,'#122c43');this.addBox(.77,1.0,-.65,.7,.57,.11,'#122c43');this.addBox(-.77,1.03,-.57,.53,.38,.035,'#64d4ad');this.addBox(.77,1.03,-.57,.53,.38,.035,'#52bfe7');this.addBox(0,.83,.11,.74,.12,.35,'#f1e5c6');this.addBox(0,.48,.42,.15,.7,.13,'#486178');
 // equipo UCI de pie, estilo bloque (ver avatares.js · STAFF)
 const AVS=window.UCI_AVATARS;if(AVS&&AVS.staff&&this.showStaff!==false){for(const s of AVS.staff){const sb={x:s.pos[0],z:s.pos[1],r:s.rot||0};AVS.buildStaff((x,y,z,w,h,d,c)=>this.unitBox(sb,x,y,z,w,h,d,c),s)}}else{this.addBox(1.85,.43,1.65,.55,.75,.36,'#fcfcfa');this.addBox(1.85,1.04,1.65,.38,.38,.38,'#e7ba92')}
 this.beds.forEach((b,i)=>this.makeBed(b,i,this.profiles[i]||'vacia'));
 if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.vertices),gl.STATIC_DRAW)}this.vertexCount=this.vertices.length/9;}
 makeBed(b,i,profile){const u=(x,y,z,w,h,d,color)=>this.unitBox(b,x,y,z,w,h,d,color);const selected=i===this.selected,c=H[profile]||H.tot,empty=profile==='vacia';
 // cubicle ring, floor marker and slotted divider wall
 u(0,-.003,0,2.68,.05,2.60,selected?c:darken(c,empty?.6:.82));u(0,.027,0,2.27,.08,2.27,'#1c3f53');
 u(-1.4,.62,-.08,.08,1.17,2.5,'#4c829a');u(-1.4,1.20,-.08,.10,.10,2.58,'#8ac6d1');
 // cama estilo bloque (Minecraft-like): patas y base de madera, colchón, manta pixelada, almohada y cabecero
 const avatar=(this.avatars||[])[i]||'clinico',AV=window.UCI_AVATARS;
 const blanket=empty?'#d9dee2':c,stripe=empty?'#c3cbd1':darken(c,.75),wood='#a07a45',woodDark='#6e5130';
 for(const x of [-.53,.53])for(const z of [-.98,.98])u(x,.14,z,.16,.28,.16,woodDark);
 u(0,.36,0,1.24,.18,2.2,wood);for(const x of [-.622,.622]){u(x,.33,0,.012,.025,2.2,woodDark);u(x,.40,0,.012,.025,2.2,woodDark)}
 u(0,.51,0,1.18,.12,2.12,'#e8e4da');
 u(0,.62,.22,1.28,.12,1.72,blanket);this.pixelTop(b,0,.68,.22,1.28,1.72,blanket,.16,i*97+13);
 u(0,.72,.62,.58,.1,.78,darken(blanket,.9));
 u(0,.625,-.585,1.30,.13,.12,stripe);
 u(0,.66,-.83,.86,.16,.42,'#f4f4ee');this.pixelTop(b,0,.74,-.83,.86,.42,'#f4f4ee',.14,i*13+5);
 u(0,.66,-1.13,1.3,.66,.1,wood);u(0,1.0,-1.13,1.36,.07,.14,woodDark);u(0,.55,-1.077,1.3,.02,.01,woodDark);u(0,.77,-1.077,1.3,.02,.01,woodDark);
 u(0,.52,1.13,1.3,.36,.08,wood);u(0,.71,1.13,1.34,.05,.12,woodDark);
 // avatar estilo bloque: cabeza 8×8 con cara pixel-art (ver avatares.js). Solo decorativo, no altera el soporte clínico
 if(empty){/* cama vacía: sin paciente ni equipos */}else if(AV)AV.build(u,avatar);else{u(0,1.13,-.52,.48,.48,.48,C.skin);u(0,.80,-.16,.62,.24,.46,C.scrub)}

 // vital signs monitor on arm
 u(.86,1.5,-.65,.19,.98,.18,'#819cae');u(.91,1.79,-.68,.92,.63,.22,'#7ba8b8');u(.93,1.8,-.56,.72,.43,.05,C.screen);u(.8,1.87,-.52,.11,.065,.012,'#7affce');u(1.01,1.92,-.52,.09,.035,.013,'#50b7ed');u(.76,1.76,-.52,.09,.05,.011,'#69edaa');u(.94,1.75,-.52,.06,.12,.01,'#72e1cd');u(1.15,1.78,-.52,.09,.04,.01,'#7bfbb1');
 // color occupancy lights
 u(0,1.73,-1.05,.49,.1,.12,c);if(empty)return;
 if(profile==='tot'||profile==='tqt'){
   // ventilator, tubing and pixel hose (TQT enters lower neck, TOT at mouth)
   u(1.68,.92,.03,.83,1.22,.65,'#b7d4de');u(1.69,1.31,.38,.64,.5,.08,'#20536a');u(1.7,1.33,.44,.46,.33,.02,'#0b293c');u(1.57,1.42,.458,.14,.08,.01,'#7be8c0');u(1.84,1.31,.458,.15,.06,.01,'#68cce6');
   u(1.51,.18,.08,.12,.4,.11,'#5d8194');u(1.86,.18,.08,.12,.4,.11,'#5d8194');
   const endz=profile==='tot'?-0.24:-.27;
   u(.59,1.09,endz,.76,.11,.1,'#75d7ee');u(.90,1.16,-.14,.13,.23,.11,'#7bbfe2');u(1.25,1.22,-.13,.58,.1,.1,'#74cce6');
   if(profile==='tot'){u(0,1.05,-.22,.18,.13,.17,'#e7f6f7');u(0,1.04,-.16,.08,.08,.25,'#a4e0f1')}
   else {u(0,1.015,-.27,.18,.11,.2,'#f0f8fa');u(0,1.10,-.28,.1,.15,.1,'#76cfe0')}
 }else if(profile==='vaso'){
   u(1.43,1.27,.31,.11,2,.12,'#bccbd6');u(1.18,2.14,.25,.42,.55,.23,'#e66b83');u(1.73,2.15,.25,.42,.55,.23,'#fa9b9b');u(1.45,1.45,.3,.64,.38,.21,'#8bbccc');u(1.47,1.43,.42,.47,.2,.02,'#17364c');u(1.24,1.4,.44,.11,.05,.01,'#7af0d1');u(.86,1.02,-.05,.74,.045,.05,'#f49daf');
 }else if(profile==='estable'||profile==='piso'){
  u(1.54,.42,.15,.64,.76,.64,'#8eafb9');u(1.55,.81,.13,.60,.12,.7,'#c0d0d5');u(1.54,1.0,.13,.34,.08,.36,'#6debc6');
 }
 }
 refreshLabels(){this.overlay.innerHTML='';this.labels=[];this.beds.forEach((b,i)=>{const label=document.createElement('button');label.type='button';label.className='bed-label';label.setAttribute('aria-label',`Abrir cama ${i+1}`);const pf=this.profiles[i]||'vacia';label.innerHTML=`<span class="bed-num">Cama ${i+1}</span>${BEDNAME[pf]||pf}`;label.style.background=H[pf]||H.vacia;label.classList.toggle('empty',pf==='vacia');label.classList.toggle('active',i===this.selected);label.addEventListener('click',()=>this.focus(i));this.overlay.appendChild(label);this.labels.push(label)})}
 resize(){const r=this.canvas.getBoundingClientRect(),pixel=Math.min(window.devicePixelRatio||1,1.8),w=Math.max(2,Math.round(r.width*pixel)),h=Math.max(2,Math.round(r.height*pixel));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;this.gl?.viewport(0,0,w,h)}this.cssWidth=r.width;this.cssHeight=r.height;}
 drawSoftware(eye){const ctx=this.ctx,device=this.canvas.width/this.cssWidth;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#092031';ctx.fillRect(0,0,this.canvas.width,this.canvas.height);ctx.setTransform(device,0,0,device,0,0);const vis=[];for(const face of this.faces){const dir=eye.map((v,i)=>v-face.center[i]);if(dot(face.normal,dir)<=.004)continue;const pts=face.corners.map(c=>project(c,this.vp,this.cssWidth,this.cssHeight));if(pts.some(x=>x===null))continue;const dist=dot(dir,dir);vis.push({pts,dist,color:face.color})}vis.sort((a,b)=>b.dist-a.dist);for(const f of vis){ctx.beginPath();ctx.moveTo(f.pts[0][0],f.pts[0][1]);for(let i=1;i<4;i++)ctx.lineTo(f.pts[i][0],f.pts[i][1]);ctx.closePath();ctx.fillStyle=f.color;ctx.fill()}ctx.setTransform(1,0,0,1,0,0)}
 loop(){const render=()=>{if(this.paused){requestAnimationFrame(render);return}this.resize();this.dist+=(this.wantedDist-this.dist)*.12;for(let i=0;i<3;i++)this.target[i]+=(this.wantedTarget[i]-this.target[i])*.11;const ce=Math.cos(this.elev),se=Math.sin(this.elev);let eye=[this.target[0]+Math.sin(this.yaw)*ce*this.dist,this.target[1]+se*this.dist,this.target[2]+Math.cos(this.yaw)*ce*this.dist];this.vp=multiply(perspective(.71,this.cssWidth/this.cssHeight,.1,150),lookAt(eye,this.target));const gl=this.gl;if(gl){gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);gl.uniformMatrix4fv(this.uVP,false,this.vp);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);const stride=9*4;gl.enableVertexAttribArray(this.aPos);gl.enableVertexAttribArray(this.aNorm);gl.enableVertexAttribArray(this.aColor);gl.vertexAttribPointer(this.aPos,3,gl.FLOAT,false,stride,0);gl.vertexAttribPointer(this.aNorm,3,gl.FLOAT,false,stride,3*4);gl.vertexAttribPointer(this.aColor,3,gl.FLOAT,false,stride,6*4);if(this.vertexCount)gl.drawArrays(gl.TRIANGLES,0,this.vertexCount)}else if(!this.lastDraw||performance.now()-this.lastDraw>35){this.drawSoftware(eye);this.lastDraw=performance.now()}for(let i=0;i<this.labels.length;i++){let b=this.beds[i],p=project([b.x,1.9,b.z],this.vp,this.cssWidth,this.cssHeight),el=this.labels[i];if(!p||p[0]<-30||p[0]>this.cssWidth+30||p[1]<100||p[1]>this.cssHeight-60){el.style.display='none'}else{el.style.display='';el.style.left=p[0]+'px';el.style.top=p[1]+'px'}}requestAnimationFrame(render)};requestAnimationFrame(render)}
}
window.Uci3D=Uci3D;
})();

/* UCI Occidente 3D · Avatares estilo bloque (Minecraft-like) v8
 * Cada avatar es una cabeza cúbica de 8×8×8 "píxeles" con la cara dibujada en pixel-art,
 * más bloques extra (sombreros, orejas, pelo) y colores de cuerpo/manta.
 * Los personajes de Nintendo / Disney / otros son HOMENAJES no oficiales hechos solo con bloques
 * de color: no incluyen recursos, marcas ni diseños licenciados. Uso privado/demostración.
 * Unidades de los bloques extra: píxeles de cabeza (la cabeza ocupa -4..4 en x, y, z; la cara mira a +z).
 */
(function(){
'use strict';
const DEF={k:'#1d1b24',e:'#4a2c1a',w:'#f6f6f1',b:'#3b6fd1',m:'#a84848',l:'#d6587a',p:'#f2a0ae',n:null,r:'#d93b35',g:'#3fae4a',y:'#f3d756',o:'#f2a22e',t:'#f0d0a7'};
// ayudas para pelo / gorros (en píxeles de cabeza)
const top=(c,y0=3)=>[-4.12,y0,-4.12,4.12,4.25,4.0,c];
const sides=(c,y0=0,zf=2)=>[[-4.25,y0,-4.12,-3.95,4.1,zf,c],[3.95,y0,-4.12,4.25,4.1,zf,c]];
const back=(c,y0=-4)=>[-4.12,y0,-4.3,4.12,4.1,-3.9,c];
const hair=(c,y0=0,zf=2)=>[top(c),...sides(c,y0,zf),back(c,y0)];
const capBrim=(c,y=2,len=6.4)=>[-4,y,4,4,y+.6,len,c];

const A=[
 // ───────── Originales ─────────
 {id:'clinico',name:'Clásico',emoji:'🩺',group:'Originales',skin:'#e9b88f',
  face:['hhhhhhhh','hh....hh','........','.wk..kw.','........','...nn...','..mmmm..','........'],pal:{h:'#5a3d30'},
  x:[...hair('#5a3d30',1)],torso:'#368cbc',sleeve:'#368cbc',blanket:'#5aa2cf'},
 {id:'astro',name:'Astronauta',emoji:'🚀',group:'Originales',skin:'#e8bd94',
  face:['wwwwwwww','w......w','w.k..k.w','w......w','w..mm..w','wwwwwwww','wwrwwbww','wwwwwwww'],
  x:[[-4.6,-4.6,-4.6,4.6,4.7,3.95,'w'],[-.4,4.7,-.4,.4,6.2,.4,'#9aa7b8'],[-.8,6.2,-.8,.8,7,.8,'#e65a5a']],torso:'#edf2fa',sleeve:'#dfe6f0',hand:'#cfd6e2',blanket:'#3d4a6b'},
 {id:'robot',name:'Robot asistente',emoji:'🤖',group:'Originales',skin:'#f1f4f8',
  face:['wwwwwwww','wkkkkkkw','wkckkckw','wckckckw','wkkkkkkw','wkkcckkw','wkkkkkkw','wwwwwwww'],pal:{c:'#4fe3f0'},
  x:[[-4.9,-1.5,-1.5,-4,1.5,1.5,'#2f5fb8'],[4,-1.5,-1.5,4.9,1.5,1.5,'#2f5fb8'],[-5,-.5,-.5,-4.8,.5,.5,'#4fe3f0'],[4.8,-.5,-.5,5,.5,.5,'#4fe3f0'],[-4.12,3.6,-4.12,4.12,4.3,2,'#2f5fb8']],
  torso:'#f1f4f8',sleeve:'#2f5fb8',hand:'#2b3140',blanket:'#3f5f70',stripe:'#4fe3f0'},
 {id:'explorador',name:'Explorador',emoji:'🧭',group:'Originales',skin:'#e2ad80',
  face:['hhhhhhhh','h......h','........','.wk..kw.','........','...nn...','..mmmm..','........'],pal:{h:'#6b4423'},
  x:[...sides('#6b4423',1),back('#6b4423',-2),[-5.6,3,-5.6,5.6,3.6,5.6,'#b97a45'],[-4.1,3.6,-4.1,4.1,6.2,4.1,'#e3a958'],[-4.15,3.6,-4.15,4.15,4.2,4.15,'#7a4d2a']],
  torso:'#60c38d',sleeve:'#60c38d',blanket:'#8a6a3f'},
 {id:'guardiana',name:'Heroína',emoji:'🦸',group:'Originales',skin:'#e8b996',
  face:['hhhhhhhh','hh....hh','vvvvvvvv','vwkvvkwv','h......h','h..ll..h','h......h','h......h'],pal:{h:'#3b2a4f',v:'#9e91ed'},
  x:[...hair('#3b2a4f',-4),[-4.3,-8,-4.3,4.3,-4,-2,'#3b2a4f']],torso:'#927adb',sleeve:'#927adb',blanket:'#d9475a'},
 {id:'vibora',name:'Jefe Víbora',emoji:'🐍',group:'Originales',skin:'#4fb24a',
  face:['........','kk....kk','wg....gw','gk....kg','........','yyyyyyyy','ywddddwy','yyrryyyy'],pal:{g:'#3fae4a',y:'#e9e6a0',d:'#7a2a3a',r:'#e5607a'},
  x:[[-3.6,4,-2.5,3.6,5.8,2.5,'w'],[-3.65,4.5,-2.55,3.65,5.1,2.55,'#2f5fb8'],[-4,-4,4,4,-1,5.4,'#4fb24a'],[-4.02,-4.02,4,4.02,-3.2,5.42,'#e9e6a0'],[-3,-3.1,5.4,3,-2.2,5.5,'#7a2a3a'],[-2.6,-2.5,5.45,-2,-2,5.56,'w'],[2,-2.5,5.45,2.6,-2,5.56,'w'],[-.6,-3.7,5.4,.6,-2.6,6.3,'#e5607a']],
  torso:'#283f7a',sleeve:'#4fb24a',hand:'#4fb24a',blanket:'#2e4d6e',stripe:'#e9e6a0'},

 // ───────── Pacientes UCI (de las ilustraciones del equipo) ─────────
 {id:'pac_rizado',name:'Paciente rizado',emoji:'😴',group:'Pacientes UCI',skin:'#efc29c',
  face:['hhhhhhhh','hhhhhhhh','h......h','.kk..kk.','........','...nn...','..mmmm..','........'],pal:{h:'#4a2f20'},
  x:[...hair('#4a2f20',0),[-4.6,2.4,-4.6,4.6,4.9,1,'#4a2f20'],[-2,4.4,-2,2,5.2,2,'#4a2f20']],torso:'#dfe8f2',sleeve:'#dfe8f2',blanket:'#5b8fd0',stripe:'#f4f4ee'},
 {id:'pac_senora',name:'Paciente señora',emoji:'😊',group:'Pacientes UCI',skin:'#f1c8a6',
  face:['hhhhhhhh','hhh..hhh','h......h','hkk..kkh','hp....ph','h.mmmm.h','h......h','h......h'],pal:{h:'#5a3a26'},
  x:[...hair('#5a3a26',-4),[-4.7,-5,-4.6,4.7,4.8,1,'#5a3a26']],torso:'#dfe8f2',sleeve:'#dfe8f2',blanket:'#5b8fd0',stripe:'#f4f4ee'},
 {id:'pac_abuelo',name:'Abuelo',emoji:'👴',group:'Pacientes UCI',skin:'#e8b996',
  face:['........','hh....hh','hgg..ggh','.kk..kk.','........','..ssss..','..mmmm..','........'],pal:{h:'#b9b4ad',g:'#8f8a84',s:'#c8c3bc'},
  x:[...sides('#b9b4ad',-1,1),[-4.12,-1,-4.3,4.12,2,-3.9,'#b9b4ad'],[-5,-1,-1,-4,1.4,1,'#e8b996'],[4,-1,-1,5,1.4,1,'#e8b996']],torso:'#dfe8f2',sleeve:'#dfe8f2',blanket:'#5b8fd0',stripe:'#f4f4ee'},
 {id:'pac_abuela',name:'Abuela',emoji:'👵',group:'Pacientes UCI',skin:'#efc6a6',
  face:['hhhhhhhh','hh....hh','h......h','hkk..kkh','hp....ph','h.mmmm.h','h......h','........'],pal:{h:'#c9c6c1'},
  x:[...hair('#c9c6c1',-2),[-4.6,1.5,-4.6,4.6,4.8,1,'#c9c6c1']],torso:'#dfe8f2',sleeve:'#dfe8f2',blanket:'#8fc0e8',stripe:'#f4f4ee'},
 {id:'pac_barba',name:'Paciente con barba',emoji:'🧔',group:'Pacientes UCI',skin:'#e7b78f',
  face:['hhhhhhhh','hh....hh','h......h','.kk..kk.','b..nn..b','bb....bb','bbmmmmbb','.bbbbbb.'],pal:{h:'#3e2a1c',b:'#6b4c38'},
  x:[...hair('#3e2a1c',0)],torso:'#f0e6ea',sleeve:'#f0e6ea',blanket:'#8fc0e8',stripe:'#f4f4ee'},

 // ───────── Mundo Mario (homenajes Nintendo) ─────────
 {id:'mario',name:'Mario',emoji:'🍄',group:'Mundo Mario',skin:'#f0b98c',
  face:['rrrrrrrr','rrrwwrrr','hh....hh','.wb..bw.','...nn...','.mmmmmm.','........','........'],pal:{h:'#4a2a1a',m:'#3a2418'},
  x:[top('r',2),...sides('r',2,4),[-4.12,-3,-4.3,4.12,2,-3.9,'#4a2a1a'],capBrim('r'),[-4.12,2,-4.3,4.12,4.25,-3.9,'r']],torso:'#d93b35',sleeve:'#d93b35',hand:'w',blanket:'#2c5fb8',stripe:'#f3d85b'},
 {id:'luigi',name:'Luigi',emoji:'🟢',group:'Mundo Mario',skin:'#f0b98c',
  face:['gggggggg','gggwwggg','h......h','.wb..bw.','...nn...','..mmmm..','.m....m.','........'],pal:{g:'#2da756',h:'#4a2a1a',m:'#3a2418'},
  x:[top('g',2),...sides('g',2,4),[-4.12,-3,-4.3,4.12,2,-3.9,'#4a2a1a'],capBrim('g'),[-4.12,2,-4.3,4.12,4.25,-3.9,'g']],torso:'#2da756',sleeve:'#2da756',hand:'w',blanket:'#2c5fb8',stripe:'#f3d85b'},
 {id:'peach',name:'Peach',emoji:'👑',group:'Mundo Mario',skin:'#f6d3bd',
  face:['yyyyyyyy','yy....yy','y......y','ywb..bwy','yp....py','y..ll..y','y......y','yy....yy'],pal:{y:'#f5c86c',b:'#3d8bd9'},
  x:[...hair('#f5c86c',-4),[-4.3,-8,-4.3,4.3,-4,-1.5,'#f5c86c'],[-2.5,4,-1,2.5,5,1,'#f3d756'],[-2.5,5,-1,-1.5,6,1,'#f3d756'],[-.5,5,-1,.5,6.3,1,'#f3d756'],[1.5,5,-1,2.5,6,1,'#f3d756'],[-.4,4.2,1,.4,4.8,1.2,'#56c5e1']],
  torso:'#e87eb9',sleeve:'#f6b3d6',hand:'w',blanket:'#f29ac8'},
 {id:'daisy',name:'Daisy',emoji:'🌼',group:'Mundo Mario',skin:'#f3c9a6',
  face:['hhhhhhhh','hhh..hhh','h......h','hwb..bwh','hp....ph','h..ll..h','h......h','........'],pal:{h:'#c9692a',b:'#3d8bd9'},
  x:[...hair('#c9692a',-2),[-2.2,4,-1,2.2,5,1,'#f3d756'],[-2.2,5,-1,-1.2,5.9,1,'#f3d756'],[1.2,5,-1,2.2,5.9,1,'#f3d756'],[-.5,4.2,1,.5,4.9,1.2,'#5fd16a']],
  torso:'#f2c230',sleeve:'#f6d86a',hand:'w',blanket:'#f6a93b'},
 {id:'yoshi',name:'Yoshi',emoji:'🦖',group:'Mundo Mario',skin:'#4daf62',
  face:['........','........','........','........','........','........','........','........'],
  x:[[-3.2,3.5,-1,-.4,7.2,2,'w'],[.4,3.5,-1,3.2,7.2,2,'w'],[-2.2,4.6,2,-1.1,6.4,2.2,'k'],[1.1,4.6,2,2.2,6.4,2.2,'k'],
     [-3.6,-4,4,3.6,1,7.4,'s'],[-1.7,-.4,7.4,-.8,.4,7.55,'#2c7a3c'],[.8,-.4,7.4,1.7,.4,7.55,'#2c7a3c'],[-3.62,-4,4,3.62,-2.6,7.42,'#f4fbef'],
     [-.8,1,-5,.8,3,-4,'#e2463f'],[-.8,-2,-5,.8,0,-4,'#e2463f']],
  torso:'#f4fbef',sleeve:'#4daf62',hand:'#4daf62',blanket:'#55bd69',stripe:'#e2463f'},
 {id:'toad',name:'Toad',emoji:'🍄',group:'Mundo Mario',skin:'#f1c9a1',
  face:['........','........','........','.k....k.','.k....k.','........','..mmmm..','........'],pal:{m:'#7a2a2a'},
  x:[[-5.6,2,-5.6,5.6,6,5.6,'w'],[-1.6,3,5.6,1.6,5.4,5.75,'r'],[5.6,2.6,-1.6,5.75,5,1.6,'r'],[-5.75,2.6,-1.6,-5.6,5,1.6,'r'],[-1.6,6,-1.6,1.6,6.15,1.6,'r'],[-1.6,2.6,-5.75,1.6,5,-5.6,'r']],
  torso:'#385eba',sleeve:'#385eba',hand:'#f1c9a1',blanket:'#e8e4d8',stripe:'#d93b35'},
 {id:'bowser',name:'Bowser',emoji:'🐢',group:'Mundo Mario',skin:'#7eb341',
  face:['hhhhhhhh','kk....kk','.wr..rw.','........','yyyyyyyy','yyyyyyyy','yyyyyyyy','yyyyyyyy'],pal:{h:'#e0502e',y:'#f2d26b',r:'#c42a2a'},
  x:[[-4.6,3.6,-1,-3,6.6,.6,'#f4ecd2'],[3,3.6,-1,4.6,6.6,.6,'#f4ecd2'],[-2.2,4,-4.4,2.2,5.6,-.5,'#e0502e'],[-4.12,-1,-4.3,4.12,4.25,-3.9,'#e0502e'],
     [-4,-4,4,4,-.6,6.3,'#f2d26b'],[-3,-1.1,5.4,-2.2,-.1,6.35,'w'],[2.2,-1.1,5.4,3,-.1,6.35,'w'],[-1.8,-1.4,6.3,-.8,-.8,6.45,'k'],[.8,-1.4,6.3,1.8,-.8,6.45,'k']],
  torso:'#f2d26b',sleeve:'#7eb341',hand:'#7eb341',blanket:'#3d7a2c',stripe:'#e0502e'},
 {id:'wario',name:'Wario',emoji:'💛',group:'Mundo Mario',skin:'#f0b98c',
  face:['yyyyyyyy','yyywwyyy','hh....hh','.wb..bw.','..pppp..','.mmppmm.','m.wwww.m','........'],pal:{y:'#f6d23c',h:'#4a2a1a',m:'#3a2418',p:'#f19aa6'},
  x:[top('y',2),...sides('y',2,4),[-4.12,-3,-4.3,4.12,2,-3.9,'#4a2a1a'],capBrim('y'),[-4.12,2,-4.3,4.12,4.25,-3.9,'y'],[-3,-5.2,-1,3,-4,4,'s']],torso:'#f6d23c',sleeve:'#f6d23c',hand:'w',blanket:'#6a3fa0',stripe:'#f6d23c'},
 {id:'waluigi',name:'Waluigi',emoji:'💜',group:'Mundo Mario',skin:'#f0b98c',
  face:['vvvvvvvv','vvvwwvvv','h......h','.wb..bw.','...nn...','mmmmmmmm','m......m','........'],pal:{v:'#5c2d91',h:'#4a2a1a',m:'#3a2418'},
  x:[top('v',2),...sides('v',2,4),[-4.12,-3,-4.3,4.12,2,-3.9,'#4a2a1a'],capBrim('v'),[-4.12,2,-4.3,4.12,4.25,-3.9,'v'],[-.5,-1.2,4,.5,0,6,'#f19aa6']],torso:'#5c2d91',sleeve:'#5c2d91',hand:'w',blanket:'#2b1d48',stripe:'#f2a22e'},
 {id:'rosalina',name:'Rosalina',emoji:'⭐',group:'Mundo Mario',skin:'#f6dccb',
  face:['hhhhhhhh','hhhhh..h','hhhh...h','hhh..wbh','hh.....h','h...ll.h','h......h','h......h'],pal:{h:'#f2eac6',b:'#3fa9c9'},
  x:[...hair('#f2eac6',-4),[-4.3,-8,-4.3,4.3,-4,-1.5,'#f2eac6'],[-1,4,0,1,5.3,1.4,'#d6f2ff'],[-.35,5.3,.4,.35,5.9,1,'#9fe3ff']],
  torso:'#67cfd6',sleeve:'#9ee2e6',hand:'#f6dccb',blanket:'#4ea5c6',stripe:'#f3d756'},
 {id:'boo',name:'Boo',emoji:'👻',group:'Mundo Mario',skin:'#f6f6f2',
  face:['........','........','.kk..kk.','.k....k.','........','.kwkkwk.','.krrrrk.','..rrrr..'],pal:{r:'#e25d6a'},
  x:[[-5,-3,-3,5,3,3,'s'],[-3,-5,-3,3,5,3,'s']],torso:'#f6f6f2',sleeve:'#f6f6f2',hand:'#f6f6f2',blanket:'#9aa6c9'},
 {id:'dk',name:'Donkey Kong',emoji:'🦍',group:'Mundo Mario',skin:'#6b3f22',
  face:['........','.tttttt.','tkttttkt','tttttttt','tttkkttt','tttttttt','.tkkkkt.','..tttt..'],pal:{t:'#e8b98a'},
  x:[[-1,4,-1,1,5.6,2,'#4f2c16'],[-5.2,-1,-1,-4,1.6,1,'#e8b98a'],[4,-1,-1,5.2,1.6,1,'#e8b98a']],torso:'#6b3f22',sleeve:'#6b3f22',hand:'#e8b98a',blanket:'#c8352f',stripe:'#f3d756'},
 {id:'goomba',name:'Goomba',emoji:'🍄',group:'Mundo Mario',skin:'#9b5a2e',
  face:['........','kk....kk','.wk..kw.','.wk..kw.','........','tttttttt','twttttwt','tttttttt'],pal:{t:'#f0c890'},
  x:[[-5.2,0,-5.2,5.2,4.6,3.95,'s']],torso:'#f0c890',sleeve:'#9b5a2e',hand:'#5a3018',blanket:'#7a4520'},

 // ───────── Mundo Disney (homenajes) ─────────
 {id:'mickey',name:'Mickey',emoji:'🐭',group:'Mundo Disney',skin:'#f2cfac',
  face:['kkkkkkkk','kkk..kkk','k.w..w.k','k.k..k.k','k..kk..k','k.k..k.k','k..kk..k','kk....kk'],pal:{k:'#1d1b22'},
  x:[...hair('#1d1b22',-4,3),[-6.6,3,-1,-3,6.6,0,'#1d1b22'],[3,3,-1,6.6,6.6,0,'#1d1b22']],torso:'#c73e44',sleeve:'#1d1b22',hand:'w',blanket:'#e8c74a',stripe:'#c73e44'},
 {id:'minnie',name:'Minnie',emoji:'🎀',group:'Mundo Disney',skin:'#f2cfac',
  face:['kkkkkkkk','kkk..kkk','kkw..wkk','k.k..k.k','k..kk..k','k..ll..k','k......k','kk....kk'],pal:{k:'#1d1b22'},
  x:[...hair('#1d1b22',-4,3),[-6.6,3,-1,-3,6.6,0,'#1d1b22'],[3,3,-1,6.6,6.6,0,'#1d1b22'],[-3,4,0,3,6,1.6,'#ed74a3'],[-1.8,4.8,1.6,-1.2,5.4,1.7,'w'],[1.2,4.4,1.6,1.8,5,1.7,'w']],
  torso:'#e780a9',sleeve:'#1d1b22',hand:'w',blanket:'#f6b3cf',stripe:'#f3d756'},
 {id:'donald',name:'Donald',emoji:'🦆',group:'Mundo Disney',skin:'#f8f8f4',
  face:['cccccccc','kkkkkkkk','........','.bk..kb.','........','oooooooo','oooooooo','........'],pal:{c:'#2f5fb8',b:'#3b8be0',o:'#f2a22e'},
  x:[[-4.25,3,-4.25,4.25,5.2,4,'#2f5fb8'],[-4.3,2.5,-4.3,4.3,3,4,'#1d1b24'],[-.8,1,-5.5,.8,2.8,-4.2,'#1d1b24'],[-3.5,-3.2,4,3.5,-1,7,'#f2a22e']],
  torso:'#2f5fb8',sleeve:'#2f5fb8',hand:'w',blanket:'#3a6fc9',stripe:'#d93b35'},
 {id:'goofy',name:'Goofy',emoji:'🐶',group:'Mundo Disney',skin:'#24222b',
  face:['gggggggg','kwwkkwwk','kwkkkkwk','kttttttk','tttkkttt','tttttttt','tttwwttt','.tttttt.'],pal:{g:'#3e8f4a',t:'#f2cfac',k:'#24222b'},
  x:[[-4.6,3.9,-4.6,4.6,4.5,4.6,'#3e8f4a'],[-3,4.5,-3,3,8,3,'#3e8f4a'],[-5.2,-6,-1.5,-4,3,1.5,'#24222b'],[4,-6,-1.5,5.2,3,1.5,'#24222b'],[-1,-1,4,1,1,5.6,'#24222b']],
  torso:'#e8742e',sleeve:'#e8742e',hand:'w',blanket:'#2c62b0',stripe:'#1d1b24'},
 {id:'elsa',name:'Elsa',emoji:'❄️',group:'Mundo Disney',skin:'#f3d9c6',
  face:['hhhhhhhh','hhh....h','h......h','h.b..b.h','h......h','h..ll..h','h......h','........'],pal:{h:'#f0eadc',b:'#5a8fd6'},
  x:[...hair('#f0eadc',-4),[3.4,-9,-.5,5.6,-2,2.4,'#f0eadc'],[3.6,-10,-.3,5.4,-9,2.2,'#a6def0']],torso:'#70cde2',sleeve:'#bde9f5',blanket:'#a6def0',stripe:'#edf7ff'},
 {id:'anna',name:'Anna',emoji:'🌸',group:'Mundo Disney',skin:'#f5d3bd',
  face:['hhhhhhhh','hhhh...h','h......h','hwb..bwh','hf....fh','h..ll..h','h......h','........'],pal:{h:'#a2492b',b:'#3d74c4',f:'#d9a07f'},
  x:[...hair('#a2492b',-4),[-5.6,-9,0,-3.6,-2,2,'#a2492b'],[3.6,-9,0,5.6,-2,2,'#a2492b'],[-1.2,4.25,-1,-.4,4.4,3,'#f3ede6']],
  torso:'#2b3a6b',sleeve:'#3e5fa0',blanket:'#b03a6e',stripe:'#f0c94a'},
 {id:'olaf',name:'Olaf',emoji:'⛄',group:'Mundo Disney',skin:'#f8fbff',
  face:['........','........','.kk..kk.','........','........','.kkkkkk.','..kwwk..','........'],
  x:[[-3.5,4,-3.5,3.5,5.6,3.5,'s'],[-.6,-.2,4,.6,.8,7.2,'#f08a24'],[-.3,5.6,-.3,.3,8,.3,'#6b4423'],[-1.6,6.6,-.3,-.3,7.2,.3,'#6b4423'],[.3,7,-.3,1.4,7.6,.3,'#6b4423']],
  torso:'#f8fbff',sleeve:'#6b4423',hand:'#6b4423',blanket:'#bfe4f6',stripe:'#f8fbff'},
 {id:'moana',name:'Moana',emoji:'🌊',group:'Mundo Disney',skin:'#b97a56',
  face:['hhhhhhhh','hh....hh','h......h','hwk..kwh','h......h','h..ll..h','h......h','h......h'],pal:{h:'#2b1c15',l:'#8a3a2a'},
  x:[...hair('#2b1c15',-4),[-5.2,-8,-5.2,5.2,4.8,1,'#2b1c15'],[3.6,2.4,2,5.6,4.4,3,'#f6f6f1'],[4.2,3,3,5,3.8,3.1,'#f3d756']],
  torso:'#d2443a',sleeve:'#b97a56',blanket:'#e8d5a6',stripe:'#d2443a'},
 {id:'ariel',name:'Ariel',emoji:'🧜',group:'Mundo Disney',skin:'#f6d6c2',
  face:['hhhhhhhh','hh....hh','h......h','hwb..bwh','h......h','h..ll..h','h......h','h......h'],pal:{h:'#e23b2f',b:'#2fa3d6'},
  x:[...hair('#e23b2f',-4),[-4.6,-9,-4.6,4.6,-4,-1,'#e23b2f'],[-4.3,3.9,-2,4.3,5,1,'#e23b2f']],
  torso:'#7e4fc4',sleeve:'#f6d6c2',blanket:'#2fb39a',stripe:'#7e4fc4'},
 {id:'stitch',name:'Stitch',emoji:'👽',group:'Mundo Disney',skin:'#3b88d4',
  face:['........','........','.kk..kk.','kkk..kkk','...nn...','........','.kkkkkk.','........'],pal:{n:'#204977'},
  x:[[-8,1,-1,-4,4,.5,'#366db1'],[4,1,-1,8,4,.5,'#366db1'],[-7,1.6,.5,-4.4,3.4,.7,'#d985a8'],[4.4,1.6,.5,7,3.4,.7,'#d985a8'],[-.6,4,-1,.6,5,1,'#366db1']],
  torso:'#8fc0ef',sleeve:'#3b88d4',hand:'#3b88d4',blanket:'#4d95d1',stripe:'#d8403a'},
 {id:'simba',name:'Simba',emoji:'🦁',group:'Mundo Disney',skin:'#e0a346',
  face:['........','........','.wk..kw.','........','..tttt..','.ttkktt.','..tttt..','........'],pal:{t:'#f3d49a',k:'#3b2418'},
  x:[[-4,4,-1,-2.2,5.6,.5,'s'],[2.2,4,-1,4,5.6,.5,'s'],[-.7,4,0,.7,5.3,1.6,'#b5562c']],torso:'#e0a346',sleeve:'#e0a346',hand:'#f3d49a',blanket:'#7aa64d',stripe:'#f3d49a'},
 {id:'woody',name:'Woody',emoji:'🤠',group:'Mundo Disney',skin:'#f0c7a0',
  face:['hhhhhhhh','h......h','........','.wq..qw.','...nn...','........','..mmmm..','........'],pal:{h:'#4a2d18',q:'#5a3a22'},
  x:[...hair('#4a2d18',0),[-6,3.5,-6,6,4.2,6,'#7a4d2a'],[-3.5,4.2,-3.5,3.5,6.6,3.5,'#7a4d2a'],[-3.6,4.2,-3.6,3.6,4.8,3.6,'#3a2616']],
  torso:'#f0c94a',sleeve:'#f0c94a',blanket:'#3e6bb5',stripe:'#d93b35'},
 {id:'buzz',name:'Buzz',emoji:'🚀',group:'Mundo Disney',skin:'#f2cdb0',
  face:['vvvvvvvv','vv....vv','v.b..b.v','v......v','v..nn..v','v......v','v.mmmm.v','........'],pal:{v:'#7c4fb5',b:'#5a7bd0'},
  x:[...hair('#7c4fb5',-4,3),[-4.8,-4.8,-4.8,4.8,-4,4.8,'#f2f2f2']],torso:'#f2f2f2',sleeve:'#5cc15a',hand:'#7c4fb5',blanket:'#5cc15a',stripe:'#7c4fb5'},

 // ───────── Otros videojuegos (homenajes) ─────────
 {id:'sonic',name:'Sonic',emoji:'💙',group:'Otros juegos',skin:'#2674db',
  face:['........','........','.wwwwww.','.wgwwgw.','..tttt..','..tkkt..','.tttttt.','..tttt..'],
  x:[[-3,0,-7,3,4,-4,'#2469c9'],[-2,-3,-8,2,1,-4,'#2469c9'],[-3,2.5,-6,3,5,-3,'#2469c9'],[-4,4,-1,-2,6,1,'s'],[2,4,-1,4,6,1,'s']],
  torso:'#f0d0a7',sleeve:'#2674db',hand:'w',blanket:'#d63b3b',stripe:'w'},
 {id:'pikachu',name:'Pikachu',emoji:'⚡',group:'Otros juegos',skin:'#f5cf3e',
  face:['........','........','.kk..kk.','.kk..kk.','........','rr.kk.rr','rr....rr','........'],pal:{r:'#df5550'},
  x:[[-3.5,4,-.8,-2,9,.8,'s'],[2,4,-.8,3.5,9,.8,'s'],[-3.6,7.4,-.9,-1.9,9.1,.9,'k'],[1.9,7.4,-.9,3.6,9.1,.9,'k']],torso:'#f5cf3e',sleeve:'#f5cf3e',hand:'#f5cf3e',blanket:'#f0b23a',stripe:'#b5793a'},
 {id:'kirby',name:'Kirby',emoji:'💗',group:'Otros juegos',skin:'#ec95c2',
  face:['........','........','..k..k..','..k..k..','..b..b..','.p....p.','...mm...','........'],pal:{p:'#e8647f',m:'#c7365b',b:'#3a5bd0'},
  x:[[-5,-3,-3,5,3,3,'s'],[-3,-5,-3,3,5,3,'s']],torso:'#ec95c2',sleeve:'#ec95c2',hand:'#ec95c2',blanket:'#ba3e5a',stripe:'#f0a2c9'}
];

// normaliza y valida
const byId={};
for(const a of A){
  a.face=(a.face||[]).slice(0,8).map(r=>(r+'........').slice(0,8));while(a.face.length<8)a.face.push('........');
  a.pal=Object.assign({},a.pal||{});a.hand=a.hand||a.skin;a.sleeve=a.sleeve||a.torso;a.x=a.x||[];
  a.theme=a.theme||a.blanket;byId[a.id]=a;
}
function hexToRgb(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return [(n>>16)&255,(n>>8)&255,n&255]}
function shade(hex,f){return '#'+hexToRgb(hex).map(v=>Math.max(0,Math.min(255,Math.round(v*f))).toString(16).padStart(2,'0')).join('')}
function color(a,c){if(!c)return a.skin;if(c[0]==='#')return c;if(c==='s')return a.skin;if(c==='n')return a.pal.n||shade(a.skin,.86);return a.pal[c]||DEF[c]||a.skin}
const get=id=>byId[id]||byId.clinico;

// Construye el avatar sobre la cama. u(x,y,z,w,h,d,color) en coordenadas locales del cubículo.
const P=.06,HC=[0,1.13,-.52];
function build(u,id){
  const a=get(id);
  // cuerpo: torso, brazos y manos sobre la manta (estilo Steve acostado)
  u(0,.80,-.16,.62,.24,.46,a.torso);
  u(-.42,.775,-.06,.2,.17,.56,a.sleeve);u(.42,.775,-.06,.2,.17,.56,a.sleeve);
  u(-.42,.775,.285,.19,.16,.13,color(a,a.hand));u(.42,.775,.285,.19,.16,.13,color(a,a.hand));
  head(u,a,HC,P);
}
// cabeza cúbica 8×8×8 con cara pixel-art y bloques extra; HC = centro, P = tamaño de píxel
function head(u,a,HC,P){
  u(HC[0],HC[1],HC[2],8*P,8*P,8*P,a.skin);
  for(let r=0;r<8;r++){const row=a.face[r];let c=0;while(c<8){const ch=row[c];if(ch==='.'){c++;continue}let e=c;while(e+1<8&&row[e+1]===ch)e++;const n=e-c+1;
    u(HC[0]+((c+e+1)/2-4)*P,HC[1]+(3.5-r)*P,HC[2]+4.1*P,n*P,P,.2*P,color(a,ch));c=e+1}}
  for(const b of a.x){const [x0,y0,z0,x1,y1,z1,c]=b;u(HC[0]+(x0+x1)/2*P,HC[1]+(y0+y1)/2*P,HC[2]+(z0+z1)/2*P,Math.abs(x1-x0)*P,Math.abs(y1-y0)*P,Math.abs(z1-z0)*P,color(a,c))}
}
// ───────── Equipo UCI de pie (personajes de las ilustraciones, versión bloque) ─────────
// Píxel de figura .045 → piernas 12px, cuerpo 12px, cabeza 8px (proporción tipo bloque). Props en metros locales (+z = frente).
const EYES=['.ee..ee.','.ew..ew.'];
const CAP=(c,h)=>[top(c,2),...sides(c,2,4),[-4.12,-3,-4.3,4.12,2,-3.9,h],[-4,2,4,4,2.6,6.6,c],[-4.12,2,-4.3,4.12,4.25,-3.9,c]];
const STAFF=[
 {id:'doc_barba',name:'Médico intensivista',pos:[-2.3,.6],rot:.35,skin:'#ecbf98',
  face:['hhhhhhhh','h......h','.gg..gg.','gkg..gkg','b..nn..b','bbbbbbbb','bbwwwwbb','bbbbbbbb'],pal:{h:'#3a2518',g:'#2b2b30',b:'#3a2518'},
  x:[...hair('#3a2518',1),[-4.5,2.5,-4.5,4.5,5,1,'#3a2518'],[-4.6,-1,-.5,-4,.5,.5,'s'],[4,-1,-.5,4.6,.5,.5,'s']],
  coat:'#f3f5f7',shirt:'#2c7a8a',pants:'#2a5a86',shoes:'#2b2b30',badge:1,props:[[0,1.02,.125,.26,.05,.02,'#3a3f48'],[-.12,.9,.125,.03,.2,.02,'#3a3f48'],[.12,.9,.125,.03,.2,.02,'#3a3f48'],[.12,.79,.13,.06,.06,.03,'#9aa3ad']]},
 {id:'doctora',name:'Médica',pos:[-3.2,1.6],rot:.5,skin:'#f1c6a2',
  face:['hhhhhhhh','hh....hh','........',...EYES,'p......p','..mmmm..','........'],pal:{h:'#5a3622'},
  x:[...hair('#5a3622',-1),[-1,-1,-6.5,1,4,-4,'#5a3622'],[-1.6,3,-6,1.6,5,-3.5,'#5a3622']],
  coat:'#f3f5f7',shirt:'#2a4f9a',pants:'#2a4f9a',shoes:'#f2f2f2',badge:1,props:[[.17,.72,.16,.2,.26,.03,'#2b2f38'],[.17,.72,.177,.16,.2,.005,'#5fb7e8'],[0,1.0,.125,.22,.05,.02,'#3a3f48']]},
 {id:'enf_cofia',name:'Enfermera',pos:[-1.3,1.25],rot:.15,skin:'#f1c6a2',
  face:['hhhhhhhh','hh....hh','........',...EYES,'p......p','..mmmm..','........'],pal:{h:'#5a3622'},
  x:[...hair('#5a3622',-1),[-2,-1,-6,2,3,-4,'#5a3622'],[-3.6,4,-2.5,3.6,5.8,2.5,'w'],[-3.65,4.5,-2.55,3.65,5.1,2.55,'#2f5fb8']],
  shirt:'#283f7a',pants:'#283f7a',shoes:'#f2f2f2',badge:1,props:[[0,1.05,.1,.3,.04,.02,'#f6f6f1'],[-.16,.72,.15,.22,.28,.03,'#59636e'],[-.16,.73,.168,.17,.21,.005,'#f2f2f2']]},
 {id:'enf_coleta',name:'Enfermera auxiliar',pos:[1.3,1.25],rot:-.15,skin:'#f3caa8',
  face:['hhhhhhhh','hh....hh','........',...EYES,'p......p','..mmmm..','........'],pal:{h:'#7a4a2a'},
  x:[...hair('#7a4a2a',-1),[-1.2,0,-7,1.2,4.5,-4,'#7a4a2a'],[-1.3,3.4,-5,1.3,4.4,-3.9,'#f2c230']],
  shirt:'#6b8fd6',pants:'#6b8fd6',shoes:'#f2f2f2',badge:1,props:[]},
 {id:'jefe_enf',name:'Jefe de enfermería',pos:[2.3,.6],rot:-.35,skin:'#efc29c',
  face:['hhhhhhhh','h......h','.gg..gg.','gkg..gkg','p......p','..mmmm..','........','........'],pal:{h:'#7d6a5a',g:'#2b2b30'},
  x:[...hair('#7d6a5a',-1),[-2,0,-6,2,3.5,-4,'#7d6a5a']],
  shirt:'#283f7a',pants:'#283f7a',shoes:'#4a3528',badge:1,props:[[.16,.74,.15,.22,.3,.03,'#7a4d2a'],[.16,.75,.168,.17,.22,.005,'#f2f2f2']]},
 {id:'terapeuta',name:'Terapeuta respiratorio',pos:[3.1,1.7],rot:-.5,skin:'#ecbf98',
  face:['hhhhhhhh','h......h','cccccccc','c.k..k.c','........','.wwwwww.','wwwwwwww','.wwwwww.'],pal:{h:'#2a1c14',c:'#6fb7e8'},
  x:[...hair('#2a1c14',1),[-4.5,2.5,-4.5,4.5,5,1,'#2a1c14']],
  shirt:'#1f8f86',pants:'#1f8f86',shoes:'#f2f2f2',hand:'#a8d3f0',badge:1,
  props:[[.62,.45,.05,.42,.9,.4,'#e9eef2'],[.62,.35,.255,.36,.08,.01,'#6b8fd6'],[.62,.18,.255,.36,.08,.01,'#6b8fd6'],[.62,1.12,.05,.38,.3,.08,'#1d2b3a'],[.62,1.12,.095,.31,.22,.01,'#5fe0a8'],[.38,.86,.1,.14,.05,.05,'#8fd0f0'],[.62,.02,.05,.46,.04,.44,'#3a3f48']]},
 {id:'fisio',name:'Fisioterapeuta',pos:[-3.4,-1.7],rot:.6,skin:'#f1c6a2',
  face:['hhhhhhhh','hh....hh','........',...EYES,'p......p','..mmmm..','........'],pal:{h:'#5a3622'},
  x:[...hair('#5a3622',-1),[-1,-1,-6.5,1,4,-4,'#5a3622']],
  shirt:'#f2f4f7',sleeve:'#f2f4f7',pants:'#283f7a',shoes:'#f2f2f2',badge:1,
  props:[[0,1.02,.095,.2,.05,.01,'#2f5fb8'],[0,.5,.46,.5,.04,.04,'#b9c2c9'],[-.25,.3,.46,.04,.6,.04,'#b9c2c9'],[.25,.3,.46,.04,.6,.04,'#b9c2c9'],[-.25,.3,.76,.04,.6,.04,'#b9c2c9'],[.25,.3,.76,.04,.6,.04,'#b9c2c9'],[-.25,.6,.61,.04,.04,.34,'#b9c2c9'],[.25,.6,.61,.04,.04,.34,'#b9c2c9']]},
 {id:'enf_pedia',name:'Enfermera pediátrica',pos:[-2.3,-2.5],rot:.4,skin:'#f3caa8',
  face:['hhhhhhhh','hh....hh','........','.kk.....','.kw..kk.','p......p','..mmmm..','........'],pal:{h:'#6b4026'},
  x:[...hair('#6b4026',-1),[-1,0,-6.5,1,4,-4,'#6b4026'],[1,3.6,-2,3.6,5.2,0,'#f29ac8']],
  shirt:'#8fb2e8',pants:'#e07aa6',shoes:'#f6c9da',badge:1,props:[[-.08,.92,.095,.05,.05,.01,'#f29ac8'],[.06,.76,.095,.05,.05,.01,'#f2c230'],[-.1,.66,.095,.05,.05,.01,'#f29ac8'],[.27,.6,0,.19,.06,.19,'#2b2b30']]},
 {id:'logistica',name:'Logística / bodega',pos:[3.3,3.6],rot:-.4,skin:'#e7b78f',
  face:['cccccccc','hh....hh','........',...EYES,'........','..mmmm..','........'],pal:{h:'#2a1c14',c:'#2f5fb8'},
  x:CAP('#2f5fb8','#2a1c14'),
  shirt:'#283f7a',sleeve:'#8fb2e8',pants:'#283f7a',shoes:'#5a3a22',badge:0,props:[[0,.8,.26,.38,.28,.3,'#c9a06a'],[0,.945,.26,.07,.01,.31,'#e8d6b0']]},
 {id:'administrativa',name:'Administrativa',pos:[2.3,-2.5],rot:-.4,skin:'#efc29c',
  face:['hhhhhhhh','h......h','.gg..gg.','gkg..gkg','p......p','..mmmm..','........','........'],pal:{h:'#5a3622',g:'#2b2b30'},
  x:[...hair('#5a3622',-4),[-4.8,-5,-4.6,4.8,4.8,1,'#5a3622'],[-4.9,-2,0,-4.6,-1,1,'#d9a62b'],[4.6,-2,0,4.9,-1,1,'#d9a62b']],
  shirt:'#f6f6f2',pants:'#283f7a',shoes:'#1d1b24',badge:1,props:[[.17,.74,.16,.24,.3,.03,'#3a3f48'],[.17,.74,.177,.2,.25,.005,'#9ad0f0']]},
 {id:'aseo',name:'Servicios generales',pos:[-3.0,3.6],rot:.4,skin:'#e7b78f',
  face:['cccccccc','hh....hh','........','.kk..kk.','p......p','.mmmmmm.','..mmmm..','........'],pal:{h:'#2a1c14',c:'#2f5fb8'},
  x:CAP('#2f5fb8','#2a1c14'),
  shirt:'#3a68c4',pants:'#3a68c4',shoes:'#f2f2f2',hand:'#d8e6f5',badge:1,
  props:[[.32,.66,.2,.04,1.22,.04,'#c9a06a'],[.32,.05,.26,.34,.1,.2,'#e8e4da'],[-.68,.42,0,.5,.8,.4,'#6b7680'],[-.68,.95,0,.32,.26,.32,'#f2c230'],[-.68,.62,.2,.42,.12,.04,'#8fc0e8'],[-.68,.4,.2,.42,.12,.04,'#f2f2f2']]},
 {id:'vibora_staff',like:'vibora',name:'Jefe Víbora',pos:[0,2.5],rot:0,legs:'snake',shirt:'#283f7a',sleeve:'#4fb24a',badge:1,
  props:[[.16,.74,.15,.22,.3,.03,'#7a4d2a'],[.16,.75,.168,.17,.22,.005,'#f2f2f2'],[0,1.05,.1,.3,.04,.02,'#d9a62b']]},
 {id:'robot_staff',like:'robot',name:'Robot asistente',pos:[3.3,-1.3],rot:-.6,legs:'robot',shirt:'#f1f4f8',sleeve:'#f1f4f8',pants:'#f1f4f8',shoes:'#2f5fb8',hand:'#2b3140',
  props:[[0,.86,.095,.13,.04,.01,'#4fe3f0'],[0,.86,.095,.04,.13,.01,'#4fe3f0'],[-.17,.74,.16,.22,.28,.03,'#3a3f48'],[-.17,.74,.177,.18,.22,.005,'#4fe3f0']]}
];
for(const s of STAFF){if(s.like){const b=byId[s.like];for(const k of ['skin','face','pal','x'])if(s[k]===undefined)s[k]=b[k]}
  s.face=(s.face||[]).slice(0,8).map(r=>(r+'........').slice(0,8));while(s.face.length<8)s.face.push('........');s.pal=Object.assign({},s.pal||{});s.x=s.x||[];
  s.sleeve=s.sleeve||s.coat||s.shirt;s.hand=s.hand||s.skin;s.pants=s.pants||s.shirt;s.shoes=s.shoes||'#2b2b30';s.props=s.props||[]}
function buildStaff(u,s){
  const P=.045;
  if(s.legs==='snake'){u(0,.09,.02,.66,.18,.56,s.skin);u(0,.26,0,.46,.18,.4,s.skin);u(.36,.08,.3,.26,.14,.16,s.skin);u(0,.45,.03,.28,.22,.24,'#e9e6a0')}
  else{for(const x of [-.09,.09]){u(x,.29,0,.18,.5,.18,s.pants);u(x,.04,.02,.19,.08,.22,s.shoes)}if(s.legs==='robot'){u(-.09,.3,.092,.1,.06,.01,'#4fe3f0');u(.09,.3,.092,.1,.06,.01,'#4fe3f0')}}
  u(0,.81,0,.36,.54,.18,s.shirt);
  if(s.coat){u(0,.76,0,.40,.62,.22,s.coat);u(0,.86,.112,.12,.38,.008,s.shirt)}
  if(s.badge)u(-.1,.84,s.coat?.116:.095,.06,.08,.01,'#f6f6f1');
  for(const x of [-.27,.27]){u(x,.93,0,.18,.3,.18,s.sleeve);u(x,.66,0,.16,.24,.16,color(s,s.hand))}
  head(u,s,[0,1.08+4*P,0],P);
  for(const p of s.props)u(p[0],p[1],p[2],p[3],p[4],p[5],p[6]);
}
// miniatura pixel-art de la cara para la galería
const thumbs={};
function faceDataURL(id){if(thumbs[id])return thumbs[id];const a=get(id);try{const cv=document.createElement('canvas');cv.width=8;cv.height=8;const g=cv.getContext('2d');g.fillStyle=a.skin;g.fillRect(0,0,8,8);
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const ch=a.face[r][c];if(ch==='.')continue;g.fillStyle=color(a,ch);g.fillRect(c,r,1,1)}
  return thumbs[id]=cv.toDataURL()}catch(e){return ''}}

window.UCI_AVATARS={list:A,get,build,staff:STAFF,buildStaff,color:(id,c)=>color(get(id),c),faceDataURL,groups:[...new Set(A.map(a=>a.group))],
  blanket:id=>get(id).blanket,stripe:id=>get(id).stripe||shade(get(id).blanket,1.25)};
})();

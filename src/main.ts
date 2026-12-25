import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { getLandingHeight, moveWithCollisions, type WorldCollider } from "./physics";
import "./style.css";

const saved = JSON.parse(localStorage.getItem("luna-save") || "{}");
const defaultAppearance = {
  gender:"woman", pack:"quaternius", age:28, height:172, build:52,
  shoulders:50, hips:50, skin:"#c98f72", hair:"#241815", eyes:"#5a86a3",
  outfit:"#b7c6b7", name:"Городской образ",
};
const state = {
  name: saved.name || "Алекс",
  money: saved.money ?? 2840,
  day: saved.day ?? 8,
  appearance: { ...defaultAppearance, ...(saved.appearance || {}) },
  relations: saved.relations || { love:42, interest:68, trust:57, jealousy:18, anger:8 },
  bills: saved.bills || [{name:"Аренда",amount:950,paid:false},{name:"Электричество и вода",amount:260,paid:false},{name:"Интернет",amount:120,paid:true}],
};
state.appearance.gender=state.appearance.gender==="man"?"man":"woman";
state.appearance.pack=state.appearance.pack==="mint"?"mint":"quaternius";
state.appearance.age=THREE.MathUtils.clamp(Number(state.appearance.age)||28,18,80);
if(Number(state.appearance.height)<100)state.appearance.height=Math.round(Number(state.appearance.height)*100)||172;
if(Number(state.appearance.build)<=1)state.appearance.build=Math.round(Number(state.appearance.build)*100)||52;
state.appearance.shoulders=Number(state.appearance.shoulders)||50;
state.appearance.hips=Number(state.appearance.hips)||50;
let gameEntered=false;
const escapeHtml=(value:string)=>value.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]!));
const landmarks=[
  {id:"cafe",name:"Кафе «ЛУНА»",x:-1,z:-17,icon:"☕"},
  {id:"bank",name:"Банк",x:-45,z:-27,icon:"₽"},
  {id:"market",name:"Супермаркет",x:45,z:-27,icon:"▣"},
  {id:"pharmacy",name:"Аптека",x:-45,z:28,icon:"+"},
  {id:"cinema",name:"Кинотеатр",x:45,z:28,icon:"▸"},
  {id:"park",name:"Городской парк",x:0,z:60,icon:"✿"},
  {id:"station",name:"Станция",x:0,z:-72,icon:"↔"},
  {id:"library",name:"Библиотека",x:72,z:0,icon:"▤"},
];
let selectedLandmark=landmarks[0];
let waypointMarker:THREE.Mesh|undefined;

document.getElementById("app")!.innerHTML = `
<div class="welcome" id="welcome"><div class="welcome-card glass"><div class="brandmark" style="margin:auto">L</div><h1>Создай своего жителя</h1><p>Выбери образ перед входом в большой город.</p><div class="onboard-grid"><div class="onboard-field full"><label>Имя персонажа</label><input class="input" id="nameInput" value="${escapeHtml(String(state.name))}" maxlength="18"></div><div class="onboard-field full"><label>Пол</label><div class="gender-options"><button class="gender-option ${state.appearance.gender==="woman"?"selected":""}" data-onboard-gender="woman">♀ <span>Женский</span></button><button class="gender-option ${state.appearance.gender==="man"?"selected":""}" data-onboard-gender="man">♂ <span>Мужской</span></button></div></div><div class="onboard-field full"><label>Каталог моделей</label><select class="select" id="packSelect"><option value="quaternius" ${state.appearance.pack==="quaternius"?"selected":""}>Quaternius · Universal Base Characters</option><option value="mint" ${state.appearance.pack==="mint"?"selected":""}>Mint CC0 · Animated Characters</option></select></div><div class="onboard-field"><label>Возраст <b id="ageValue">${state.appearance.age}</b></label><input id="ageRange" type="range" min="18" max="80" value="${state.appearance.age}"><small>В игре доступны взрослые персонажи от 18 лет</small></div><div class="onboard-field"><label>Рост <b id="onHeightValue">${state.appearance.height} см</b></label><input id="onHeightRange" type="range" min="155" max="195" value="${state.appearance.height}"></div><div class="onboard-field full"><label>Телосложение <b id="onBuildValue">${state.appearance.build}%</b></label><input id="onBuildRange" type="range" min="0" max="100" value="${state.appearance.build}"></div><div class="onboard-field full"><label>Цвет одежды</label><div class="swatches" data-group="outfit">${["#b7c6b7","#9aa4ba","#c99383","#1f2a27","#e5d7be","#6f85a3"].map(c=>`<button class="swatch ${state.appearance.outfit===c?'active':''}" style="background:${c}" data-value="${c}" aria-label="Цвет одежды ${c}"></button>`).join("")}</div></div></div><button class="enter" id="enterBtn">Войти в город</button><div class="onboard-note">Модели и анимации загружаются в браузере · WASD передвижение · Q/R камера</div></div></div>
<header class="topbar glass"><div class="brand"><div class="brandmark">L</div><div><div class="brand-name">LUNA</div><div class="brand-sub">Life in the city</div></div></div><div class="top-actions"><button class="pill-btn" data-time="day">День</button><button class="pill-btn" data-time="sunset">Закат</button><button class="pill-btn" data-time="night">Ночь</button><button class="icon-btn" id="soundBtn">♪</button></div></header>
<aside class="stats glass"><div class="money-row"><div><div class="money">₽ <span id="money">${state.money}</span></div><div class="day">День <span id="day">${state.day}</span> · <span id="playerAge">${state.appearance.age} лет</span></div></div><div>🌿 <span id="mood">Спокоен</span></div></div><div class="meters">${["Любовь","Интерес","Доверие","Настрой"].map((n,i)=>`<div class="meter">${n}<div class="bar"><i style="width:${[state.relations.love,state.relations.interest,state.relations.trust,72][i]}%"></i></div></div>`).join("")}</div></aside>
<aside class="task-card glass"><h3>◇ Активное задание</h3><p id="taskText">Помочь баристе в кафе «ЛУНА»</p><div class="task-progress"><i id="taskProgress"></i></div></aside>
<nav class="bottom-actions"><button id="appearanceBtn">◉<span>Внешность</span></button><button id="phoneBtn">▣<span>Смартфон</span></button><button id="chatBtn">◌<span>Чат</span></button><button id="relationsBtn">♡<span>Связи</span></button><button id="mapBtn">⌖<span>Город</span></button></nav>
<aside class="landmark-panel glass" id="landmarkPanel"><h3>Городские места</h3>${landmarks.map(p=>`<button data-landmark="${p.id}"><span>${p.icon} ${p.name}</span><span>→</span></button>`).join("")}</aside>
<aside class="panel glass" id="appearancePanel"><div class="panel-head"><h2>Внешность</h2><button class="close">×</button></div><div class="section"><div class="section-title">Пол и пак моделей</div><div class="gender-options"><button class="gender-option ${state.appearance.gender==="woman"?"selected":""}" data-gender="woman">♀ <span>Женский</span></button><button class="gender-option ${state.appearance.gender==="man"?"selected":""}" data-gender="man">♂ <span>Мужской</span></button></div><select class="select" id="appearancePack"><option value="quaternius" ${state.appearance.pack==="quaternius"?"selected":""}>Quaternius · базовые</option><option value="mint" ${state.appearance.pack==="mint"?"selected":""}>Mint · анимированные</option></select></div><div class="section"><div class="section-title">Основное</div><input class="input" id="appearanceName" value="${escapeHtml(String(state.appearance.name))}" maxlength="24"><div class="range-row"><span>Возраст</span><input id="appearanceAge" type="range" min="18" max="80" value="${state.appearance.age}"><b id="appearanceAgeValue">${state.appearance.age}</b></div><div class="range-row"><span>Рост</span><input id="heightRange" type="range" min="155" max="195" value="${state.appearance.height}"><b id="heightValue">${state.appearance.height} см</b></div><div class="range-row"><span>Телосложение</span><input id="buildRange" type="range" min="0" max="100" value="${state.appearance.build}"><b id="buildValue">${state.appearance.build}%</b></div><div class="range-row"><span>Плечи</span><input id="shoulderRange" type="range" min="0" max="100" value="${state.appearance.shoulders}"><b id="shoulderValue">${state.appearance.shoulders}%</b></div><div class="range-row"><span>Бёдра</span><input id="hipsRange" type="range" min="0" max="100" value="${state.appearance.hips}"><b id="hipsValue">${state.appearance.hips}%</b></div></div><div class="section"><div class="section-title">Тон кожи</div><div class="swatches" data-group="skin">${["#efcbb5","#dba78b","#c98f72","#9d654d","#644238"].map(c=>`<button class="swatch ${state.appearance.skin===c?'active':''}" style="background:${c}" data-value="${c}"></button>`).join("")}</div></div><div class="section"><div class="section-title">Волосы</div><div class="swatches" data-group="hair">${["#241815","#5c3a28","#9b6b45","#d7b38a","#d8d4cf"].map(c=>`<button class="swatch ${state.appearance.hair===c?'active':''}" style="background:${c}" data-value="${c}"></button>`).join("")}</div></div><div class="section"><div class="section-title">Глаза</div><div class="swatches" data-group="eyes">${["#26383d","#5a86a3","#7ba36b","#9a7148","#3b2a24"].map(c=>`<button class="swatch ${state.appearance.eyes===c?'active':''}" style="background:${c}" data-value="${c}"></button>`).join("")}</div></div><div class="section"><div class="section-title">Одежда</div><div class="swatches" data-group="outfit">${["#b7c6b7","#9aa4ba","#c99383","#1f2a27","#e5d7be","#6f85a3"].map(c=>`<button class="swatch ${state.appearance.outfit===c?'active':''}" style="background:${c}" data-value="${c}"></button>`).join("")}</div></div></aside>
<aside class="panel glass" id="phonePanel"><div class="panel-head"><h2>Смартфон</h2><button class="close">×</button></div><div class="phone-grid"><button class="phone-app active" data-app="bills">◷<b>Счета</b></button><button class="phone-app" data-app="work">◎<b>Работа</b></button><button class="phone-app" data-app="diary">✎<b>Дневник</b></button></div><div class="section" id="phoneContent"></div></aside>
<aside class="panel glass" id="chatPanel"><div class="panel-head"><h2>Живой чат</h2><button class="close">×</button></div><div class="chat-list" id="chatList"><div class="message"><b>София · площадь</b><p>Вечером собираются у фонтана?</p></div><div class="message"><b>Марк · кафе «ЛУНА»</b><p>Возьму смену бариста после 18:00.</p></div></div><div class="chat-input-row"><input class="input" id="chatInput" placeholder="Сообщение дворика…"><button id="chatSend">➤</button></div></aside>
<aside class="panel glass" id="relationsPanel"><div class="panel-head"><h2>Связи и эмоции</h2><button class="close">×</button></div><div class="relations">${[["Любовь","love"],["Интерес","interest"],["Доверие","trust"],["Ревность","jealousy"],["Злость","anger"]].map(([name,key])=>`<div class="relation"><span>${name}</span><div class="relation-track"><i style="width:${(state.relations as any)[key]}%"></i></div><b>${(state.relations as any)[key]}</b></div>`).join("")}</div><div class="section"><div class="section-title">Разговор с Софией</div><div class="dialogue-actions"><button data-dialogue="compliment">Сделать комплимент</button><button data-dialogue="flirt">Флиртовать</button><button data-dialogue="coffee">Пригласить на кофе</button><button data-dialogue="talk">Разговор по душам</button><button data-dialogue="joke">Рассмешить</button><button data-dialogue="apologize">Извиниться</button></div></div></aside>
<div class="toast" id="toast"></div>`;
const cityLabels=new Map<string,HTMLDivElement>();
for(const point of landmarks){
  const label=document.createElement("div");label.className="city-label";label.textContent=`${point.icon} ${point.name}`;document.body.append(label);cityLabels.set(point.id,label);
}

const renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:"high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
document.body.prepend(renderer.domElement);

const scene=new THREE.Scene();
scene.background=new THREE.Color("#93aaa1");
scene.fog=new THREE.FogExp2("#93aaa1",.0035);
const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,420);
camera.position.set(8,8,13);

const hemi=new THREE.HemisphereLight("#d9edff","#5d4d32",2.4);scene.add(hemi);
const sun=new THREE.DirectionalLight("#fff1cf",3.4);sun.position.set(-18,25,10);sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);sun.shadow.camera.left=-62;sun.shadow.camera.right=62;sun.shadow.camera.top=62;sun.shadow.camera.bottom=-62;sun.shadow.camera.near=.5;sun.shadow.camera.far=100;sun.shadow.bias=-.00015;sun.shadow.normalBias=.025;sun.shadow.radius=5;scene.add(sun);

const loader=new GLTFLoader();
const mat=(color:string,rough=.75,metal=.05)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const box=(w:number,h:number,d:number,m:THREE.Material,x=0,y=h/2,z=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o};
const cylinder=(rt:number,rb:number,h:number,m:THREE.Material,x=0,y=h/2,z=0,segments=32)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o};

const worldColliders:WorldCollider[]=[];
function addRectCollider(x:number,z:number,width:number,depth:number,height:number){
  worldColliders.push({type:"rect",minX:x-width/2,maxX:x+width/2,minZ:z-depth/2,maxZ:z+depth/2,height});
}
function addCircleCollider(x:number,z:number,radius:number,height:number){
  worldColliders.push({type:"circle",x,z,radius,height});
}
function makeSurfaceMap(kind:"paving"|"asphalt"|"stucco"|"brick",repeatX:number,repeatY:number){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext("2d")!;
  let seed=0x1a2b3c4d;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const colors=kind==="paving"?["#a79e87","#b9af98","#8f8978","#c1b59d"]:kind==="brick"?["#85584a","#a06a56","#724c42","#b47c61"]:kind==="asphalt"?["#414846","#4c514e","#373d3b"]:["#cbb99d","#d6c8b3","#c0b19a","#b9ad99"];
  ctx.fillStyle=colors[0];ctx.fillRect(0,0,512,512);
  if(kind==="paving"||kind==="brick"){
    const rows=kind==="brick"?16:12,cols=kind==="brick"?8:7;
    const cellH=512/rows,cellW=512/cols;
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const inset=kind==="paving"?3:1,offset=row%2?cellW/2:0;
      ctx.fillStyle=colors[Math.floor(random()*colors.length)];
      ctx.fillRect(col*cellW+offset+inset,row*cellH+inset,cellW-inset*2,cellH-inset*2);
      ctx.fillStyle="rgba(255,255,255,.08)";ctx.fillRect(col*cellW+offset+inset,row*cellH+inset,cellW-inset*2,2);
    }
  }
  for(let i=0;i<6500;i++){
    const alpha=kind==="asphalt"?.08:.035;
    ctx.fillStyle=random()>.5?`rgba(255,255,255,${alpha})`:`rgba(20,18,13,${alpha})`;
    const size=kind==="asphalt"?1+random()*2:1+random()*4;
    ctx.fillRect(random()*512,random()*512,size,size);
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(repeatX,repeatY);
  texture.anisotropy=renderer.capabilities.getMaxAnisotropy();
  return texture;
}
const pavingMap=makeSurfaceMap("paving",18,18);
const asphaltMap=makeSurfaceMap("asphalt",14,2);
const stuccoMap=makeSurfaceMap("stucco",2,2);
const brickMap=makeSurfaceMap("brick",2,2);
const groundMaterial=new THREE.MeshStandardMaterial({color:"#d1c7ad",map:pavingMap,bumpMap:pavingMap,bumpScale:.035,roughness:.92});
const asphalt= new THREE.MeshStandardMaterial({color:"#fff",map:asphaltMap,roughness:.98});
const sidewalk= new THREE.MeshStandardMaterial({color:"#c7c0ae",map:stuccoMap,roughness:.9});
const linePaint=mat("#e3d4aa",.8);
box(220,.18,220,groundMaterial,0,-.09,0);
for(const coordinate of [-82,-42,42,82]){
  box(220,.08,9,asphalt,0,-.04,coordinate);
  box(9,.08,220,asphalt,coordinate,-.04,0);
  for(const offset of [-5.5,5.5]){
    box(220,.12,1.1,sidewalk,0,-.06,coordinate+offset);
    box(1.1,.12,220,sidewalk,coordinate+offset,-.06,0);
  }
}
for(let offset=-105;offset<=105;offset+=8){
  if(Math.abs(offset)>38){
    box(2.5,.025,.18,linePaint,offset,.0125,-82);
    box(2.5,.025,.18,linePaint,offset,.0125,82);
    box(.18,.025,2.5,linePaint,-82,.0125,offset);
    box(.18,.025,2.5,linePaint,82,.0125,offset);
  }
}

function building(x:number,z:number,w:number,d:number,h:number,color:string,accent:string){
  box(w,h,d,new THREE.MeshStandardMaterial({color,map:stuccoMap,bumpMap:stuccoMap,bumpScale:.018,roughness:.86}),x,h/2,z);
  addRectCollider(x,z,w,d,h);
  box(w+.5,.28,d+.5,mat(accent),x,h+.1,z);
  for(let floor=2;floor<h;floor+=3) for(let side=-1;side<=1;side+=2){
    const wx=x+side*(w/2+.02), wz=z+side*(d/2+.02);
    box(.35,1.05,.9,mat("#6f8b8a",.25),x+(side*(w/3)),floor,z+(d/2+.15));
  }
  for(let fy=3;fy<h;fy+=3){
    for(let fx=x-w/2+2.2;fx<x+w/2-1;fx+=3.3){
      const lit=fy%6===0;
      box(1.1,1.65,.12,new THREE.MeshStandardMaterial({color:lit?"#e9bd79":"#74949a",emissive:lit?"#986432":"#12252a",emissiveIntensity:lit?.28:.04,roughness:.24,metalness:.12}),fx,fy,z+d/2+.08);
      box(1.42,.13,.28,mat(accent,.55),fx,fy-.88,z+d/2+.12);
    }
  }
}
for(const [x,z,w,d,h,color,accent] of [
  [-82,-62,20,15,15,"#d8bea1","#a66f52"],[-58,-62,17,14,13,"#b8b39d","#84795f"],
  [58,-62,18,15,16,"#cfc4ad","#8d6d58"],[82,-62,20,15,14,"#b5c2b0","#69786b"],
  [-82,62,18,15,17,"#b8b39d","#84795f"],[-58,62,20,15,14,"#d8bea1","#a66f52"],
  [58,62,18,15,15,"#b5c2b0","#69786b"],[82,62,20,15,18,"#cfc4ad","#8d6d58"],
  [-82,-5,17,14,14,"#cfc4ad","#8d6d58"],[82,5,18,15,16,"#d8bea1","#a66f52"],
] as [number,number,number,number,number,string,string][]){
  building(x,z,w,d,h,color,accent);
}

function makeSign(text:string,x:number,y:number,z:number){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext("2d")!;ctx.fillStyle="#20332d";ctx.fillRect(0,0,512,128);
  ctx.fillStyle="#f2d18b";ctx.font="700 62px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,256,64);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(8,2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas)}));
  sign.position.set(x,y,z);scene.add(sign);
}
const cityKitBuildings=[
  {file:"Building_Large_2.gltf",x:-45,z:-26,rotation:0,label:"БАНК"},
  {file:"Building_Medium_2_001.gltf",x:45,z:-26,rotation:0,label:"СУПЕРМАРКЕТ"},
  {file:"Building_Small_1.gltf",x:-45,z:42,rotation:Math.PI,label:"АПТЕКА"},
  {file:"Building_Large_2.gltf",x:45,z:42,rotation:Math.PI,label:"КИНОТЕАТР"},
  {file:"Building_Medium_2_001.gltf",x:82,z:1,rotation:-Math.PI/2,label:"БИБЛИОТЕКА"},
];
const buildingColors:Record<string,string>={
  MI_RedBrick:"#9f6651",MI_RedBrick_Pale:"#c9a890",MI_Trim:"#ddc9a8",
  MI_Trim_Green:"#6f8b72",MI_Trim_Dark:"#55483b",MI_Trim_MetalConcrete:"#697779",
  MI_InteriorWall:"#a17c66",MI_InteriorFloor:"#b4aa95",MI_Concrete:"#777b75",
  MI_Asphalt:"#343b3a",MI_Glass:"#85bbc0",MI_FakeInterior_1:"#f1bd6f",
  MI_FakeInterior_2:"#f0c982",MI_FakeInterior_3:"#ffe3a6",MI_FakeInterior_4:"#9da8a0",
};
const buildingMaps:Record<string,THREE.Texture>={
  MI_RedBrick:brickMap,MI_RedBrick_Pale:stuccoMap,MI_Trim:stuccoMap,
  MI_Trim_Green:stuccoMap,MI_InteriorWall:stuccoMap,MI_Concrete:stuccoMap,
};
for(const spec of cityKitBuildings){
  loader.load(`./models/city/${spec.file}`,gltf=>{
    const model=gltf.scene.clone(true);model.position.set(spec.x,0,spec.z);model.rotation.y=spec.rotation;
    const modelBounds=new THREE.Box3().setFromObject(model);
    const modelCenter=modelBounds.getCenter(new THREE.Vector3());
    addRectCollider(modelCenter.x,modelCenter.z,modelBounds.max.x-modelBounds.min.x,modelBounds.max.z-modelBounds.min.z,modelBounds.max.y);
    model.traverse((object:any)=>{
      if(!object.isMesh)return;
      object.castShadow=true;object.receiveShadow=true;
      const apply=(source:THREE.Material)=>{const material=source.clone() as THREE.MeshStandardMaterial;material.color.set(buildingColors[source.name]||"#b99c7f");if(buildingMaps[source.name])material.map=buildingMaps[source.name];if(source.name==="MI_Glass"){material.transparent=true;material.opacity=.72;material.roughness=.16;material.metalness=.08}if(source.name.startsWith("MI_FakeInterior")){material.emissive.set("#f2ae57");material.emissiveIntensity=.5}return material};
      object.material=Array.isArray(object.material)?object.material.map(apply):apply(object.material);
    });
    scene.add(model);
    const frontZ=spec.rotation===0?spec.z+.5:spec.z-.5;
    makeSign(spec.label,spec.x+1.5,5,frontZ);
  },undefined,error=>{console.error(`Не удалось загрузить модель города ${spec.file}`,error)});
}
waypointMarker=new THREE.Mesh(new THREE.TorusGeometry(1.6,.09,10,32),new THREE.MeshStandardMaterial({color:"#ffcc69",emissive:"#d6872b",emissiveIntensity:.8}));
waypointMarker.rotation.x=Math.PI/2;waypointMarker.position.y=.3;waypointMarker.visible=false;scene.add(waypointMarker);

// Cafe LUNA
box(16,5,10,mat("#eee2c7"),-1,2.5,-17);
addRectCollider(-1,-17,16,10,5);
box(16.4,.32,10.4,mat("#6f4d3f"),-1,5.16,-17);
for(let i=-6;i<=5;i+=3.5) box(.09,3,.12,mat("#6e4d3e"),i,2.7,-11.55);
for(let i=-7;i<8;i+=1.1){const flag=box(.9,.7,.08,mat(i%2.2<1.1?"#d66854":"#f4ead4"),i,4.65,-11.15);flag.rotation.z=.08}
box(6,.9,.15,mat("#59402f"),-1,4.15,-11.95);
const signCanvas=document.createElement("canvas");signCanvas.width=512;signCanvas.height=128;const ctx=signCanvas.getContext("2d")!;ctx.fillStyle="#694638";ctx.fillRect(0,0,512,128);ctx.font="bold 82px Georgia";ctx.textAlign="center";ctx.fillStyle="#f5dfb2";ctx.fillText("LUNA",256,95);const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.2,1.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(signCanvas)}));sign.position.set(-1,4.15,-11.86);scene.add(sign);
box(17,.12,7,mat("#a89d82"),-1,-.06,-8);
for(const x of [-5,-1,3]) for(const z of [-6,-9]){cylinder(.08,.08,.85,mat("#a58b67"),x,.43,z,16);cylinder(.9,.9,.06,mat("#ece0c4"),x,.9,z,24)}

// Fountain
cylinder(5,5.5,.8,mat("#9b9b8c"),0,.4,2,48);cylinder(4.25,4.25,.25,mat("#d4cfb7"),0,.88,2,48);cylinder(3.65,3.65,.08,new THREE.MeshPhysicalMaterial({color:"#75aeb2",roughness:.12,transparent:true,opacity:.78}),0,1.02,2,48);
addCircleCollider(0,2,5.2,4.1);
cylinder(.55,.9,2.8,mat("#aaa99a"),0,2.35,2,36);cylinder(1.5,1.8,.45,mat("#aaa99a"),0,3.48,2,36);
const waterParticles:THREE.Mesh[]=[];for(let i=0;i<18;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.05,8,8),new THREE.MeshBasicMaterial({color:"#bce3df"}));p.position.set((Math.random()-.5)*2.3,3.5+(Math.random()*1),2+(Math.random()*2.3));p.userData={a:Math.random()*Math.PI*2,s:.3+Math.random()*.3};scene.add(p);waterParticles.push(p)}

function tree(x:number,z:number,s=1){
  cylinder(.25,.38,3.4*s,mat("#6d4a32"),x,1.7*s,z,12);
  const crown=new THREE.Mesh(new THREE.SphereGeometry(1.8*s,24,16),mat("#567a4e",.9));crown.position.set(x,4*s,z);crown.castShadow=true;scene.add(crown);
  for(let i=0;i<5;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.95*s,16,12),mat(i%2?"#6d9658":"#7d9d62",.9));leaf.position.set(x+(Math.random()-.5)*2.2*s,4.3*s+(Math.random()-.5)*1.1*s,z+(Math.random()-.5)*2.2*s);leaf.castShadow=true;scene.add(leaf)}
  addCircleCollider(x,z,.78*s,3.6*s);
}
[-29,-20,12,29].forEach((x,i)=>tree(x,i%2?-3:21,i%2?1.15:.95));[-25,27].forEach(x=>tree(x,-24,1.2));

function lamp(x:number,z:number){
  cylinder(.09,.14,3.6,mat("#26312d",.35,.25),x,1.8,z,16);const globe=new THREE.Mesh(new THREE.SphereGeometry(.38,16,16),new THREE.MeshStandardMaterial({color:"#ffe6a3",emissive:"#ffb84a",emissiveIntensity:.8}));globe.position.set(x,3.85,z);globe.castShadow=true;scene.add(globe);
  addCircleCollider(x,z,.3,3.6);
  const light=new THREE.PointLight("#ffc46b",0,12,2);light.position.set(x,3.8,z);light.userData.lamp=true;scene.add(light);
}
[-12,-6,6,12].forEach(x=>lamp(x,-5));
lamp(-14,13);lamp(14,13);

// benches and flowerbeds
for(const z of [-8,12]){box(4,.18,.8,mat("#744e35"),-18,1,z);addRectCollider(-18,z,4,.8,1.1);box(.18,.9,.18,mat("#3a403a"),-19.5,.45,z);box(.18,.9,.18,mat("#3a403a"),-16.5,.45,z)}
for(const x of [-10,10]){box(5,.25,1.8,mat("#4f7553"),x,.12,-12);addRectCollider(x,-12,5,1.8,.4);for(let i=0;i<7;i++){const flower=new THREE.Mesh(new THREE.SphereGeometry(.12,8,8),mat(i%2?"#edb46d":"#df7181"));flower.position.set(x-2+i*.65,.38,-12);scene.add(flower)}}

const player = new THREE.Group();scene.add(player);
const remote=new Map<string,THREE.Group>();
let characterModel:THREE.Group|undefined;
let mixer:THREE.AnimationMixer|undefined, actions:Record<string,THREE.AnimationAction>={}, currentAction:THREE.AnimationAction|undefined,currentActionName="Idle";
let quaterniusClips:THREE.AnimationClip[]=[];
let characterLoadId=0,crouching=false;
const characterRoots:Record<string,string>={quaternius:"./models/quaternius/",mint:"./models/mint/"};
function characterColor(appearance:any){return new THREE.Color(appearance.outfit).lerp(new THREE.Color(appearance.skin),.18)}
const quaterniusAnimationPromise=loader.loadAsync("./models/quaternius/Animations.glb").then(gltf=>{
  quaterniusClips=gltf.animations;return quaterniusClips;
}).catch(error=>{
  console.error("Не удалось загрузить анимации Quaternius",error);toast("Не удалось загрузить анимации персонажа");return [];
});
player.position.set(0,0,10);

function updateCharacterAppearance(root=characterModel){
  if(!root)return;
  const height=state.appearance.height/100;
  const build=.88+state.appearance.build/250;
  const normalizedScale=height/(root.userData.baseHeight||1.72);
  root.scale.set(normalizedScale*build,normalizedScale,normalizedScale*(.9+state.appearance.hips/500));
  root.position.y=-(root.userData.floorOffset||0)*normalizedScale;
  root.traverse((object:any)=>{
    if(object.isBone){
      const baseScaleX=object.userData.baseScaleX??object.scale.x;
      object.userData.baseScaleX=baseScaleX;
      let adjustment=0;
      if(["spine_02","spine_03","pelvis"].includes(object.name))adjustment=(state.appearance.build-50)/500;
      if(object.name.startsWith("clavicle_"))adjustment=(state.appearance.shoulders-50)/260;
      if(object.name.startsWith("thigh_"))adjustment=(state.appearance.hips-50)/350;
      object.scale.x=baseScaleX*(1+adjustment);
    }
    if(!object.isMesh)return;
    object.castShadow=true;object.receiveShadow=true;
    const materials=Array.isArray(object.material)?object.material:[object.material];
    for(const material of materials){
      if(!material?.color)continue;
      if(material.name.toLowerCase().includes("hair")){
        const hairColor=new THREE.Color(state.appearance.hair);
        if(state.appearance.age>60)hairColor.lerp(new THREE.Color("#b9b8b3"),(state.appearance.age-60)/40);
        material.color.copy(hairColor);
      }
      else if(material.name.toLowerCase().includes("eye"))material.color.set(state.appearance.eyes);
      else material.color.copy(characterColor(state.appearance));
    }
  });
}

function loadPlayerModel(){
  const loadId=++characterLoadId;
  const isMint=state.appearance.pack==="mint";
  const file=isMint?(state.appearance.gender==="woman"?"GamerGirl.glb":"Soldier.glb"):(state.appearance.gender==="woman"?"Female.glb":"Male.glb");
  void loader.loadAsync(`${characterRoots[state.appearance.pack]}${file}`).then(async gltf=>{
    if(!isMint&&!quaterniusClips.length)await quaterniusAnimationPromise;
    if(loadId!==characterLoadId)return;
    if(characterModel){mixer?.stopAllAction();player.remove(characterModel);}
    const model=gltf.scene as THREE.Group;
    const bounds=new THREE.Box3().setFromObject(model), rawHeight=bounds.getSize(new THREE.Vector3()).y;
    model.userData.baseHeight=rawHeight||1.72;
    model.userData.floorOffset=bounds.min.y;
    player.add(model);characterModel=model;
    const clips=isMint?gltf.animations:quaterniusClips;
    mixer=new THREE.AnimationMixer(model);actions={};
    for(const clip of clips)actions[clip.name]=mixer.clipAction(clip);
    currentAction=undefined;
    updateCharacterAppearance(model);playAction("Idle");
  }).catch(error=>{console.error(`Не удалось загрузить модель ${file}`,error);toast("Не удалось загрузить выбранную модель")});
}

function playAction(name:string){
  if(!mixer)return;
  const next=actions[animationAlias(state.appearance.pack,name)];
  if(!next||currentAction===next)return;
  next.reset().fadeIn(.22).play();currentAction?.fadeOut(.22);currentAction=next;currentActionName=name;
}
function animationAlias(pack:string,name:string){
  const aliases:Record<string,string>=pack==="mint"
    ?{Idle:"idle-a",Walking:"walk",Running:"jog",Jump:"jump-2",Crouch:"idle-a"}
    :{Idle:"Idle_Loop",Walking:"Walk_Loop",Running:"Jog_Fwd_Loop",Jump:"Jump_Loop",Crouch:"Crouch_Idle_Loop"};
  return aliases[name]||name;
}

const keys=new Set<string>();
addEventListener("keydown",(e)=>{
  if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement)return;
  keys.add(e.code);
  if(["KeyC","ControlLeft","ControlRight"].includes(e.code))crouching=true;
  if(e.code==="Space"){e.preventDefault();if(!e.repeat&&!jumping){vy=5.8;jumping=true;playAction("Jump")}}
  if(e.code==="KeyE")interactWithLandmark();
});
addEventListener("keyup",(e)=>{keys.delete(e.code);if(["KeyC","ControlLeft","ControlRight"].includes(e.code))crouching=false});

let cameraYaw=0,cameraPitch=.38,cameraDistance=10,drag=false,lastX=0,lastY=0;
renderer.domElement.addEventListener("mousedown",(e)=>{if(e.button===0||e.button===1||e.button===2){drag=true;lastX=e.clientX;lastY=e.clientY}});
renderer.domElement.addEventListener("contextmenu",e=>e.preventDefault());
addEventListener("mouseup",()=>drag=false);
addEventListener("mousemove",(e)=>{if(drag){cameraYaw-=(e.clientX-lastX)*.0028;cameraPitch=THREE.MathUtils.clamp(cameraPitch+(e.clientY-lastY)*.0024,.12,1.05);lastX=e.clientX;lastY=e.clientY}});
addEventListener("wheel",(e)=>cameraDistance=THREE.MathUtils.clamp(cameraDistance+e.deltaY*.0045,4.5,24),{passive:true});

let vy=0,jumping=false;
const horizontalVelocity=new THREE.Vector3();
const playerRadius=.42;
let stateTick=0;
const timer=new THREE.Timer();
timer.connect(document);
function animate(timestamp:number){
  requestAnimationFrame(animate);
  timer.update(timestamp);
  const dt=Math.min(timer.getDelta(),.05);
  const elapsed=timer.getElapsed();
  let forward=(keys.has("KeyW")?1:0)-(keys.has("KeyS")?1:0);
  let right=(keys.has("KeyD")?1:0)-(keys.has("KeyA")?1:0);
  if(keys.has("KeyQ"))cameraYaw+=dt*.6;if(keys.has("KeyR"))cameraYaw-=dt*.6;
  const len=Math.hypot(forward,right);if(len){forward/=len;right/=len}
  const sprinting=keys.has("ShiftLeft")||keys.has("ShiftRight");
  const speed=crouching?1.55:sprinting?6.1:3.25;
  const camForward=new THREE.Vector3(-Math.sin(cameraYaw),0,-Math.cos(cameraYaw)).normalize();
  const camRight=new THREE.Vector3(Math.cos(cameraYaw),0,-Math.sin(cameraYaw)).normalize();
  const hasInput=len>0;
  const move=camForward.multiplyScalar(forward).add(camRight.multiplyScalar(right));
  const targetVelocity=move.multiplyScalar(speed);
  horizontalVelocity.lerp(targetVelocity,1-Math.exp(-(hasInput?9:13)*dt));
  if(horizontalVelocity.lengthSq()<.0025)horizontalVelocity.set(0,0,0);
  if(horizontalVelocity.lengthSq()>0){
    const deltaX=horizontalVelocity.x*dt,deltaZ=horizontalVelocity.z*dt;
    const destination=moveWithCollisions(player.position,{x:deltaX,z:deltaZ},worldColliders,playerRadius*(crouching?.88:1),player.position.y);
    if(Math.abs(destination.x-(player.position.x+deltaX))>.0001)horizontalVelocity.x=0;
    if(Math.abs(destination.z-(player.position.z+deltaZ))>.0001)horizontalVelocity.z=0;
    player.position.x=THREE.MathUtils.clamp(destination.x,-102,102);
    player.position.z=THREE.MathUtils.clamp(destination.z,-102,102);
    const desiredRotation=Math.atan2(horizontalVelocity.x,horizontalVelocity.z);
    const turn=Math.atan2(Math.sin(desiredRotation-player.rotation.y),Math.cos(desiredRotation-player.rotation.y));
    player.rotation.y+=turn*(1-Math.exp(-11*dt));
    playAction(jumping?"Jump":crouching?"Crouch":sprinting?"Running":"Walking");
  }else playAction(jumping?"Jump":crouching?"Crouch":"Idle");
  const previousY=player.position.y;
  vy-=14*dt;player.position.y+=vy*dt;
  const landingHeight=vy<0?getLandingHeight(player.position,worldColliders,playerRadius,previousY,player.position.y):undefined;
  if(landingHeight!==undefined){player.position.y=landingHeight;vy=0;jumping=false}
  else if(player.position.y<0){player.position.y=0;vy=0;jumping=false}
  const target=player.position.clone().add(new THREE.Vector3(0,2.2,0));
  const offset=new THREE.Vector3(Math.sin(cameraYaw)*Math.cos(cameraPitch)*cameraDistance,Math.sin(cameraPitch)*cameraDistance+2,Math.cos(cameraYaw)*Math.cos(cameraPitch)*cameraDistance);
  camera.position.lerp(target.clone().add(offset),1-Math.exp(-7*dt));camera.lookAt(target);updateCityLabels();

  waterParticles.forEach((p,i)=>{p.userData.a+=dt*p.userData.s;p.position.y=3.5+Math.abs(Math.sin(p.userData.a))*1.2;p.position.x=Math.sin(p.userData.a+i)*1.6;p.position.z=2+Math.cos(p.userData.a+i*.7)*1.5;p.scale.setScalar(.7+Math.sin(p.userData.a*2)*.25)});
  if(mixer)mixer.update(dt);
  remote.forEach(group=>group.userData.mixer?.update(dt));
  if(waypointMarker){waypointMarker.position.x=selectedLandmark.x;waypointMarker.position.z=selectedLandmark.z;waypointMarker.rotation.z=elapsed*.4;waypointMarker.scale.setScalar(1+Math.sin(elapsed*2)*.12)}
  renderer.render(scene,camera);
  sendState();
}
requestAnimationFrame(animate);

function updateCityLabels(){
  for(const point of landmarks){
    const element=cityLabels.get(point.id);
    if(!element)continue;
    const projected=new THREE.Vector3(point.x,7,point.z).project(camera);
    const onScreen=projected.z<1&&Math.abs(projected.x)<1.12&&Math.abs(projected.y)<1.12;
    element.style.display=onScreen?"block":"none";
    if(onScreen){element.style.left=`${(projected.x*.5+.5)*innerWidth}px`;element.style.top=`${(-projected.y*.5+.5)*innerHeight}px`}
  }
}

function setTime(mode:string){
  const modes:any={day:["93aaa1",1.05,"fff1cf",2.4,3.4],sunset:["d88767",.9,"ffb26d",1.35,3],night:["07151d",.74,"7992d4",.5,.65]};
  const v=modes[mode];scene.background=new THREE.Color("#"+v[0]);scene.fog=new THREE.FogExp2("#"+v[0],.0045);renderer.toneMappingExposure=v[1];sun.color.set("#"+v[2]);hemi.intensity=v[3];sun.intensity=v[4];
  scene.traverse((o:any)=>{if(o.isPointLight&&o.userData.lamp)o.intensity=mode==="night"||mode==="sunset"?8:0});
  document.querySelectorAll("[data-time]").forEach(b=>b.classList.toggle("active",b.getAttribute("data-time")===mode));
}
document.querySelectorAll("[data-time]").forEach(b=>b.addEventListener("click",()=>setTime(b.getAttribute("data-time")!)));

function toast(text:string){const el=document.getElementById("toast")!;el.textContent=text;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2200)}
function save(){localStorage.setItem("luna-save",JSON.stringify(state))}

document.getElementById("enterBtn")!.addEventListener("click",()=>{
  state.name=(document.getElementById("nameInput") as HTMLInputElement).value.trim().slice(0,18)||"Житель";
  gameEntered=true;save();loadPlayerModel();joinMultiplayer();
  document.getElementById("playerAge")!.textContent=`${state.appearance.age} лет`;
  document.getElementById("welcome")!.remove();toast(`Добро пожаловать в город, ${state.name}`);
});

function selectGender(gender:string){
  state.appearance.gender=gender;
  document.querySelectorAll("[data-gender],[data-onboard-gender]").forEach(button=>{
    button.classList.toggle("selected",button.getAttribute("data-gender")===gender||button.getAttribute("data-onboard-gender")===gender);
  });
  if(gameEntered)loadPlayerModel();
  save();
}
document.querySelectorAll("[data-onboard-gender]").forEach(button=>button.addEventListener("click",()=>selectGender(button.getAttribute("data-onboard-gender")!)));
document.querySelectorAll("[data-gender]").forEach(button=>button.addEventListener("click",()=>selectGender(button.getAttribute("data-gender")!)));
function selectPack(pack:string){
  state.appearance.pack=pack;
  const onboardingPack=document.getElementById("packSelect") as HTMLSelectElement|null;
  const appearancePack=document.getElementById("appearancePack") as HTMLSelectElement|null;
  if(onboardingPack)onboardingPack.value=pack;
  if(appearancePack)appearancePack.value=pack;
  if(gameEntered)loadPlayerModel();
  save();
}
document.getElementById("packSelect")!.addEventListener("change",e=>selectPack((e.target as HTMLSelectElement).value));
document.getElementById("appearancePack")!.addEventListener("change",e=>selectPack((e.target as HTMLSelectElement).value));
function updateAge(value:number){
  state.appearance.age=THREE.MathUtils.clamp(Math.round(value),18,80);
  const ageValue=document.getElementById("ageValue"),appearanceAgeValue=document.getElementById("appearanceAgeValue"),playerAge=document.getElementById("playerAge");
  if(ageValue)ageValue.textContent=String(state.appearance.age);
  if(appearanceAgeValue)appearanceAgeValue.textContent=String(state.appearance.age);
  if(playerAge)playerAge.textContent=`${state.appearance.age} лет`;
  updateCharacterAppearance();save();
}
document.getElementById("ageRange")!.addEventListener("input",e=>updateAge(Number((e.target as HTMLInputElement).value)));
document.getElementById("appearanceAge")!.addEventListener("input",e=>{
  const value=Number((e.target as HTMLInputElement).value);
  const onboardingAge=document.getElementById("ageRange") as HTMLInputElement|null;
  if(onboardingAge)onboardingAge.value=String(value);
  updateAge(value);
});
document.getElementById("onHeightRange")!.addEventListener("input",e=>{
  const value=Number((e.target as HTMLInputElement).value);state.appearance.height=value;
  document.getElementById("onHeightValue")!.textContent=`${value} см`;
  const heightRange=document.getElementById("heightRange") as HTMLInputElement|null,heightValue=document.getElementById("heightValue");
  if(heightRange)heightRange.value=String(value);
  if(heightValue)heightValue.textContent=`${value} см`;updateCharacterAppearance();save();
});
document.getElementById("onBuildRange")!.addEventListener("input",e=>{
  const value=Number((e.target as HTMLInputElement).value);state.appearance.build=value;
  document.getElementById("onBuildValue")!.textContent=`${value}%`;
  const buildRange=document.getElementById("buildRange") as HTMLInputElement|null,buildValue=document.getElementById("buildValue");
  if(buildRange)buildRange.value=String(value);
  if(buildValue)buildValue.textContent=`${value}%`;updateCharacterAppearance();save();
});

const panelIds=["appearance","phone","chat","relations"];
panelIds.forEach(id=>{const btn=document.getElementById(id+"Btn"),panel=document.getElementById(id+"Panel");btn?.addEventListener("click",()=>{document.querySelectorAll(".panel").forEach(p=>p!==panel&&p.classList.remove("open"));panel?.classList.toggle("open")});panel?.querySelector(".close")?.addEventListener("click",()=>panel.classList.remove("open"))});
document.getElementById("mapBtn")!.addEventListener("click",()=>document.getElementById("landmarkPanel")!.classList.toggle("open"));
document.querySelectorAll("[data-landmark]").forEach(button=>button.addEventListener("click",()=>{
  const point=landmarks.find(item=>item.id===button.getAttribute("data-landmark"));
  if(!point)return;
  selectedLandmark=point;
  waypointMarker!.visible=true;
  document.getElementById("landmarkPanel")!.classList.remove("open");
  toast(`Маршрут отмечен: ${point.name}`);
}));

function updatePhone(app="bills"){
  const content=document.getElementById("phoneContent")!;
  if(app==="bills")content.innerHTML=`<div class="section-title">Счета</div>${state.bills.map((b:{name:string;amount:number;paid:boolean},i:number)=>`<div class="bill"><span>${b.name}</span><strong>${b.paid?"Оплачено":`₽ ${b.amount}`}</strong>${b.paid?"":`<button class="icon-btn pay" data-i="${i}">Оплатить</button>`}</div>`).join("")}`;
  if(app==="work")content.innerHTML=`<div class="section-title">Работа</div><button class="pill-btn" id="baristaJob">Смена бариста · +420 ₽</button><br><br><button class="pill-btn" id="courierJob">Курьер по дворику · +280 ₽</button><br><br><button class="pill-btn" id="remoteJob">Удалённый проект · +650 ₽</button>`;
  if(app==="diary")content.innerHTML=`<div class="section-title">Память дня ${state.day}</div><div class="bill"><span>Пришёл во двор в хорошем настроении</span></div><div class="bill"><span>София ждёт у фонтана</span></div>`;
  content.querySelectorAll(".pay").forEach(btn=>btn.addEventListener("click",()=>{const i=Number(btn.getAttribute("data-i"));if(state.bills[i].paid)return;if(state.money>=state.bills[i].amount){state.money-=state.bills[i].amount;state.bills[i].paid=true;syncMoney();save();updatePhone("bills");toast("Счёт оплачен")}else toast("Недостаточно средств")}));
  content.querySelector("#baristaJob")?.addEventListener("click",()=>earn(420,"Смена бариста завершена"));
  content.querySelector("#courierJob")?.addEventListener("click",()=>earn(280,"Доставка завершена"));
  content.querySelector("#remoteJob")?.addEventListener("click",()=>earn(650,"Удалённый проект сдан"));
}
function earn(amount:number,text:string){state.money+=amount;syncMoney();save();toast(`${text}: +₽${amount}`)}
function syncMoney(){document.getElementById("money")!.textContent=String(state.money)}
function interactWithLandmark(){
  const nearest=landmarks.map(point=>({point,distance:Math.hypot(player.position.x-point.x,player.position.z-point.z)})).sort((a,b)=>a.distance-b.distance)[0];
  if(!nearest||nearest.distance>9){toast("Подойди ближе к городскому месту");return}
  toast(`Ты у места: ${nearest.point.name}`);
  if(nearest.point.id==="bank"){document.getElementById("phonePanel")!.classList.add("open");updatePhone("bills")}
  if(nearest.point.id==="cafe"){document.getElementById("phonePanel")!.classList.add("open");updatePhone("work")}
}
updatePhone();
document.querySelectorAll(".phone-app").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".phone-app").forEach(x=>x.classList.remove("active"));b.classList.add("active");updatePhone(b.getAttribute("data-app")!)}));

function applyAppearance(){
  state.appearance.name=(document.getElementById("appearanceName") as HTMLInputElement).value;
  updateCharacterAppearance();
  save();
  toast("Внешность сохранена");
}
document.querySelectorAll(".swatch").forEach(b=>b.addEventListener("click",()=>{const group=b.closest(".swatches")?.getAttribute("data-group");if(group){(state.appearance as any)[group]=b.getAttribute("data-value");document.querySelectorAll(`.swatches[data-group="${group}"] .swatch`).forEach(x=>x.classList.toggle("active",x.getAttribute("data-value")===b.getAttribute("data-value")));applyAppearance()}}));
document.getElementById("heightRange")!.addEventListener("input",(e)=>{const v=Number((e.target as HTMLInputElement).value);state.appearance.height=v;document.getElementById("heightValue")!.textContent=v+" см";const control=document.getElementById("onHeightRange") as HTMLInputElement|null,display=document.getElementById("onHeightValue");if(control)control.value=String(v);if(display)display.textContent=v+" см";updateCharacterAppearance();save()});
document.getElementById("buildRange")!.addEventListener("input",(e)=>{const v=Number((e.target as HTMLInputElement).value);state.appearance.build=v;document.getElementById("buildValue")!.textContent=v+"%";const control=document.getElementById("onBuildRange") as HTMLInputElement|null,display=document.getElementById("onBuildValue");if(control)control.value=String(v);if(display)display.textContent=v+"%";updateCharacterAppearance();save()});
for(const [id,key,label] of [["shoulderRange","shoulders","shoulderValue"],["hipsRange","hips","hipsValue"]] as const){
  document.getElementById(id)!.addEventListener("input",e=>{
    const value=Number((e.target as HTMLInputElement).value);state.appearance[key]=value;
    document.getElementById(label)!.textContent=`${value}%`;updateCharacterAppearance();save();
  });
}
document.getElementById("appearanceName")!.addEventListener("change",applyAppearance);
document.getElementById("appearanceName")!.addEventListener("input",()=>{state.appearance.name=(document.getElementById("appearanceName") as HTMLInputElement).value;save()});

document.querySelectorAll("[data-dialogue]").forEach(b=>b.addEventListener("click",()=>{const key=b.getAttribute("data-dialogue")!;const effects:any={compliment:["love",3,"София: «Мне приятно слышать это»"],flirt:["interest",4,"София улыбнулась: «А ты смелый»"],coffee:["interest",5,"София: «С удовольствием зайдём к фонтану»"],talk:["trust",5,"София поделилась своим утром"],joke:["love",2,"София засмеялась"],apologize:["anger",-4,"София: «Принято. Давай начнём сначала»"]};const [stat,delta,text]=effects[key];(state.relations as any)[stat]+=delta;(state.relations as any)[stat]=Math.min(100,Math.max(0,(state.relations as any)[stat]));save();toast(text)}));

const protocol=location.protocol==="https:"?"wss":"ws";
const onlineEnabled=location.port==="5173"||location.hostname.includes("--5173.");
const socket:WebSocket|undefined=onlineEnabled?new WebSocket(`${protocol}://${location.host}/ws`):undefined;
let localPlayerId="";
function joinMultiplayer(){
  if(gameEntered&&socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type:"join",name:state.name,appearance:state.appearance}));
}
socket?.addEventListener("open",joinMultiplayer);
function loadRemoteModel(group:THREE.Group,playerData:any){
  const appearance=playerData.appearance||defaultAppearance;
  const pack=appearance.pack==="mint"?"mint":"quaternius";
  const gender=appearance.gender==="man"?"man":"woman";
  const file=pack==="mint"?(gender==="woman"?"GamerGirl.glb":"Soldier.glb"):(gender==="woman"?"Female.glb":"Male.glb");
  const modelKey=`${pack}:${gender}`;
  if(group.userData.modelKey===modelKey)return;
  group.userData.mixer?.stopAllAction();
  if(group.userData.model)group.remove(group.userData.model);
  group.userData.modelKey=modelKey;
  void loader.loadAsync(`${characterRoots[pack]}${file}`).then(async gltf=>{
    if(pack==="quaternius"&&!quaterniusClips.length)await quaterniusAnimationPromise;
    if(remote.get(playerData.id)!==group||group.userData.modelKey!==modelKey)return;
    const model=gltf.scene as THREE.Group;
    const bounds=new THREE.Box3().setFromObject(model),rawHeight=bounds.getSize(new THREE.Vector3()).y||1.72;
    const scale=(Number(appearance.height)||172)/100/rawHeight;
    const build=.88+(Number(appearance.build)||52)/250;
    model.scale.set(scale*build,scale,scale*(.9+(Number(appearance.hips)||50)/500));
    model.position.y=-bounds.min.y*scale;
    model.traverse((object:any)=>{
      if(object.isMesh){object.castShadow=true;object.receiveShadow=true}
      if(object.isBone&&object.name.startsWith("clavicle_"))object.scale.x*=1+((Number(appearance.shoulders)||50)-50)/260;
      if(object.isBone&&object.name.startsWith("thigh_"))object.scale.x*=1+((Number(appearance.hips)||50)-50)/350;
      const materials=Array.isArray(object.material)?object.material:[object.material];
      for(const material of materials){if(!material?.color)continue;const name=material.name.toLowerCase();if(name.includes("hair"))material.color.set(appearance.hair||"#241815");else if(name.includes("eye"))material.color.set(appearance.eyes||"#5a86a3");else material.color.copy(characterColor(appearance))}
    });
    group.add(model);group.userData.model=model;
    const mixer=new THREE.AnimationMixer(model);
    const clips=pack==="mint"?gltf.animations:quaterniusClips;
    group.userData.mixer=mixer;group.userData.actions={};
    for(const clip of clips)group.userData.actions[clip.name]=mixer.clipAction(clip);
    group.userData.currentAction=undefined;
    playRemoteAction(group,playerData.action||"Idle",pack);
  }).catch(error=>{console.error(`Не удалось загрузить модель другого игрока ${file}`,error)});
}
function playRemoteAction(group:THREE.Group,name:string,pack:string){
  const action=group.userData.actions?.[animationAlias(pack,name)];
  if(!action||group.userData.currentAction===action)return;
  action.reset().fadeIn(.2).play();group.userData.currentAction?.fadeOut(.2);group.userData.currentAction=action;
}
socket?.addEventListener("message",(ev)=>{
  let data:any;try{data=JSON.parse(ev.data)}catch(error){console.error("Некорректное сообщение игрового сервера",error);return}
  if(data.type==="hello"){localPlayerId=data.id;joinMultiplayer();return}
  if(data.type==="players"){
    const ids=new Set(data.players.map((p:any)=>p.id));
    remote.forEach((g,id)=>{if(!ids.has(id)){scene.remove(g);g.userData.bubble?.remove();remote.delete(id)}});
    data.players.forEach((p:any)=>{
      if(p.id===localPlayerId)return;
      let g=remote.get(p.id);
      if(!g){g=new THREE.Group();g.userData.name=p.name;scene.add(g);remote.set(p.id,g);const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=p.name;document.body.appendChild(bubble);g.userData.bubble=bubble}
      loadRemoteModel(g,p);
      if(g.userData.actionName!==p.action){g.userData.actionName=p.action;playRemoteAction(g,p.action||"Idle",p.appearance?.pack==="mint"?"mint":"quaternius")}
      g.position.set(p.position[0],p.position[1],p.position[2]);g.rotation.y=p.rotation;
      if(p.chat&&g.userData.bubble){g.userData.bubble.textContent=p.chat}else if(g.userData.bubble)g.userData.bubble.textContent=p.name;
    });
  }
});
function sendState(){stateTick++;if(stateTick%20===0&&socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type:"state",position:[player.position.x,player.position.y,player.position.z],rotation:player.rotation.y,appearance:state.appearance,action:currentActionName}))}
document.getElementById("chatSend")!.addEventListener("click",sendChat);
document.getElementById("chatInput")!.addEventListener("keydown",(e)=>{if(e.key==="Enter")sendChat()});
function sendChat(){const input=document.getElementById("chatInput") as HTMLInputElement;const text=input.value.trim();if(!text)return;document.getElementById("chatList")!.insertAdjacentHTML("beforeend",`<div class="message"><b>${state.name}</b><p>${text.replace(/[<>]/g,"")}</p></div>`);if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type:"chat",text}));input.value=""}

function updateBubbles(){
  remote.forEach(g=>{if(g.userData.bubble){const v=g.position.clone().add(new THREE.Vector3(0,3.7,0)).project(camera);const visible=v.z<1;g.userData.bubble.style.display=visible?"block":"none";g.userData.bubble.style.left=((v.x*.5+.5)*innerWidth)+"px";g.userData.bubble.style.top=((-.5*v.y+.5)*innerHeight)+"px"}});
  requestAnimationFrame(updateBubbles);
}
updateBubbles();

addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

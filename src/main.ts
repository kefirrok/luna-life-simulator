import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import "./style.css";

const saved = JSON.parse(localStorage.getItem("luna-save") || "{}");
const state = {
  name: saved.name || "Алекс",
  money: saved.money ?? 2840,
  day: saved.day ?? 8,
  appearance: saved.appearance || { gender:"woman", height:1.72, build:.52, skin:"#c98f72", hair:"#241815", eyes:"#5a86a3", outfit:"#f0eee7", name:"Современный образ" },
  relations: saved.relations || { love:42, interest:68, trust:57, jealousy:18, anger:8 },
  bills: saved.bills || [{name:"Аренда",amount:950,paid:false},{name:"Электричество и вода",amount:260,paid:false},{name:"Интернет",amount:120,paid:true}],
};

document.getElementById("app")!.innerHTML = `
<div class="welcome" id="welcome"><div class="welcome-card glass"><div class="brandmark" style="margin:auto">L</div><h1>Добро пожаловать в Луну</h1><p>Живой европейский дворик, знакомства и новая жизнь.</p><input class="input" id="nameInput" value="${state.name}" maxlength="18"><button class="enter" id="enterBtn">Войти во двор</button></div></div>
<header class="topbar glass"><div class="brand"><div class="brandmark">L</div><div><div class="brand-name">LUNA</div><div class="brand-sub">Courtyard life</div></div></div><div class="top-actions"><button class="pill-btn" data-time="day">День</button><button class="pill-btn" data-time="sunset">Закат</button><button class="pill-btn" data-time="night">Ночь</button><button class="icon-btn" id="soundBtn">♪</button></div></header>
<aside class="stats glass"><div class="money-row"><div><div class="money">₽ <span id="money">${state.money}</span></div><div class="day">День <span id="day">${state.day}</span> · утро</div></div><div>🌿 <span id="mood">Спокоен</span></div></div><div class="meters">${["Любовь","Интерес","Доверие","Настрой"].map((n,i)=>`<div class="meter">${n}<div class="bar"><i style="width:${[state.relations.love,state.relations.interest,state.relations.trust,72][i]}%"></i></div></div>`).join("")}</div></aside>
<aside class="task-card glass"><h3>◇ Активное задание</h3><p id="taskText">Помочь баристе в кафе «ЛУНА»</p><div class="task-progress"><i id="taskProgress"></i></div></aside>
<nav class="bottom-actions"><button id="appearanceBtn">◉<span>Внешность</span></button><button id="phoneBtn">▣<span>Смартфон</span></button><button id="chatBtn">◌<span>Чат</span></button><button id="relationsBtn">♡<span>Связи</span></button></nav>
<aside class="panel glass" id="appearancePanel"><div class="panel-head"><h2>Внешность</h2><button class="close">×</button></div><div class="presets"><button class="preset" data-gender="woman" style="background:linear-gradient(135deg,#b67d64,#efe8dc)"><span>Женский образ</span></button><button class="preset" data-gender="man" style="background:linear-gradient(135deg,#7e8d91,#d8c3a6)"><span>Мужской образ</span></button></div><div class="section"><div class="section-title">Основное</div><input class="input" id="appearanceName" value="${state.appearance.name}" maxlength="24"><div class="range-row"><span>Рост</span><input id="heightRange" type="range" min="160" max="190" value="${Math.round(state.appearance.height*100)}"><b id="heightValue">${Math.round(state.appearance.height*100)} см</b></div><div class="range-row"><span>Телосложение</span><input id="buildRange" type="range" min="0" max="100" value="${Math.round(state.appearance.build*100)}"><b id="buildValue">${Math.round(state.appearance.build*100)}%</b></div></div><div class="section"><div class="section-title">Тон кожи</div><div class="swatches" data-group="skin">${["#efcbb5","#dba78b","#c98f72","#9d654d","#644238"].map(c=>`<button class="swatch ${state.appearance.skin===c?'active':''}" style="background:${c}" data-value="${c}"></button>`).join("")}</div></div><div class="section"><div class="section-title">Волосы</div><div class="swatches" data-group="hair">${["#241815","#5c3a28","#9b6b45","#d7b38a","#d8d4cf"].map(c=>`<button class="swatch ${state.appearance.hair===c?'active':''}" style="background:${c}" data-value="${c}"></button>`).join("")}</div></div><div class="section"><div class="section-title">Глаза</div><div class="swatches" data-group="eyes">${["#26383d","#5a86a3","#7ba36b","#9a7148","#3b2a24"].map(c=>`<button class="swatch ${state.appearance.eyes===c?'active':''}" style="background:${c}" data-value="${c}"></button>`).join("")}</div></div><div class="section"><div class="section-title">Одежда</div><div class="swatches" data-group="outfit">${["#f0eee7","#b7c6b7","#9aa4ba","#c99383","#1f2a27"].map(c=>`<button class="swatch ${state.appearance.outfit===c?'active':''}" style="background:${c}" data-value="${c}"></button>`).join("")}</div></div></aside>
<aside class="panel glass" id="phonePanel"><div class="panel-head"><h2>Смартфон</h2><button class="close">×</button></div><div class="phone-grid"><button class="phone-app active" data-app="bills">◷<b>Счета</b></button><button class="phone-app" data-app="work">◎<b>Работа</b></button><button class="phone-app" data-app="diary">✎<b>Дневник</b></button></div><div class="section" id="phoneContent"></div></aside>
<aside class="panel glass" id="chatPanel"><div class="panel-head"><h2>Живой чат</h2><button class="close">×</button></div><div class="chat-list" id="chatList"><div class="message"><b>София · площадь</b><p>Вечером собираются у фонтана?</p></div><div class="message"><b>Марк · кафе «ЛУНА»</b><p>Возьму смену бариста после 18:00.</p></div></div><div class="chat-input-row"><input class="input" id="chatInput" placeholder="Сообщение дворика…"><button id="chatSend">➤</button></div></aside>
<aside class="panel glass" id="relationsPanel"><div class="panel-head"><h2>Связи и эмоции</h2><button class="close">×</button></div><div class="relations">${[["Любовь","love"],["Интерес","interest"],["Доверие","trust"],["Ревность","jealousy"],["Злость","anger"]].map(([name,key])=>`<div class="relation"><span>${name}</span><div class="relation-track"><i style="width:${(state.relations as any)[key]}%"></i></div><b>${(state.relations as any)[key]}</b></div>`).join("")}</div><div class="section"><div class="section-title">Разговор с Софией</div><div class="dialogue-actions"><button data-dialogue="compliment">Сделать комплимент</button><button data-dialogue="flirt">Флиртовать</button><button data-dialogue="coffee">Пригласить на кофе</button><button data-dialogue="talk">Разговор по душам</button><button data-dialogue="joke">Рассмешить</button><button data-dialogue="apologize">Извиниться</button></div></div></aside>
<div class="toast" id="toast"></div>`;

const renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:"high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=.95;
document.body.prepend(renderer.domElement);

const scene=new THREE.Scene();
scene.background=new THREE.Color("#93aaa1");
scene.fog=new THREE.FogExp2("#93aaa1",.012);
const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,300);
camera.position.set(8,8,13);

const hemi=new THREE.HemisphereLight("#d9edff","#5d4d32",2.2);scene.add(hemi);
const sun=new THREE.DirectionalLight("#fff1cf",3.2);sun.position.set(-18,25,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;scene.add(sun);

const mat=(color:string,rough=.75,metal=.05)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const box=(w:number,h:number,d:number,m:THREE.Material,x=0,y=h/2,z=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o};
const cylinder=(rt:number,rb:number,h:number,m:THREE.Material,x=0,y=h/2,z=0,segments=32)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o};

box(90,.18,90,mat("#9a9275"),0,.09,0);
box(70,.06,.06,mat("#d1c7ad"),0,.13,-14);
box(70,.06,.06,mat("#d1c7ad"),0,.13,14);
box(.06,.06,70,mat("#d1c7ad"),-26,.13,0);
box(.06,.06,70,mat("#d1c7ad"),26,.13,0);
for(let i=-28;i<29;i+=4){box(.06,.08,55,mat("#aaa28c"),i,.17,0)}

function building(x:number,z:number,w:number,d:number,h:number,color:string,accent:string){
  box(w,h,d,mat(color),x,h/2,z);
  box(w+.5,.28,d+.5,mat(accent),x,h+.1,z);
  for(let floor=2;floor<h;floor+=3) for(let side=-1;side<=1;side+=2){
    const wx=x+side*(w/2+.02), wz=z+side*(d/2+.02);
    box(.35,1.05,.9,mat("#6f8b8a",.25),x+(side*(w/3)),floor,z+(d/2+.15));
  }
  for(let fy=3;fy<h;fy+=3){
    for(let fx=x-w/2+2.2;fx<x+w/2-1;fx+=3.3){
      const win=cylinder(.04,.04,.04,mat(fy%6===0?"#f9dc9b":"#90aeb3",.2,.1),fx,fy,z+d/2+.05,12);win.rotation.x=Math.PI/2;
    }
  }
}
building(-21,-15,15,11,15,"#d8bea1","#a66f52");
building(21,-15,16,11,19,"#b8b39d","#84795f");
building(-22,16,17,12,17,"#cfc4ad","#8d6d58");
building(23,17,15,12,13,"#b5c2b0","#69786b");

// Cafe LUNA
box(16,5,10,mat("#eee2c7"),-1,2.5,-17);
box(16.4,.32,10.4,mat("#6f4d3f"),-1,5.16,-17);
for(let i=-6;i<=5;i+=3.5) box(.09,3,.12,mat("#6e4d3e"),i,2.7,-11.55);
for(let i=-7;i<8;i+=1.1){const flag=box(.9,.7,.08,mat(i%2.2<1.1?"#d66854":"#f4ead4"),i,4.65,-11.15);flag.rotation.z=.08}
box(6,.9,.15,mat("#59402f"),-1,4.15,-11.95);
const signCanvas=document.createElement("canvas");signCanvas.width=512;signCanvas.height=128;const ctx=signCanvas.getContext("2d")!;ctx.fillStyle="#694638";ctx.fillRect(0,0,512,128);ctx.font="bold 82px Georgia";ctx.textAlign="center";ctx.fillStyle="#f5dfb2";ctx.fillText("LUNA",256,95);const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.2,1.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(signCanvas)}));sign.position.set(-1,4.15,-11.86);scene.add(sign);
box(17,.12,7,mat("#a89d82"),-1,.18,-8);
for(const x of [-5,-1,3]) for(const z of [-6,-9]){cylinder(.08,.08,.85,mat("#a58b67"),x,.43,z,16);cylinder(.9,.9,.06,mat("#ece0c4"),x,.9,z,24)}

// Fountain
cylinder(5,5.5,.8,mat("#9b9b8c"),0,.4,2,48);cylinder(4.25,4.25,.25,mat("#d4cfb7"),0,.88,2,48);cylinder(3.65,3.65,.08,new THREE.MeshPhysicalMaterial({color:"#75aeb2",roughness:.12,transparent:true,opacity:.78}),0,1.02,2,48);
cylinder(.55,.9,2.8,mat("#aaa99a"),0,2.35,2,36);cylinder(1.5,1.8,.45,mat("#aaa99a"),0,3.48,2,36);
const waterParticles:THREE.Mesh[]=[];for(let i=0;i<18;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.05,8,8),new THREE.MeshBasicMaterial({color:"#bce3df"}));p.position.set((Math.random()-.5)*2.3,3.5+(Math.random()*1),2+(Math.random()*2.3));p.userData={a:Math.random()*Math.PI*2,s:.3+Math.random()*.3};scene.add(p);waterParticles.push(p)}

function tree(x:number,z:number,s=1){
  cylinder(.25,.38,3.4*s,mat("#6d4a32"),x,1.7*s,z,12);
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.8*s,2),mat("#567a4e",.9));crown.position.set(x,4*s,z);crown.castShadow=true;scene.add(crown);
  for(let i=0;i<5;i++){const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(.95*s,1),mat(i%2?"#6d9658":"#d08b85",.9));leaf.position.set(x+(Math.random()-.5)*2.2*s,4.3*s+(Math.random()-.5)*1.1*s,z+(Math.random()-.5)*2.2*s);leaf.castShadow=true;scene.add(leaf)}
}
[-29,-20,12,29].forEach((x,i)=>tree(x,i%2?-3:21,i%2?1.15:.95));[-25,27].forEach(x=>tree(x,-24,1.2));

function lamp(x:number,z:number){
  cylinder(.09,.14,3.6,mat("#26312d",.35,.25),x,1.8,z,16);const globe=new THREE.Mesh(new THREE.SphereGeometry(.38,16,16),new THREE.MeshStandardMaterial({color:"#ffe6a3",emissive:"#ffb84a",emissiveIntensity:.8}));globe.position.set(x,3.85,z);globe.castShadow=true;scene.add(globe);
  const light=new THREE.PointLight("#ffc46b",0,12,2);light.position.set(x,3.8,z);light.userData.lamp=true;scene.add(light);
}
[-12,-6,6,12].forEach(x=>lamp(x,-5));
lamp(-14,13);lamp(14,13);

// benches and flowerbeds
for(const z of [-8,12]){box(4,.18,.8,mat("#744e35"),-18,1,z);box(.18,.9,.18,mat("#3a403a"),-19.5,.45,z);box(.18,.9,.18,mat("#3a403a"),-16.5,.45,z)}
for(const x of [-10,10]){box(5,.25,1.8,mat("#4f7553"),x,.12,-12);for(let i=0;i<7;i++){const flower=new THREE.Mesh(new THREE.SphereGeometry(.12,8,8),mat(i%2?"#edb46d":"#df7181"));flower.position.set(x-2+i*.65,.38,-12);scene.add(flower)}}

const player = new THREE.Group();scene.add(player);
let mixer:THREE.AnimationMixer|undefined, actions:any={}, currentAction:any;
const loader=new GLTFLoader();
loader.load("./models/Soldier.glb",(gltf)=>{
  const model=gltf.scene;model.scale.setScalar(1.15);model.rotation.y=Math.PI;model.traverse((o:any)=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.material=o.material.clone();o.material.color.set(state.appearance.outfit)}});
  player.add(model);
  mixer=new THREE.AnimationMixer(model);
  const activeMixer=mixer;
  gltf.animations.forEach((clip)=>actions[clip.name]=activeMixer.clipAction(clip));
  const idle=actions.Idle||activeMixer.clipAction(gltf.animations[0]);idle.play();currentAction=idle;
});
player.position.set(0,0,6);

function playAction(name:string){
  if(!mixer||!actions[name]||currentAction===actions[name])return;
  const next=actions[name];next.reset().fadeIn(.18).play();if(currentAction)currentAction.fadeOut(.18);currentAction=next;
}

const keys=new Set<string>();
addEventListener("keydown",(e)=>{
  keys.add(e.code);
  if(["KeyC","ControlLeft","ControlRight"].includes(e.code)) player.scale.y=.72;
  if(e.code==="Space"&&!jumping){vy=5.8;jumping=true}
});
addEventListener("keyup",(e)=>{keys.delete(e.code);if(["KeyC","ControlLeft","ControlRight"].includes(e.code))player.scale.y=1});

let cameraYaw=Math.PI,cameraPitch=.38,cameraDistance=10,drag=false,lastX=0,lastY=0;
renderer.domElement.addEventListener("mousedown",(e)=>{if(e.button===0||e.button===1){drag=true;lastX=e.clientX;lastY=e.clientY}});
addEventListener("mouseup",()=>drag=false);
addEventListener("mousemove",(e)=>{if(drag){cameraYaw-=(e.clientX-lastX)*.006;cameraPitch=THREE.MathUtils.clamp(cameraPitch+(e.clientY-lastY)*.004,.12,1.05);lastX=e.clientX;lastY=e.clientY}});
addEventListener("wheel",(e)=>cameraDistance=THREE.MathUtils.clamp(cameraDistance+e.deltaY*.008,5,18),{passive:true});

let vy=0,jumping=false;
let stateTick=0;
const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);
  const elapsed=clock.elapsedTime;
  let forward=(keys.has("KeyW")?1:0)-(keys.has("KeyS")?1:0);
  let right=(keys.has("KeyD")?1:0)-(keys.has("KeyA")?1:0);
  if(keys.has("KeyQ"))cameraYaw+=dt*.8;if(keys.has("KeyR"))cameraYaw-=dt*.8;
  const len=Math.hypot(forward,right);if(len){forward/=len;right/=len}
  const speed=keys.has("ShiftLeft")||keys.has("ShiftRight")?7:3.6;
  const camForward=new THREE.Vector3(-Math.sin(cameraYaw),0,-Math.cos(cameraYaw)).normalize();
  const camRight=new THREE.Vector3(Math.cos(cameraYaw),0,-Math.sin(cameraYaw)).normalize();
  const move=camForward.multiplyScalar(forward).add(camRight.multiplyScalar(right));
  if(move.lengthSq()>0){
    player.position.addScaledVector(move,speed*dt);
    player.position.x=THREE.MathUtils.clamp(player.position.x,-29,29);player.position.z=THREE.MathUtils.clamp(player.position.z,-27,27);
    player.rotation.y=Math.atan2(move.x,move.z)+Math.PI;
    playAction(keys.has("ShiftLeft")||keys.has("ShiftRight")?"Running":"Walking");
  }else playAction(jumping?"Jump":"Idle");
  vy-=14*dt;player.position.y+=vy*dt;if(player.position.y<0){player.position.y=0;vy=0;jumping=false}
  const target=player.position.clone().add(new THREE.Vector3(0,2.2,0));
  const offset=new THREE.Vector3(Math.sin(cameraYaw)*Math.cos(cameraPitch)*cameraDistance,Math.sin(cameraPitch)*cameraDistance+2,Math.cos(cameraYaw)*Math.cos(cameraPitch)*cameraDistance);
  camera.position.copy(target).add(offset);camera.lookAt(target);

  waterParticles.forEach((p,i)=>{p.userData.a+=dt*p.userData.s;p.position.y=3.5+Math.abs(Math.sin(p.userData.a))*1.2;p.position.x=Math.sin(p.userData.a+i)*1.6;p.position.z=2+Math.cos(p.userData.a+i*.7)*1.5;p.scale.setScalar(.7+Math.sin(p.userData.a*2)*.25)});
  if(mixer)mixer.update(dt);
  renderer.render(scene,camera);
  sendState();
}
animate();

function setTime(mode:string){
  const modes:any={day:["93aaa1",.95,"fff1cf",2.2,3.2],sunset:["d88767",.82,"ffb26d",1.2,2.8],night:["07151d",.62,"7992d4",.35,.4]};
  const v=modes[mode];scene.background=new THREE.Color("#"+v[0]);scene.fog=new THREE.FogExp2("#"+v[0],.012);renderer.toneMappingExposure=v[1];sun.color.set("#"+v[2]);hemi.intensity=v[3];sun.intensity=v[4];
  scene.traverse((o:any)=>{if(o.isPointLight&&o.userData.lamp)o.intensity=mode==="night"||mode==="sunset"?8:0});
  document.querySelectorAll("[data-time]").forEach(b=>b.classList.toggle("active",b.getAttribute("data-time")===mode));
}
document.querySelectorAll("[data-time]").forEach(b=>b.addEventListener("click",()=>setTime(b.getAttribute("data-time")!)));

function toast(text:string){const el=document.getElementById("toast")!;el.textContent=text;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2200)}
function save(){localStorage.setItem("luna-save",JSON.stringify(state))}

document.getElementById("enterBtn")!.addEventListener("click",()=>{state.name=(document.getElementById("nameInput") as HTMLInputElement).value||"Житель";save();document.getElementById("welcome")!.remove();toast(`Добро пожаловать, ${state.name}`)});

const panelIds=["appearance","phone","chat","relations"];
panelIds.forEach(id=>{const btn=document.getElementById(id+"Btn"),panel=document.getElementById(id+"Panel");btn?.addEventListener("click",()=>{document.querySelectorAll(".panel").forEach(p=>p!==panel&&p.classList.remove("open"));panel?.classList.toggle("open")});panel?.querySelector(".close")?.addEventListener("click",()=>panel.classList.remove("open"))});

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
updatePhone();
document.querySelectorAll(".phone-app").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".phone-app").forEach(x=>x.classList.remove("active"));b.classList.add("active");updatePhone(b.getAttribute("data-app")!)}));

function applyAppearance(){
  state.appearance.name=(document.getElementById("appearanceName") as HTMLInputElement).value;
  player.traverse((o:any)=>{if(o.isMesh&&o.material)o.material.color.set(state.appearance.outfit)});
  save();
  toast("Внешность сохранена");
}
document.querySelectorAll(".preset").forEach(b=>b.addEventListener("click",()=>{state.appearance.gender=b.getAttribute("data-gender")!;applyAppearance()}));
document.querySelectorAll(".swatch").forEach(b=>b.addEventListener("click",()=>{const group=b.closest(".swatches")?.getAttribute("data-group");if(group){(state.appearance as any)[group]=b.getAttribute("data-value");b.parentElement?.querySelectorAll(".swatch").forEach(x=>x.classList.remove("active"));b.classList.add("active");applyAppearance()}}));
document.getElementById("heightRange")!.addEventListener("input",(e)=>{const v=Number((e.target as HTMLInputElement).value);state.appearance.height=v/100;document.getElementById("heightValue")!.textContent=v+" см";player.scale.setScalar(v/175);save()});
document.getElementById("buildRange")!.addEventListener("input",(e)=>{const v=Number((e.target as HTMLInputElement).value);state.appearance.build=v/100;document.getElementById("buildValue")!.textContent=v+"%";save()});
document.getElementById("appearanceName")!.addEventListener("change",applyAppearance);

document.querySelectorAll("[data-dialogue]").forEach(b=>b.addEventListener("click",()=>{const key=b.getAttribute("data-dialogue")!;const effects:any={compliment:["love",3,"София: «Мне приятно слышать это»"],flirt:["interest",4,"София улыбнулась: «А ты смелый»"],coffee:["interest",5,"София: «С удовольствием зайдём к фонтану»"],talk:["trust",5,"София поделилась своим утром"],joke:["love",2,"София засмеялась"],apologize:["anger",-4,"София: «Принято. Давай начнём сначала»"]};const [stat,delta,text]=effects[key];(state.relations as any)[stat]+=delta;(state.relations as any)[stat]=Math.min(100,Math.max(0,(state.relations as any)[stat]));save();toast(text)}));

const protocol=location.protocol==="https:"?"wss":"ws";
const onlineEnabled=location.hostname==="127.0.0.1"||location.hostname==="localhost"||location.hostname.includes("--5173.");
const socket:WebSocket|undefined=onlineEnabled?new WebSocket(`${protocol}://${location.host}/ws`):undefined;
socket?.addEventListener("open",()=>socket.send(JSON.stringify({type:"join",name:state.name,appearance:state.appearance})));
const remote=new Map<string,THREE.Group>();
socket?.addEventListener("message",(ev)=>{
  let data:any;try{data=JSON.parse(ev.data)}catch{return}
  if(data.type==="players"){
    const ids=new Set(data.players.map((p:any)=>p.id));
    remote.forEach((g,id)=>{if(!ids.has(id)){scene.remove(g);remote.delete(id)}});
    data.players.forEach((p:any)=>{
      if(p.id==="")return;
      let g=remote.get(p.id);
      if(!g){g=new THREE.Group();g.userData.name=p.name;scene.add(g);remote.set(p.id,g);loader.load("./models/Soldier.glb",(gl)=>{const m=gl.scene;m.scale.setScalar(1.15);m.rotation.y=Math.PI;m.traverse((o:any)=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});g!.add(m)});
        const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=p.name;document.body.appendChild(bubble);g.userData.bubble=bubble}
      g.position.set(p.position[0],p.position[1],p.position[2]);g.rotation.y=p.rotation;
      if(p.chat&&g.userData.bubble){g.userData.bubble.textContent=p.chat}else if(g.userData.bubble)g.userData.bubble.textContent=p.name;
    });
  }
});
function sendState(){stateTick++;if(stateTick%20===0&&socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type:"state",position:[player.position.x,player.position.y,player.position.z],rotation:player.rotation.y,appearance:state.appearance}))}
document.getElementById("chatSend")!.addEventListener("click",sendChat);
document.getElementById("chatInput")!.addEventListener("keydown",(e)=>{if(e.key==="Enter")sendChat()});
function sendChat(){const input=document.getElementById("chatInput") as HTMLInputElement;const text=input.value.trim();if(!text)return;document.getElementById("chatList")!.insertAdjacentHTML("beforeend",`<div class="message"><b>${state.name}</b><p>${text.replace(/[<>]/g,"")}</p></div>`);if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type:"chat",text}));input.value=""}

function updateBubbles(){
  remote.forEach(g=>{if(g.userData.bubble){const v=g.position.clone().add(new THREE.Vector3(0,3.7,0)).project(camera);const visible=v.z<1;g.userData.bubble.style.display=visible?"block":"none";g.userData.bubble.style.left=((v.x*.5+.5)*innerWidth)+"px";g.userData.bubble.style.top=((-.5*v.y+.5)*innerHeight)+"px"}});
  requestAnimationFrame(updateBubbles);
}
updateBubbles();

addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

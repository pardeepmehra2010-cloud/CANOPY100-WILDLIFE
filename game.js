
(()=>{
if(!window.THREE){
 document.body.innerHTML='<h2 style="color:white">Three.js could not load. Check your internet.</h2>';
 return;
}

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x91b8c5);
scene.fog=new THREE.Fog(0x91b8c5,28,105);

const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,250);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xc6e7ff,0x24351e,1.15));

const sun=new THREE.DirectionalLight(0xffedc5,1.5);
sun.position.set(-25,45,20);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
scene.add(sun);

const ground=new THREE.Mesh(
 new THREE.PlaneGeometry(240,240),
 new THREE.MeshStandardMaterial({color:0x35583a,roughness:1})
);
ground.rotation.x=-Math.PI/2;
ground.receiveShadow=true;
scene.add(ground);

const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:1});
const trunkMat=mat(0x513a27);
const leafMats=[mat(0x1d4c32),mat(0x285c38),mat(0x326b3d)];
const rockMat=mat(0x727b72);

const pickups=[];
const trees=[];

function tree(x,z,s=1){
 const g=new THREE.Group();
 g.position.set(x,0,z);
 g.scale.setScalar(s);

 const trunk=new THREE.Mesh(
  new THREE.CylinderGeometry(.22,.38,3.2,7),
  trunkMat
 );
 trunk.position.y=1.6;
 trunk.castShadow=true;
 g.add(trunk);

 for(let i=0;i<3;i++){
  const leaves=new THREE.Mesh(
   new THREE.ConeGeometry(2.2-i*.35,3.1,8),
   leafMats[Math.floor(Math.random()*3)]
  );
  leaves.position.y=3.1+i*1.15;
  leaves.castShadow=true;
  g.add(leaves);
 }

 scene.add(g);
 trees.push(g);
}

for(let i=0;i<115;i++){
 const a=Math.random()*Math.PI*2;
 const r=12+Math.random()*95;
 const x=Math.cos(a)*r;
 const z=Math.sin(a)*r;
 if(Math.abs(x)<7&&Math.abs(z)<7)continue;
 tree(x,z,.7+Math.random()*.8);
}

function pickup(type,x,z){
 let obj;

 if(type==="wood"){
  obj=new THREE.Mesh(
   new THREE.CylinderGeometry(.12,.15,1.25,7),
   mat(0x9a6840)
  );
  obj.rotation.z=Math.PI/2;
 }else{
  obj=new THREE.Mesh(
   new THREE.SphereGeometry(.28,8,7),
   mat(0xc43e55)
  );
 }

 obj.position.set(x,.35,z);
 obj.castShadow=true;
 scene.add(obj);
 pickups.push({mesh:obj,type,active:true});
}

for(let i=0;i<32;i++){
 const a=Math.random()*Math.PI*2;
 const r=7+Math.random()*65;
 pickup(
  i%3?"wood":"berry",
  Math.cos(a)*r,
  Math.sin(a)*r
 );
}

const fire=new THREE.Group();
fire.position.set(0,0,-2);
scene.add(fire);

const stones=new THREE.Mesh(
 new THREE.TorusGeometry(1.15,.18,6,12),
 rockMat
);
stones.rotation.x=Math.PI/2;
stones.position.y=.15;
fire.add(stones);

const flame=new THREE.Mesh(
 new THREE.ConeGeometry(.45,1.4,7),
 new THREE.MeshBasicMaterial({color:0xff8a32})
);
flame.position.y=.9;
flame.visible=false;
fire.add(flame);

const glow=new THREE.PointLight(0xff9b45,0,13);
glow.position.y=1.5;
fire.add(glow);

const player={
 x:0,z:5,yaw:0,pitch:0,
 health:100,warm:80,energy:100,
 wood:0,berries:0,lit:false
};

let keys={};
let locked=false;
let dayTime=8;
let toastTimer=0;

const $=id=>document.getElementById(id);

function toast(message){
 $("toast").textContent=message;
 $("toast").style.opacity=1;
 toastTimer=2;
}

function updateHud(){
 $("health").style.width=player.health+"%";
 $("healthN").textContent=Math.round(player.health);

 $("warm").style.width=player.warm+"%";
 $("warmN").textContent=Math.round(player.warm);

 $("energy").style.width=player.energy+"%";
 $("energyN").textContent=Math.round(player.energy);

 $("wood").textContent=player.wood;
 $("berries").textContent=player.berries;

 $("clock").textContent=
  String(Math.floor(dayTime)).padStart(2,"0")+":"+
  String(Math.floor((dayTime%1)*60)).padStart(2,"0");

 $("day").textContent=1+Math.floor(dayTime/24);

 $("mission").textContent=
  player.wood>=5&&player.berries>=3
  ?"Return to the campfire and press F to light it."
  :"Gather "+Math.max(0,5-player.wood)+
   " more wood and "+Math.max(0,3-player.berries)+" more berries.";
}

function nearest(){
 let best=null;
 let dist=3.2;

 for(const p of pickups){
  if(!p.active)continue;

  const d=Math.hypot(
   p.mesh.position.x-player.x,
   p.mesh.position.z-player.z
  );

  if(d<dist){
   dist=d;
   best=p;
  }
 }
 return best;
}

function collect(){
 const p=nearest();

 if(!p){
  toast("No supplies nearby");
  return;
 }

 p.active=false;
 p.mesh.visible=false;

 if(p.type==="wood")player.wood++;
 else player.berries++;

 toast(p.type==="wood"?"Wood collected":"Berries collected");
 updateHud();
}

function lightFire(){
 if(Math.hypot(player.x,player.z+2)>4){
  toast("Move closer to the campfire");
  return;
 }

 if(player.wood<5||player.berries<3){
  toast("You need 5 wood and 3 berries first");
  return;
 }

 player.lit=true;
 flame.visible=true;
 glow.intensity=2.3;
 toast("Campfire lit! Challenge completed.");
}

function onMove(e){
 if(!locked)return;

 player.yaw-=e.movementX*.0022;
 player.pitch-=e.movementY*.0018;

 player.pitch=Math.max(-1.2,Math.min(1.2,player.pitch));
}

renderer.domElement.addEventListener("click",()=>{
 if($("start").style.display!=="none")return;
 renderer.domElement.requestPointerLock?.();
});

document.addEventListener("pointerlockchange",()=>{
 locked=document.pointerLockElement===renderer.domElement;
});

document.addEventListener("mousemove",onMove);

document.addEventListener("keydown",e=>{
 keys[e.key.toLowerCase()]=true;

 if(e.key.toLowerCase()==="e")collect();
 if(e.key.toLowerCase()==="f")lightFire();
});

document.addEventListener("keyup",e=>{
 keys[e.key.toLowerCase()]=false;
});

document.querySelectorAll("#mobile button").forEach(b=>{
 const k=b.dataset.key;

 b.addEventListener("touchstart",e=>{
  e.preventDefault();
  keys[k]=true;
 });

 b.addEventListener("touchend",()=>{
  keys[k]=false;
 });
});

$("play").onclick=()=>{
 $("start").style.display="none";
 renderer.domElement.requestPointerLock?.();
 toast("Welcome to the wilderness");
};

let last=performance.now();

function animate(now){
 requestAnimationFrame(animate);

 const dt=Math.min(.05,(now-last)/1000);
 last=now;

 let f=(keys.w?1:0)-(keys.s?1:0);
 let side=(keys.d?1:0)-(keys.a?1:0);

 const moving=f||side;
 const sprint=keys.shift&&player.energy>1;

 const speed=sprint?8:4.5;

 if(moving){
  const len=Math.hypot(f,side);
  f/=len;
  side/=len;

  const dx=Math.sin(player.yaw)*f+
            Math.cos(player.yaw)*side;

  const dz=-Math.cos(player.yaw)*f+
            Math.sin(player.yaw)*side;

  player.x+=dx*speed*dt;
  player.z+=dz*speed*dt;
 }

 player.x=Math.max(-105,Math.min(105,player.x));
 player.z=Math.max(-105,Math.min(105,player.z));

 if(sprint&&moving)
  player.energy=Math.max(0,player.energy-18*dt);
 else
  player.energy=Math.min(100,player.energy+9*dt);

 dayTime=(dayTime+dt*.12)%24;

 const daylight=Math.max(
  .12,
  Math.sin((dayTime-6)/12*Math.PI)*.85+.15
 );

 sun.intensity=daylight*1.6;

 scene.background.setHSL(.55,.28,.12+daylight*.42);
 scene.fog.color.copy(scene.background);
 scene.fog.near=daylight<.3?12:28;
 scene.fog.far=daylight<.3?65:105;

 const nearFire=player.lit&&
  Math.hypot(player.x,player.z+2)<7;

 if(nearFire)
  player.warm=Math.min(100,player.warm+12*dt);
 else
  player.warm=Math.max(
   0,
   player.warm-(daylight<.3?2.3:.7)*dt
  );

 if(player.warm<15)
  player.health=Math.max(0,player.health-1.8*dt);

 if(player.lit){
  flame.scale.y=.85+Math.sin(now*.012)*.15;
  glow.intensity=2+Math.sin(now*.008)*.4;
 }

 camera.position.set(player.x,2,player.z);
 camera.rotation.order="YXZ";
 camera.rotation.y=player.yaw;
 camera.rotation.x=player.pitch;

 if(toastTimer>0){
  toastTimer-=dt;
  if(toastTimer<=0)$("toast").style.opacity=0;
 }

 updateHud();
 renderer.render(scene,camera);
}

requestAnimationFrame(animate);

addEventListener("resize",()=>{
 camera.aspect=innerWidth/innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
});

})();

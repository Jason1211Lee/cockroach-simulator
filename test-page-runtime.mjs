import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('./3d.html',import.meta.url),'utf8');
const events={},elements=new Map();let renders=0,scheduled,requests=0;
function element(id){if(!elements.has(id))elements.set(id,{value:id==='#role'?'roach':id==='#type'?'fast':id==='#quality'?'low':'shy',textContent:'',style:{},handlers:{},addEventListener(k,f){(this.handlers[k]??=[]).push(f)},setPointerCapture(){},focus(options){this.focused=true;this.focusOptions=options},getBoundingClientRect(){return {left:0,top:0,width:120,height:120}},fire(k,e){for(const f of this.handlers[k]??[])f(e);this['on'+k]?.(e)}});return elements.get(id)}
const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);ids.forEach(id=>element('#'+id));
const document={querySelector(s){assert.ok(elements.has(s),'missing DOM id '+s);return element(s)},querySelectorAll(){return []},addEventListener(k,f){(events[k]??=[]).push(f)},body:{append(){}}};
class Vector{constructor(x=0,y=0,z=0){this.set(x,y,z)}set(x,y,z){Object.assign(this,{x,y,z});return this}}
class Object3D{constructor(){this.position=new Vector();this.scale=new Vector(1,1,1);this.rotation={x:0,y:0,z:0};this.children=[]}add(x){this.children.push(x)}remove(x){this.children=this.children.filter(v=>v!==x)}setFromPoints(){return this}lookAt(){}updateProjectionMatrix(){}}
class Renderer{constructor(){this.domElement=element('canvas')}setPixelRatio(ratio){this.pixelRatio=ratio}setSize(width,height){this.size={width,height}}render(){renders++}}
const T=new Proxy({Vector3:Vector,WebGLRenderer:Renderer,MathUtils:{damp:(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt)}},{get:(o,k)=>o[k]??Object3D});
let code=html.split('<script type="module">')[1].split('</script>')[0];const globals={T};
for(const m of code.matchAll(/import \{([^}]+)\} from '([^']+)';/g)){const exports=await import(new URL(m[2],import.meta.url));for(const name of m[1].split(',').map(v=>v.trim())){assert.ok(exports[name]!==undefined,name+' export missing');globals[name]=exports[name]}}
code=code.replace(/^import .*;$/gm,'');
let now=0;
const bootCalls={ready:0,failed:[]};
const c=vm.createContext({gameBoot:{ready(){bootCalls.ready++},fail(text){bootCalls.failed.push(text);this.onFailure?.()}},...globals,document,innerWidth:844,innerHeight:390,devicePixelRatio:2,performance:{now:()=>now},requestAnimationFrame:f=>{requests++;scheduled=f},addEventListener(k,f){(events[k]??=[]).push(f)},console});
vm.runInContext(code,c);const read=s=>vm.runInContext(s,c);
function frames(n){for(let i=0;i<n;i++){now+=16;scheduled(now)}}
function event(k,e={}){for(const fn of events[k]??[])fn(e)}
assert.equal(read('hp'),100);assert.equal(read('foods.length'),3);assert.ok(scheduled);

// The same species/build selection describes the player or the AI target.
const originalRoach=read('roach');
for(const role of ['roach','human']){
 element('#role').value=role;
 for(const [type,species,name] of [['fast','german','德國蟑螂'],['agile','german','德國蟑螂'],['fly','american','美洲蟑螂']]){
  element('#type').value=type;element('#type').onchange();
  assert.equal(read('roachProfile.speciesId'),species);
  assert.equal(read('roachProfile.controller'),role==='roach'?'player':'ai');
  assert.equal(read('roachProfile.canFly'),type==='fly');
  assert.equal(read('roach'),originalRoach,'selection must not claim or replace the shared placeholder model');
  assert.ok(element('#species-info').textContent.includes(name));
  assert.ok(element('#species-info').textContent.includes(role==='roach'?'玩家':'AI 目標'));
  assert.match(element('#species-info').textContent,/共用暫代模型/);
  if(role==='roach'&&type!=='fly'){
   read('awardExperience(progress, "profile-test", 80)');
   element('#act').onclick();assert.equal(read('flight'),0,'ground species remains grounded after level 3');
  }
 }
}
element('#role').value='roach';element('#type').value='fly';element('#reset').onclick();
element('#act').onclick();frames(1);assert.ok(read('flight')>0);
element('#type').value='agile';element('#type').onchange();
assert.equal(read('flight'),0);assert.equal(read('cool'),0);assert.equal(read('progress.xp'),0);
assert.equal(read('roachWings.every(w=>!w.visible)'),true);assert.equal(element('#rise').disabled,true);
for(const [type,label] of [['fast','德國參考・疾走'],['agile','德國參考・靈巧'],['fly','美洲參考・飛行']])assert.ok(html.includes('value="'+type+'">'+label+'</option>'));
element('#type').value='fast';element('#reset').onclick();
console.log('PASS: species selection for player/AI, honest placeholder labels, ground capability after level 3 and flight-to-ground restart cleanup. DOM/Three substitutes only.');

element('#scare').onclick();assert.equal(read('progress.xp'),0,'distant scare gives no XP');
read('human.position.set(roach.position.x+.5,0,roach.position.z)');
element('#scare').onclick();assert.equal(read('progress.xp'),20);
element('#scare').onclick();assert.equal(read('progress.xp'),20,'scare reward only once');
read('roach.position.set(foods[0].position.x,0,foods[0].position.z)');frames(1);
assert.equal(read('progress.xp'),30);assert.equal(read('growthStats(progress.xp).level'),2);
assert.equal(read('growthStats(progress.xp).strength'),2);
assert.match(element('#status').textContent,/Lv 2 · XP 30 · 力量 2/);
frames(3);assert.equal(read('progress.xp'),30,'collected food cannot reward twice');
function walkSample(){
 read('roach.position.set(-4,0,3);roach.rotation.y=0');
 event('keydown',{key:'w',code:'KeyW'});frames(10);event('keyup',{key:'w'});
 return 3-read('roach.position.z');
}
const grownDistance=walkSample();
read('roach.position.set(largeFood.position.x,0,largeFood.position.z)');
element('#carry').onclick();assert.equal(read('carrying'),true);
const carryDistance=walkSample();
assert.ok(Math.abs(carryDistance/grownDistance-.8)<1e-9,'carrying reduces actual movement by 20%');
element('#act').onclick();assert.equal(read('flight'),0);assert.match(element('#feedback').textContent,/搬運時/);
element('#carry').onclick();assert.equal(read('carrying'),false);
element('#reset').onclick();assert.equal(read('progress.xp'),0);assert.equal(read('progress.claimed.size'),0);
const baseDistance=walkSample();assert.ok(Math.abs(grownDistance/baseDistance-1.1)<1e-9,'level 2 moves 10% farther');
element('#mood').value='chase';element('#mood').onchange();
read('human.position.set(roach.position.x+.5,0,roach.position.z)');element('#scare').onclick();assert.equal(read('progress.xp'),0);
element('#mood').value='shy';element('#mood').onchange();

element('#act').onclick();assert.match(element('#feedback').textContent,/不能飛行/);frames(3);assert.match(element('#feedback').textContent,/不能飛行/);
event('keydown',{key:'ArrowUp',code:'ArrowUp',preventDefault(){}});frames(20);event('keyup',{key:'ArrowUp'});assert.ok(read('roach.position.z')<3);assert.ok(renders>=20);
element('#type').value='fly';element('#type').onchange();element('#act').onclick();assert.equal(read('flight'),5);assert.match(element('#feedback').textContent,/起飛/);frames(20);assert.ok(read('roach.position.y')>.4);
const old=read('altitude');element('#rise').onclick();assert.ok(read('altitude')>old);element('#lower').onclick();assert.equal(read('altitude'),old);
element('#act').onclick();assert.equal(read('flight'),0);assert.match(element('#feedback').textContent,/降落/);element('#act').onclick();assert.match(element('#feedback').textContent,/冷卻/);frames(100);assert.ok(Math.abs(read('roach.position.y')-.022)<1e-9,'landing rests above the refuge pad top with clearance');
element('canvas').fire('pointerdown',{button:0,pointerId:8,clientX:0,clientY:0});element('canvas').fire('pointermove',{pointerId:8,clientX:80,clientY:20});assert.notEqual(read('yaw'),0);
element('#pad').fire('pointerdown',{pointerId:9,clientX:105,clientY:60});assert.ok(read('axis.x')>0);event('visibilitychange');assert.equal(read('axis.x'),0);assert.equal(read('lookPointer'),null);
element('#type').value='fly';element('#type').onchange();element('#act').onclick();
element('#pause').onclick();assert.equal(read('paused'),true);
const frozen=read('JSON.stringify([roach.position.x,roach.position.y,roach.position.z,human.position.x,human.position.z,hp,cool,flight,score])');
const pausedControls=read('JSON.stringify([altitude,yaw,pitch,axis,Array.from(keys),pointer,lookPointer])');
for(const id of ['#act','#rise','#lower','#left','#right']){
 element(id).onclick();
 assert.equal(read('JSON.stringify([altitude,yaw,pitch,axis,Array.from(keys),pointer,lookPointer])'),pausedControls,id+' must not change paused controls');
}
event('keydown',{key:'w',code:'KeyW'});
element('#pad').fire('pointerdown',{pointerId:21,clientX:105,clientY:60});
element('#pad').fire('pointermove',{pointerId:21,clientX:60,clientY:15});
element('canvas').fire('pointerdown',{button:0,pointerId:22,clientX:0,clientY:0});
element('canvas').fire('pointermove',{pointerId:22,clientX:80,clientY:20});
frames(40);
assert.equal(read('JSON.stringify([altitude,yaw,pitch,axis,Array.from(keys),pointer,lookPointer])'),pausedControls,'paused controls must not accumulate direction, altitude or camera changes');
assert.equal(read('JSON.stringify([roach.position.x,roach.position.y,roach.position.z,human.position.x,human.position.z,hp,cool,flight,score])'),frozen);
const resumePosition=read('JSON.stringify([roach.position.x,roach.position.z])');
element('#pause').onclick();frames(2);assert.ok(read('flight')<5);
assert.equal(read('JSON.stringify([roach.position.x,roach.position.z])'),resumePosition,'resume must not move from input pressed while paused');
event('keydown',{key:'w',code:'KeyW'});frames(4);event('keyup',{key:'w'});
assert.notEqual(read('JSON.stringify([roach.position.x,roach.position.z])'),resumePosition,'fresh input must work after resume');
document.hidden=true;event('visibilitychange');assert.equal(read('paused'),true);document.hidden=false;event('visibilitychange');assert.equal(read('paused'),true);
element('#reset').onclick();assert.equal(read('paused'),false);
element('#role').value='human';element('#role').onchange();element('#act').onclick();assert.match(element('#feedback').textContent,/距離/);read('roach.position.set(human.position.x,0,human.position.z)');element('#act').onclick();assert.equal(read('score'),1);assert.match(element('#feedback').textContent,/命中/);element('#act').onclick();assert.match(element('#feedback').textContent,/冷卻/);
element('#reset').onclick();assert.equal(read('score'),0);assert.equal(read('hp'),100);assert.equal(read('foods.length'),3);assert.equal(read('cool'),0);

// Exercise all archetypes through collection, delivery, victory and restart.
element('#role').value='roach';element('#mood').value='shy';
for(const type of ['fast','agile','fly']){
 element('#type').value=type;element('#type').onchange();
 read('roach.position.set(largeFood.position.x,0,largeFood.position.z)');
 element('#carry').onclick();assert.equal(read('carrying'),false);assert.match(element('#feedback').textContent,/力量 2/);
 read('human.position.set(roach.position.x+.5,0,roach.position.z)');
 element('#scare').onclick();
 for(let i=0;i<3;i++){read('roach.position.set(foods[0].position.x,0,foods[0].position.z)');frames(1);}
 assert.equal(read('score'),3);assert.equal(read('end'),false,'food alone must not end before large delivery');
 assert.equal(read('progress.xp'),50);
 read('roach.position.set(largeFood.position.x,0,largeFood.position.z)');
 if(type==='fly'){
  element('#act').onclick();element('#carry').onclick();assert.equal(read('carrying'),false,'cannot pick up during takeoff');
  element('#act').onclick();frames(100);
 }
 element('#carry').onclick();assert.equal(read('carrying'),true);
 element('#pause').onclick();element('#carry').onclick();assert.equal(read('carrying'),true,'pause blocks drop');
 element('#pause').onclick();
 read('roach.position.set(2,0,3)');element('#carry').onclick();assert.equal(read('carrying'),false);
 assert.equal(read('largeDelivered'),false);assert.equal(read('progress.xp'),50,'drop gives no reward');
 element('#carry').onclick();assert.equal(read('carrying'),true,'can pick up dropped food');
 read('roach.position.set(-4,0,3)');element('#carry').onclick();
 assert.equal(read('largeDelivered'),true);assert.equal(read('carrying'),false);
 assert.equal(read('progress.xp'),80);assert.equal(read('growthStats(progress.xp).level'),3);
 assert.equal(read('end'),true);
 element('#carry').onclick();frames(3);assert.equal(read('progress.xp'),80,'delivery reward once');
 element('#reset').onclick();assert.equal(read('carrying'),false);assert.equal(read('largeDelivered'),false);assert.equal(read('progress.xp'),0);
}
element('#mood').value='chase';element('#mood').onchange();
for(let i=0;i<3;i++){read('roach.position.set(foods[0].position.x,0,foods[0].position.z)');frames(1);}
assert.equal(read('progress.xp'),30,'non-shy route can upgrade without scare');
read('roach.position.set(largeFood.position.x,0,largeFood.position.z)');element('#carry').onclick();assert.equal(read('carrying'),true);
read('roach.position.set(-4,0,3)');element('#carry').onclick();
assert.equal(read('progress.xp'),60);assert.equal(read('end'),true,'no scare required to win');
element('#role').value='human';element('#role').onchange();read('roach.position.set(largeFood.position.x,0,largeFood.position.z)');element('#carry').onclick();assert.equal(read('carrying'),false,'human cannot use roach delivery');

element('#role').value='roach';element('#type').value='fast';element('#mood').value='chase';
function chaseSetup(){element('#reset').onclick();read('roach.position.set(-4,0,1)');read('human.position.set(roach.position.x+.5,0,roach.position.z)');frames(1);}
chaseSetup();assert.equal(read('chaseAttack.phase'),'windup');assert.equal(read('hp'),100);assert.equal(read('attackMarker.visible'),true);
assert.match(element('#threat').textContent,/拖鞋預警/);
const attackPosition=read('JSON.stringify(human.position)');frames(20);assert.equal(read('hp'),100);
assert.equal(read('JSON.stringify(human.position)'),attackPosition,'NPC stands still during windup');
element('#pause').onclick();const frozenAttack=read('JSON.stringify(chaseAttack)');frames(50);
assert.equal(read('JSON.stringify(chaseAttack)'),frozenAttack);assert.equal(read('hp'),100);
element('#pause').onclick();frames(18);assert.equal(read('hp'),80,'one strike after warning');frames(50);assert.equal(read('hp'),80,'recovery cannot hit again');
chaseSetup();const fixedTarget=read('JSON.stringify(chaseAttack.target)');
read('roach.position.z-=1');frames(40);assert.equal(read('hp'),100,'leaving fixed target evades');
assert.equal(read('JSON.stringify(chaseAttack.target)'),fixedTarget);
element('#type').value='fly';chaseSetup();element('#act').onclick();frames(40);
assert.ok(read('roach.position.y')>.5);assert.equal(read('hp'),100,'enough flight height avoids ground strike');
element('#type').value='fast';chaseSetup();frames(800);assert.equal(read('hp'),0);assert.equal(read('end'),true);
element('#reset').onclick();assert.equal(read('chaseAttack.phase'),'idle');assert.equal(read('attackMarker.visible'),false);assert.equal(read('hp'),100);

element('#mood').value='spray';element('#type').value='fast';
function spraySetup(){element('#reset').onclick();read('roach.position.set(-4,0,1)');read('human.position.set(roach.position.x+.5,0,roach.position.z)');frames(1);}
spraySetup();assert.equal(read('sprayAttack.phase'),'windup');assert.equal(read('sprayWarning.visible'),true);
assert.match(element('#threat').textContent,/噴藥預警/);frames(49);assert.equal(read('hp'),100);
frames(1);assert.equal(read('sprayAttack.phase'),'cloud');assert.equal(read('hp'),90);assert.equal(read('sprayCloud.visible'),true);
frames(62);assert.equal(read('hp'),90,'no repeated per-frame damage');frames(1);assert.equal(read('hp'),80);
element('#pause').onclick();const frozenSpray=read('JSON.stringify(sprayAttack)');frames(100);assert.equal(read('JSON.stringify(sprayAttack)'),frozenSpray);assert.equal(read('hp'),80);
element('#pause').onclick();frames(125);assert.equal(read('sprayAttack.phase'),'recovery');assert.equal(read('sprayCloud.visible'),false);assert.equal(read('hp'),70);
frames(100);assert.equal(read('hp'),70,'expired cloud cannot damage');
spraySetup();const sprayTarget=read('JSON.stringify(sprayAttack.target)');read('roach.position.z-=2');frames(100);
assert.equal(read('hp'),100);assert.equal(read('JSON.stringify(sprayAttack.target)'),sprayTarget,'cloud stays at warned position');
element('#type').value='fly';spraySetup();element('#act').onclick();frames(51);assert.ok(read('roach.position.y')>.5);assert.equal(read('hp'),90,'low flight is vulnerable');
for(let i=0;i<6;i++)element('#rise').onclick();frames(50);assert.ok(read('roach.position.y')>1.5);
frames(100);assert.equal(read('hp'),90,'above cloud height avoids later ticks');
element('#role').value='human';element('#role').onchange();frames(2);assert.equal(read('sprayCloud.visible'),false);assert.equal(read('sprayWarning.visible'),false);assert.equal(read('sprayAttack.phase'),'idle');
element('#role').value='roach';element('#type').value='fast';spraySetup();frames(2000);assert.equal(read('hp'),0);assert.equal(read('end'),true);
element('#reset').onclick();assert.equal(read('hp'),100);assert.equal(read('sprayAttack.phase'),'idle');assert.equal(read('sprayCloud.visible'),false);

element('#role').value='roach';element('#type').value='fast';
for(const mood of ['shy','chase','spray']){
 element('#mood').value=mood;element('#reset').onclick();
 read('human.position.set(0,0,-1.1);roach.position.set(0,0,1.1)');
 const hiddenHuman=read('JSON.stringify(human.position)');frames(150);
 assert.equal(read('humanCanSee(human.position,roach.position,cameraBoxes)'),false);
 assert.equal(read('JSON.stringify(human.position)'),hiddenHuman,'cabinet blocks NPC movement for '+mood);
 assert.equal(read('sprayAttack.phase'),'idle');assert.equal(read('chaseAttack.phase'),'idle');assert.equal(read('hp'),100);
}
function addTestScreen(){read('cameraBoxes.push({min:{x:-3.8,y:0,z:roach.position.z-.2},max:{x:-3.7,y:2,z:roach.position.z+.2}})');}
element('#mood').value='chase';chaseSetup();
addTestScreen();frames(40);assert.equal(read('hp'),100,'screen blocks an already locked ground strike');
read('cameraBoxes.pop()');
for(const mood of ['chase','spray','shy']){
 element('#mood').value=mood;element('#reset').onclick();read('roach.position.set(-4,0,1)');
 read('human.position.set(roach.position.x+.5,0,roach.position.z)');addTestScreen();frames(80);
 assert.equal(read('chaseAttack.phase'),'idle');assert.equal(read('sprayAttack.phase'),'idle');
 element('#scare').onclick();assert.equal(read('progress.xp'),0,'cannot scare through a screen');
 read('cameraBoxes.pop()');frames(1);
 if(mood==='chase')assert.equal(read('chaseAttack.phase'),'windup');
 if(mood==='spray')assert.equal(read('sprayAttack.phase'),'windup');
 if(mood==='shy'){element('#scare').onclick();assert.equal(read('progress.xp'),20,'visible scare works again');}
}
element('#role').value='human';element('#reset').onclick();
read('human.position.set(-3.5,0,3);roach.position.set(-4,0,3)');addTestScreen();
element('#act').onclick();assert.equal(read('score'),0);assert.match(element('#feedback').textContent,/家具/);
read('cameraBoxes.pop()');element('#act').onclick();assert.equal(read('score'),1);
element('#role').value='roach';element('#mood').value='spray';spraySetup();frames(50);
const cloudLifetime=read('sprayAttack.remaining');addTestScreen();frames(10);
assert.ok(read('sprayAttack.remaining')<cloudLifetime,'existing cloud keeps expiring without sight');read('cameraBoxes.pop()');

element('#role').value='roach';element('#type').value='fast';
for(const mood of ['chase','spray']){
 element('#mood').value=mood;element('#reset').onclick();
 read('human.position.set(roach.position.x+.5,0,roach.position.z)');const refugeHuman=read('JSON.stringify(human.position)');
 frames(200);assert.equal(read('hp'),100);assert.equal(read('chaseAttack.phase'),'idle');assert.equal(read('sprayAttack.phase'),'idle');
 assert.equal(read('JSON.stringify(human.position)'),refugeHuman);assert.match(element('#status').textContent,/安全區/);
}
element('#mood').value='chase';element('#reset').onclick();
read('roach.position.set(-4,0,2.35);human.position.set(-3.5,0,2.35)');frames(1);
assert.equal(read('chaseAttack.phase'),'windup');read('roach.position.z=2.5');frames(38);
assert.equal(read('hp'),100,'returning to refuge blocks a pending strike');
frames(100);assert.equal(read('chaseAttack.phase'),'idle','pending attack still recovers in refuge');
read('roach.position.z=2.35');frames(39);assert.equal(read('hp'),80,'leaving refuge restores chase damage');
element('#mood').value='spray';element('#reset').onclick();
read('roach.position.set(-4,0,2.35);human.position.set(-3.5,0,2.35)');frames(51);assert.equal(read('hp'),90);
read('roach.position.z=2.5');const cloudTimeAtEntry=read('sprayAttack.remaining');frames(63);
assert.equal(read('hp'),90,'overlapping cloud does not hurt inside refuge');assert.ok(read('sprayAttack.remaining')<cloudTimeAtEntry);
read('roach.position.z=2.35');frames(63);assert.equal(read('hp'),80,'remaining cloud hurts again outside refuge');
frames(70);assert.equal(read('sprayAttack.phase'),'recovery');
element('#type').value='fly';element('#reset').onclick();read('human.position.set(-3.5,0,3)');
element('#act').onclick();frames(70);assert.ok(read('roach.position.y')>.2);assert.equal(read('hp'),90,'flight above pad is not safe');
element('#reset').onclick();frames(1);assert.equal(read('hp'),100);assert.match(element('#status').textContent,/安全區/);

element('#role').value='human';element('#reset').onclick();assert.equal(read('huntRemaining'),120);
frames(100);assert.ok(Math.abs(read('huntRemaining')-118.4)<1e-9);assert.match(element('#status').textContent,/剩餘 119 秒/);
element('#pause').onclick();const pausedHunt=read('huntRemaining');frames(200);assert.equal(read('huntRemaining'),pausedHunt);
element('#pause').onclick();event('blur');frames(100);assert.equal(read('huntRemaining'),pausedHunt,'blur pauses human clock');
element('#pause').onclick();frames(1);assert.ok(read('huntRemaining')<pausedHunt);
element('#reset').onclick();frames(7499);assert.equal(read('end'),false,'not before 120 seconds');frames(1);
assert.equal(read('huntRemaining'),0);assert.equal(read('end'),true);assert.match(element('#status').textContent,/搜尋超時.*失敗/);
const lostScore=read('score'),lostPositions=read('JSON.stringify([human.position,roach.position])');
element('#act').onclick();event('keydown',{key:'w',code:'KeyW'});frames(10);event('keyup',{key:'w'});
assert.equal(read('score'),lostScore);assert.equal(read('JSON.stringify([human.position,roach.position])'),lostPositions,'timeout freezes actors');
element('#reset').onclick();assert.equal(read('end'),false);assert.equal(read('huntRemaining'),120);
for(let i=0;i<3;i++){
 read('roach.position.set(human.position.x,0,human.position.z)');element('#act').onclick();
 if(i<2)frames(63);
}
assert.equal(read('score'),3);assert.equal(read('end'),true);
const wonTime=read('huntRemaining');frames(8000);assert.equal(read('huntRemaining'),wonTime);assert.match(element('#status').textContent,/任務完成/);
element('#role').value='roach';element('#role').onchange();frames(100);assert.equal(read('huntRemaining'),120,'roach mode has no human time limit');
element('#role').value='human';element('#role').onchange();assert.equal(read('huntRemaining'),120);assert.equal(read('score'),0);

function slowFrame(ms){now+=ms;scheduled(now);}
element('#reset').onclick();
for(let i=0;i<1199;i++)slowFrame(100);
assert.ok(Math.abs(read('huntRemaining')-.1)<1e-8);assert.equal(read('end'),false);
slowFrame(100);assert.equal(read('huntRemaining'),0);assert.equal(read('end'),true,'10 FPS still expires at 120 real seconds');
element('#reset').onclick();const stalledPosition=read('JSON.stringify([human.position,roach.position])');
slowFrame(121000);assert.equal(read('end'),true);assert.equal(read('JSON.stringify([human.position,roach.position])'),stalledPosition,'long active stall expires before actor update');
element('#reset').onclick();now+=20;element('#pause').onclick();
assert.ok(Math.abs(read('huntRemaining')-119.98)<1e-8,'pause accounts for active time since previous frame');
const exactPausedTime=read('huntRemaining');now+=60000;element('#pause').onclick();slowFrame(100);
assert.ok(Math.abs(read('huntRemaining')-(exactPausedTime-.1))<1e-8,'paused minute excluded even without frames');
element('#reset').onclick();now+=120000;
read('roach.position.set(human.position.x,0,human.position.z)');element('#act').onclick();
assert.equal(read('score'),0);assert.equal(read('end'),true,'cannot score after deadline before next render');
now+=5000;element('#reset').onclick();slowFrame(100);assert.ok(Math.abs(read('huntRemaining')-119.9)<1e-8,'reset starts a new clock');
read('syncActiveTime(activeLast-50)');slowFrame(100);assert.ok(Math.abs(read('huntRemaining')-119.8)<1e-8,'older frame timestamp cannot rewind clock');


// Held altitude input: actual page handlers and frame loop, using DOM/Three substitutes.
function startFlight(){
 element('#role').value='roach';element('#type').value='fly';element('#mood').value='shy';
 element('#reset').onclick();element('#act').onclick();
}
function holdAltitude(id,pointerId){element(id).fire('pointerdown',{pointerId,preventDefault(){}})}
startFlight();holdAltitude('#rise',31);frames(30);
assert.ok(Math.abs(read('altitude')-1.28)<1e-8,'held rise integrates 1 unit per second');
assert.ok(read('roach.position.y')>.8,'render loop follows raised target');
element('#rise').fire('pointerup',{pointerId:31});const releasedHeight=read('altitude');
element('#rise').onclick({detail:1});frames(10);assert.equal(read('altitude'),releasedHeight,'release and synthesized pointer click do not add height');
holdAltitude('#rise',32);holdAltitude('#lower',33);frames(10);assert.equal(read('altitude'),releasedHeight,'opposing holds cancel');
element('#rise').fire('pointercancel',{pointerId:32});frames(10);assert.ok(read('altitude')<releasedHeight);
element('#lower').fire('lostpointercapture',{pointerId:33});const cancelledHeight=read('altitude');
frames(10);assert.equal(read('altitude'),cancelledHeight,'lost capture stops lowering');
startFlight();holdAltitude('#rise',34);frames(100);assert.equal(read('altitude'),2.2,'upper limit');
element('#rise').fire('pointerup',{pointerId:34});holdAltitude('#lower',35);frames(125);assert.equal(read('altitude'),.25,'lower limit');
element('#lower').fire('pointerup',{pointerId:35});
startFlight();event('keydown',{key:'q',code:'KeyQ'});frames(20);event('keyup',{key:'q'});
assert.ok(Math.abs(read('altitude')-1.12)<1e-8,'Q raises continuously');
event('keydown',{key:'z',code:'KeyZ'});frames(10);event('keyup',{key:'z'});
assert.ok(Math.abs(read('altitude')-.96)<1e-8,'Z lowers continuously');
element('#rise').onclick({detail:0});assert.ok(Math.abs(read('altitude')-1.21)<1e-8,'accessible click keeps discrete step');
startFlight();holdAltitude('#rise',36);
element('#pad').fire('pointerdown',{pointerId:37,clientX:90,clientY:30});
element('canvas').fire('pointerdown',{pointerId:38,button:0,clientX:80,clientY:80});
element('canvas').fire('pointermove',{pointerId:38,clientX:100,clientY:85});
const heldPosition=read('JSON.stringify(roach.position)');frames(10);
assert.ok(read('altitude')>.8);assert.notEqual(read('JSON.stringify(roach.position)'),heldPosition);
assert.equal(read('pointer'),37);assert.equal(read('lookPointer'),38,'three independent pointers coexist');
for(const clearEvent of ['pause','blur','resize','reset']){
 startFlight();holdAltitude('#rise',39);
 if(clearEvent==='pause')element('#pause').onclick();
 else if(clearEvent==='reset')element('#reset').onclick();
 else event(clearEvent);
 assert.equal(read('altitudeHolds.size'),0,clearEvent+' clears held altitude');
 if(read('paused'))element('#pause').onclick();
 const clearedHeight=read('altitude');frames(5);assert.equal(read('altitude'),clearedHeight);
}
startFlight();holdAltitude('#rise',40);read('flight=.001');frames(1);
assert.equal(read('altitudeHolds.size'),0,'flight expiry clears holds');
element('#reset').onclick();holdAltitude('#rise',41);assert.equal(read('altitudeHolds.size'),0,'grounded pointer hold is rejected');
element('#act').onclick();frames(5);assert.equal(read('altitude'),.8,'grounded hold does not queue ascent');
console.log('PASS: held rise/lower, Q/Z, bounds, opposing holds, accessible click, release/cancel/capture loss, concurrent movement/look, pause/blur/resize/reset/flight expiry. Simulated handlers only.');


// Focused UI controls retain native keys; game keyup still releases stale input.
function uiTarget(tag='summary'){return {closest(selector){assert.ok(selector.split(',').includes(tag));return this}}}
element('#role').value='roach';element('#type').value='fly';element('#reset').onclick();
for(const label of ['summary','select','button','a','input','textarea','nested icon']){
 const target=uiTarget(label==='nested icon'?'button':label);let prevented=false;
 for(const [key,code] of [[' ','Space'],['ArrowUp','ArrowUp'],['e','KeyE'],['f','KeyF'],['q','KeyQ']]){
  event('keydown',{target,key,code,preventDefault(){prevented=true}});
 }
 assert.equal(prevented,false,label+' native key defaults are retained');
 assert.equal(read('flight'),0);assert.equal(read('keys.size'),0);
}
event('keydown',{target:{isContentEditable:true},key:' ',code:'Space',preventDefault(){throw Error('editable default cancelled')}});
assert.equal(read('flight'),0);
for(const modifier of ['ctrlKey','metaKey','altKey','isComposing']){
 event('keydown',{key:' ',code:'Space',[modifier]:true,preventDefault(){throw Error('shortcut intercepted')}});
 assert.equal(read('flight'),0);
}
event('keydown',{key:'w',code:'KeyW'});assert.equal(read('keys.has("w")'),true);
event('focusin',{target:uiTarget()});assert.equal(read('keys.size'),0,'focusing UI stops held keyboard movement');
event('keydown',{key:'w',code:'KeyW'});event('keyup',{target:uiTarget(),key:'w'});
assert.equal(read('keys.size'),0,'keyup releases even over controls');
element('#pad').fire('pointerdown',{pointerId:91,clientX:90,clientY:30});
event('focusin',{target:uiTarget()});assert.equal(read('pointer'),91,'button focus preserves simultaneous touch joystick');
element('#pad').fire('pointerup',{pointerId:91});
const canvas=element('canvas');assert.equal(canvas.tabIndex,0);
canvas.fire('pointerdown',{pointerId:92,button:0,clientX:60,clientY:60});
assert.equal(canvas.focused,true);assert.equal(canvas.focusOptions.preventScroll,true);
canvas.fire('pointerup',{pointerId:92});
let gameSpacePrevented=false;
event('keydown',{target:canvas,key:' ',code:'Space',preventDefault(){gameSpacePrevented=true}});
assert.equal(read('flight'),5,'canvas Space still takes off');assert.equal(gameSpacePrevented,true);
event('keyup',{key:' '});
console.log('PASS: focused control/editable/default key isolation, modified shortcuts, focus release, keyup, concurrent touch preservation and canvas focus/game keys. Simulated events, not native browser activation.');


function cameraRadius(actor,anchorHeight){
 return read('Math.hypot(cam.position.x-'+actor+'.position.x,cam.position.y-'+actor+'.position.y-'+anchorHeight+',cam.position.z-'+actor+'.position.z)');
}
element('#role').value='roach';element('#reset').onclick();
read('roach.position.set(-4,0,0);human.position.set(3,0,0);yaw=0;pitch=.4');
element('#camera-distance').value='standard';frames(1);
const standardRoachRadius=cameraRadius('roach',.25);
element('#camera-distance').value='wide';const beforeCameraSwitch=read('JSON.stringify([hp,score,progress.xp,flight,roach.position])');
frames(1);assert.ok(Math.abs(cameraRadius('roach',.25)/standardRoachRadius-1.5)<1e-9);
assert.equal(read('JSON.stringify([hp,score,progress.xp,flight,roach.position])'),beforeCameraSwitch,'camera choice does not reset game or move actor');
assert.ok(read('cam.position.y')>.25+Math.sin(.4)*standardRoachRadius,'wide distance also lifts camera at same pitch');
read('cameraBoxes.push({min:{x:-4.2,y:0,z:.8},max:{x:-3.8,y:3,z:.9}})');
frames(1);assert.ok(cameraRadius('roach',.25)<1,'wide camera still stops before furniture');
read('cameraBoxes.pop()');frames(1);
element('#pause').onclick();const cameraPausedState=read('JSON.stringify([hp,score,flight,roach.position])');
element('#camera-distance').value='standard';frames(1);
assert.ok(Math.abs(cameraRadius('roach',.25)-standardRoachRadius)<1e-9);
assert.equal(read('JSON.stringify([hp,score,flight,roach.position])'),cameraPausedState,'camera may change during pause without advancing gameplay');
element('#camera-distance').value='wide';element('#reset').onclick();
assert.equal(element('#camera-distance').value,'wide','restart preserves view preference');
element('#role').value='human';element('#role').onchange();read('human.position.set(3,0,0);yaw=0;pitch=.4');
frames(1);assert.ok(Math.abs(cameraRadius('human',1.2)-4.5)<1e-9,'human mode uses own wide radius and height');
element('#camera-distance').value='standard';frames(1);assert.ok(Math.abs(cameraRadius('human',1.2)-3)<1e-9);
console.log('PASS: camera distance modes, unchanged gameplay, raised wide view, obstruction limit, pause, restart preference and human camera. Math/DOM substitutes, no visual verification.');


read('globalThis.testHumanModel=human;globalThis.testHumanParts=human.children.slice()');
for(const personality of ['shy','chase','spray']){
 element('#role').value='roach';element('#mood').value=personality;element('#reset').onclick();
 assert.equal(read('humanProfile.appearanceId'),'procedural-human-v1');
 assert.equal(read('humanProfile.personalityId'),personality);
 assert.equal(read('humanProfile.controller'),'ai');
 assert.equal(read('Object.isFrozen(humanProfile)'),true);
 assert.equal(read('human===globalThis.testHumanModel&&human.children.every((part,i)=>part===globalThis.testHumanParts[i])'),true,'same model and mesh parts for every personality');
 read('roach.position.set(-4,0,1);human.position.set(-4,0,1.6)');
 const beforeReaction=read('human.position.z');frames(1);
 if(personality==='shy')assert.ok(read('human.position.z')>beforeReaction,'shy model flees');
 if(personality==='chase')assert.equal(read('chaseAttack.phase'),'windup','same model prepares chase strike');
 if(personality==='spray')assert.equal(read('sprayAttack.phase'),'windup','same model prepares spray');
 element('#role').value='human';element('#role').onchange();
 assert.equal(read('humanProfile.controller'),'player');
 assert.equal(read('humanProfile.personalityId'),personality);
 read('human.position.set(-4,0,1.6);roach.position.set(-4,0,1)');
 const controlledHuman=read('JSON.stringify(human.position)');frames(30);
 assert.equal(read('JSON.stringify(human.position)'),controlledHuman,'player human does not flee, chase or spray autonomously');
 assert.equal(read('chaseAttack.phase'),'idle');assert.equal(read('sprayAttack.phase'),'idle');
 assert.equal(read('human===globalThis.testHumanModel'),true);
}
assert.throws(()=>read("createHumanProfile({appearanceId:'missing'})"),/Unknown human appearance/);
assert.throws(()=>read("createHumanProfile({personalityId:'missing'})"),/Unknown human personality/);
assert.throws(()=>read("createHumanProfile({controller:'missing'})"),/Unknown human controller/);
console.log('PASS: independent human profile IDs, same model/parts across three reactions, AI ownership, player control isolation and invalid configuration rejection. DOM/Three substitutes.');


function fearScenario(personality='shy'){
 element('#role').value='human';element('#mood').value=personality;element('#reset').onclick();
 read('human.position.set(-4,0,1.6);roach.position.set(-4,0,1)');
}
const measuredFear={};
for(const personality of ['shy','chase','spray']){
 fearScenario(personality);const humanBeforeFear=read('JSON.stringify(human.position)');frames(20);
 measuredFear[personality]=read('humanFear');
 assert.equal(read('JSON.stringify(human.position)'),humanBeforeFear,'fear never forces player movement');
 assert.equal(element('#fear-panel').hidden,false);
 assert.equal(element('#fear-meter').value,read('humanFear'));
}
assert.ok(measuredFear.shy>measuredFear.spray&&measuredFear.spray>measuredFear.chase,'personalities have different accumulation rates');
fearScenario();frames(20);const nearbyFear=read('humanFear');
read('roach.position.set(4,0,3)');frames(10);assert.ok(read('humanFear')<nearbyFear,'distance restores composure');
read('human.position.set(-4,0,1.6);roach.position.set(-4,0,1);cameraBoxes.push({min:{x:-4.2,y:0,z:1.2},max:{x:-3.8,y:2,z:1.3}})');
const screenedFear=read('humanFear');frames(10);assert.ok(read('humanFear')<screenedFear,'furniture blocks fear trigger');
read('cameraBoxes.pop()');
element('#pause').onclick();const pausedFear=read('humanFear');frames(20);assert.equal(read('humanFear'),pausedFear);
element('#pause').onclick();event('blur');frames(20);assert.equal(read('humanFear'),pausedFear,'blur freezes fear');
element('#pause').onclick();read('end=true');frames(20);assert.equal(read('humanFear'),pausedFear,'ended game freezes fear');
fearScenario();read('humanFear=80');frames(1);assert.match(element('#fear-label').textContent,/緊張/);
const highFearZ=read('human.position.z');event('keydown',{key:'w',code:'KeyW'});frames(5);event('keyup',{key:'w'});
assert.notEqual(read('human.position.z'),highFearZ,'high fear preserves movement input');
read('roach.position.set(human.position.x,0,human.position.z)');element('#act').onclick();
assert.equal(read('score'),1,'high fear preserves player action');
element('#reset').onclick();assert.equal(read('humanFear'),0);
element('#role').value='roach';element('#role').onchange();frames(1);
assert.equal(read('humanFear'),0);assert.equal(element('#fear-panel').hidden,true);
assert.equal(read("stepHumanFear(99,'shy',true,1)"),100);
assert.equal(read("stepHumanFear(1,'shy',false,1)"),0);
assert.throws(()=>read("stepHumanFear(0,'missing',true,1)"),/Unknown/);
assert.throws(()=>read("stepHumanFear(0,'shy',true,-1)"),/Invalid/);
const fearAtFps=fps=>read("(()=>{let fear=0;for(let i=0;i<"+fps+";i++)fear=stepHumanFear(fear,'shy',true,1/"+fps+");return fear})()");
assert.ok(Math.abs(fearAtFps(30)-fearAtFps(60))<1e-9);
console.log('PASS: player fear personality rates, distance/sight recovery, pause/blur/end freeze, UI state, retained movement/action, reset/role hiding, bounds and time-step consistency. DOM/Three substitutes.');


function humanPose(){return read('JSON.stringify([humanWalkPhase,humanRig.legs.map(j=>j.rotation.x),humanRig.arms.map(j=>j.rotation.x)])')}
element('#role').value='human';element('#reset').onclick();
read('human.position.set(-4,0,0);roach.position.set(4,0,3)');
assert.equal(read('humanWalkPhase'),0);frames(1);assert.equal(read('humanRig.legs[0].rotation.x'),0);
event('keydown',{key:'w',code:'KeyW'});frames(10);
assert.notEqual(read('humanRig.legs[0].rotation.x'),0,'moving player animates legs');
assert.equal(read('humanRig.legs[0].rotation.x+humanRig.legs[1].rotation.x'),0,'legs alternate');
assert.ok(read('humanRig.legs[0].rotation.x*humanRig.arms[0].rotation.x')<0,'arm counters same-side leg');
const walkingPose=humanPose();element('#pause').onclick();frames(20);assert.equal(humanPose(),walkingPose,'pause freezes pose');
element('#pause').onclick();frames(1);assert.equal(read('humanWalkPhase'),0,'released inputs return to standing');
event('keydown',{key:'w',code:'KeyW'});frames(2);event('keyup',{key:'w'});read('end=true');
const endedPose=humanPose();frames(10);assert.equal(humanPose(),endedPose,'ended game freezes pose');
element('#reset').onclick();assert.equal(read('humanWalkPhase'),0);assert.equal(read('human.rotation.y'),0);
read('human.position.set(-4,0,-2);roach.position.set(4,0,3)');
const blockedZ=read('human.position.z');event('keydown',{key:'w',code:'KeyW'});frames(10);event('keyup',{key:'w'});
assert.equal(read('human.position.z'),blockedZ);assert.equal(read('humanWalkPhase'),0,'blocked input does not walk in place');
element('#role').value='roach';element('#mood').value='shy';element('#reset').onclick();
read('human.position.set(-4,0,1.6);roach.position.set(-4,0,1)');frames(1);
assert.ok(read('humanWalkPhase')>0,'fleeing NPC uses same walking rig');
assert.ok(read('-Math.cos(human.rotation.y)')>.99,'fleeing NPC faces actual direction');
element('#mood').value='chase';element('#mood').onchange();
read('human.position.set(-4,0,1.6);roach.position.set(-4,0,1)');frames(1);
assert.equal(read('chaseAttack.phase'),'windup');frames(1);assert.equal(read('humanWalkPhase'),0,'stopped attack windup stands still');
read('updateHumanWalk(0);updateHumanWalk(.2)');const oneStepPose=humanPose();
read('updateHumanWalk(0);for(let i=0;i<10;i++)updateHumanWalk(.02)');
assert.ok(Math.abs(read('humanWalkPhase')-1.6)<1e-9,'walk cycle depends on travelled distance');
assert.ok(Math.abs(JSON.parse(humanPose())[1][0]-JSON.parse(oneStepPose)[1][0])<1e-9,'equal distance yields same pose');
element('#reset').onclick();
console.log('PASS: articulated human walk, opposing limbs, stationary/blocked idle, player and AI movement, AI facing, pause/end freeze, windup stop, reset and distance-based phase. Transform checks only; no animation rendering.');


element('#role').value='roach';element('#type').value='fast';element('#mood').value='chase';
chaseSetup();assert.equal(read('humanRig.slipper.visible'),true);
assert.equal(read('humanRig.slipper.children.length'),2,'placeholder sole and strap attached to hand');
frames(26);const raisedArm=read('humanRig.arms[1].rotation.x');assert.ok(raisedArm<-1.9,'arm raises during warning');
assert.equal(read('hp'),100,'raising arm does not damage early');
element('#pause').onclick();const pausedSwing=read('humanRig.arms[1].rotation.x');frames(30);
assert.equal(read('humanRig.arms[1].rotation.x'),pausedSwing,'paused windup pose freezes');
element('#pause').onclick();frames(10);
assert.ok(read('humanRig.arms[1].rotation.x')>raisedArm,'arm swings forward near end of warning');
assert.equal(read('hp'),100);frames(2);
assert.equal(read('chaseAttack.phase'),'recovery');assert.equal(read('hp'),80);
assert.ok(read('humanRig.arms[1].rotation.x')>1&&read('humanRig.arms[1].rotation.x')<=1.2,'impact gesture advances into recovery by actual elapsed overshoot');
frames(20);assert.ok(Math.abs(read('humanRig.arms[1].rotation.x'))<=.45*.65,'arm returns to walking after recovery gesture');
assert.equal(read('hp'),80,'gesture adds no extra hit');
chaseSetup();read('roach.position.z-=1');frames(38);
assert.equal(read('hp'),100,'visible swing still misses an evaded fixed target');
assert.ok(read('humanRig.arms[1].rotation.x')>1&&read('humanRig.arms[1].rotation.x')<=1.2);
element('#reset').onclick();assert.equal(read('humanRig.arms[1].rotation.x'),0,'restart clears gesture');
element('#mood').value='shy';element('#mood').onchange();frames(1);assert.equal(read('humanRig.slipper.visible'),false);
element('#mood').value='spray';element('#mood').onchange();frames(1);assert.equal(read('humanRig.slipper.visible'),false);
element('#mood').value='chase';element('#role').value='human';element('#role').onchange();frames(1);
assert.equal(read('humanRig.slipper.visible'),false,'player human is not given NPC chase gesture');
assert.equal(read('humanRig.arms[1].rotation.x'),0);
console.log('PASS: chase slipper prop, raised warning/forward swing/return, pause, existing strike timing, single damage, evade, restart and personality/controller visibility. Transform substitutes; no rendered animation or prop collision test.');


startFlight();read('roach.position.set(0,0,2.3);altitude=2.2');frames(100);
assert.ok(Math.abs(read('roach.position.y')-.71)<1e-9,'rising under real kitchen tabletop stops below underside');
assert.equal(read('flight')>0,true);
element('#pause').onclick();const underTableY=read('roach.position.y');frames(30);assert.equal(read('roach.position.y'),underTableY);
element('#pause').onclick();
read('roach.position.set(0,1.8,2.3);flight=0');frames(80);
assert.ok(Math.abs(read('roach.position.y')-1.01)<1e-9,'descent lands on real tabletop');
frames(10);assert.ok(Math.abs(read('roach.position.y')-1.01)<1e-9,'table landing remains stable');
read('yaw=0;roach.rotation.y=-Math.PI/2');event('keydown',{key:'d',code:'KeyD'});frames(150);event('keyup',{key:'d'});
assert.ok(read('roach.position.x')>1.12);assert.ok(read('roach.position.y')<.1,'moving beyond tabletop edge permits descent');
element('#reset').onclick();assert.equal(read('roach.position.y'),0);
const slab={min:{x:-1,y:.9,z:-1},max:{x:1,y:1,z:1}};
const highSlab={min:{x:-1,y:3,z:-1},max:{x:1,y:3.2,z:1}};
function verticalSample(y,next,boxes=[slab],x=0){return read('resolveRoachHeight('+JSON.stringify({x,y,z:0})+','+next+','+JSON.stringify(boxes)+')')}
assert.ok(Math.abs(verticalSample(0,10)-.71)<1e-9,'large ascent cannot tunnel through thin slab');
assert.ok(Math.abs(verticalSample(2,-10)-1.01)<1e-9,'large descent cannot tunnel through thin slab');
assert.equal(verticalSample(0,2,[],0),2);assert.equal(verticalSample(0,-2,[]),0);
assert.equal(verticalSample(0,2,[slab],1.13),2,'outside horizontal footprint is clear');
assert.ok(Math.abs(verticalSample(0,2,[slab],1.11)-.71)<1e-9,'body edge overlap blocks rise');
assert.equal(verticalSample(0,.2),.2,'short ascent before ceiling is unchanged');
assert.ok(Math.abs(verticalSample(4,0,[slab,highSlab])-3.21)<1e-9,'nearest support wins');
assert.equal(verticalSample(4,0,[slab,highSlab]),verticalSample(4,0,[highSlab,slab]),'collision order independent');
console.log('PASS: real tabletop underside/landing/support/edge descent, pause/reset, swept large vertical steps, body footprint, nearest support and box order. Math/DOM substitutes; vertical cases only, pre-existing overlap unresolved.');


element('#role').value='roach';element('#type').value='fly';element('#mood').value='shy';element('#reset').onclick();
read('roach.position.set(-4,0,-1.5);yaw=0;roach.rotation.y=0');
event('keydown',{key:'w',code:'KeyW'});frames(60);event('keyup',{key:'w'});
assert.ok(Math.abs(read('roach.position.z')+2.17)<1e-9,'grounded body stops at real cabinet front');
event('keydown',{key:'s',code:'KeyS'});frames(40);event('keyup',{key:'s'});
element('#act').onclick();event('keydown',{key:'q',code:'KeyQ'});frames(100);event('keyup',{key:'q'});
assert.ok(read('roach.position.y')>1.2,'actual held-rise input clears cabinet');
event('keydown',{key:'w',code:'KeyW'});frames(100);event('keyup',{key:'w'});
assert.ok(read('roach.position.z')<-2.9,'same movement input passes above cabinet');
element('#act').onclick();frames(70);
assert.ok(Math.abs(read('roach.position.y')-1.19)<1e-9,'cabinet crossing can end on countertop');
read('roach.position.set(-1.5,0,2.3);move(roach.position,3,0)');
assert.ok(Math.abs(read('roach.position.x')-1.5)<1e-9,'ground body can pass under clear tabletop span');
read('roach.position.set(-1.5,0,1.8);move(roach.position,3,0)');
assert.ok(Math.abs(read('roach.position.x')+.97)<1e-9,'thin real table leg blocks horizontal body sweep');
read('roach.position.set(-1.5,.9,2.3);move(roach.position,3,0)');
assert.ok(Math.abs(read('roach.position.x')+1.13)<1e-9,'tabletop side blocks at matching body height');
const thinWall={min:{x:1,y:0,z:-1},max:{x:1.1,y:2,z:1}};
const fartherWall={min:{x:3,y:0,z:-1},max:{x:3.1,y:2,z:1}};
function horizontalSample(position,dx,dz,boxes){return JSON.parse(read('JSON.stringify(moveRoachHorizontal('+JSON.stringify(position)+','+dx+','+dz+','+JSON.stringify(boxes)+'))'))}
const forwardWall=horizontalSample({x:0,y:0,z:0},10,0,[thinWall]);
assert.ok(Math.abs(forwardWall.x-.87)<1e-9,'large step cannot tunnel through thin wall');
assert.ok(Math.abs(horizontalSample({x:2,y:0,z:0},-10,0,[thinWall]).x-1.23)<1e-9,'negative sweep blocks too');
const slide=horizontalSample({x:0,y:0,z:0},2,.5,[thinWall]);
assert.ok(Math.abs(slide.x-.87)<1e-9);assert.equal(slide.z,.5,'blocked axis can slide along other axis');
assert.equal(horizontalSample({x:0,y:2.1,z:0},2,0,[thinWall]).x,2,'above wall is clear');
assert.deepEqual(horizontalSample({x:0,y:0,z:0},10,10,[]),{x:5.7,z:4.7},'room boundaries persist at all heights');
assert.deepEqual(horizontalSample({x:0,y:0,z:0},10,0,[thinWall,fartherWall]),horizontalSample({x:0,y:0,z:0},10,0,[fartherWall,thinWall]));
element('#reset').onclick();
console.log('PASS: input-driven cabinet block/rise/cross/landing, table underside/side/legs, large signed steps, sliding, height clearance, room bounds and collider order. Simulated page, not WebGL or device validation.');


element('#role').value='human';element('#reset').onclick();
read('human.position.set(-1.6,0,2.3);roach.position.set(4,0,3);yaw=0;human.rotation.y=-Math.PI/2');
event('keydown',{key:'d',code:'KeyD'});frames(50);event('keyup',{key:'d'});
assert.ok(Math.abs(read('human.position.x')+1.25)<1e-9,'player human cannot enter clear space under tabletop');
frames(2);assert.equal(read('humanWalkPhase'),0,'blocked player returns to standing');
element('#role').value='roach';element('#type').value='fast';element('#mood').value='shy';element('#reset').onclick();
read('roach.position.set(-1.6,0,2.3);yaw=0;roach.rotation.y=-Math.PI/2');
event('keydown',{key:'d',code:'KeyD'});frames(150);event('keyup',{key:'d'});
assert.ok(read('roach.position.x')>1.25,'same table retains ground roach route beneath it');
element('#reset').onclick();read('human.position.set(-1.6,0,2.3);roach.position.set(-2.2,0,2.3)');frames(100);
assert.ok(Math.abs(read('human.position.x')+1.25)<1e-9,'AI human obeys same tabletop barrier');
assert.ok(Math.abs(read('human.position.z')-2.3)>.1,'blocked shy AI moves along tabletop edge');
assert.ok(read('humanWalkPhase')>0,'moving shy AI retains distance-based walk');
function humanHorizontalSample(position,dx,dz,boxes){return JSON.parse(read('JSON.stringify(moveHumanHorizontal('+JSON.stringify(position)+','+dx+','+dz+','+JSON.stringify(boxes)+'))'))}
assert.ok(Math.abs(humanHorizontalSample({x:0,y:0,z:0},10,0,[thinWall]).x-.75)<1e-9,'human uses larger body clearance');
assert.ok(Math.abs(humanHorizontalSample({x:2,y:0,z:0},-10,0,[thinWall]).x-1.35)<1e-9,'human signed sweep blocks thin wall');
const humanSlide=humanHorizontalSample({x:0,y:0,z:0},2,.5,[thinWall]);
assert.ok(Math.abs(humanSlide.x-.75)<1e-9);assert.equal(humanSlide.z,.5);
const lowBeam={min:{x:1,y:1.8,z:-1},max:{x:1.2,y:2,z:1}};
assert.ok(humanHorizontalSample({x:0,y:0,z:0},2,0,[lowBeam]).x<1,'head clearance blocks low overhead beam');
assert.equal(horizontalSample({x:0,y:0,z:0},2,0,[lowBeam]).x,2,'same overhead beam clears roach body');
element('#role').value='human';element('#reset').onclick();assert.equal(read('human.position.x'),3);assert.equal(read('human.position.z'),2);
console.log('PASS: input-driven human tabletop barrier and roach under-table route, AI collision/side escape, larger body clearance, signed sweep, slide, low beam and restart. DOM/Three substitutes, no human physical simulation or real-device validation.');


element('#role').value='human';element('#reset').onclick();
read('human.position.set(4.5,0,0);roach.position.set(5.7,0,0)');
const initialWallDistance=read('dist(roach.position,human.position)');frames(100);
assert.ok(Math.abs(read('roach.position.z'))>.3,'AI roach cannot stay stuck fleeing straight into room wall');
assert.ok(read('roach.position.x')<=5.7+1e-9);
assert.ok(read('dist(roach.position,human.position)')>initialWallDistance,'side route increases separation');
assert.ok(Math.abs(read('-Math.cos(roach.rotation.y)'))>.9,'AI faces sideward travel');
element('#pause').onclick();const frozenEscape=read('JSON.stringify(roach.position)');frames(30);
assert.equal(read('JSON.stringify(roach.position)'),frozenEscape);
element('#pause').onclick();read('end=true');frames(30);
assert.equal(read('JSON.stringify(roach.position)'),frozenEscape,'end freezes escape');
element('#reset').onclick();read('human.position.set(-4,0,0);roach.position.set(4,0,3)');
const distantRoach=read('JSON.stringify(roach.position)');frames(30);assert.equal(read('JSON.stringify(roach.position)'),distantRoach,'no escape beyond detection radius');
function escapeSample(position,threat,distance,boxes=[]){return JSON.parse(read('JSON.stringify(stepRoachEscape('+JSON.stringify(position)+','+JSON.stringify(threat)+','+distance+','+JSON.stringify(boxes)+'))'))}
const sideEscape=escapeSample({x:.87,y:0,z:0},{x:-.3,z:0},.1,[thinWall]);
assert.ok(Math.abs(sideEscape.x-.87)<1e-9);assert.ok(Math.abs(sideEscape.z)>.09,'blocked furniture permits tangent escape');
assert.ok(Math.hypot(sideEscape.x+.3,sideEscape.z)>1.17);
assert.ok(Math.hypot(sideEscape.x-.87,sideEscape.z)<=.1+1e-9,'fallback cannot boost speed');
const freeEscape=escapeSample({x:0,y:0,z:0},{x:-1,z:0},.1);
assert.ok(Math.abs(freeEscape.x-.1)<1e-9);assert.equal(freeEscape.z,0,'clear route remains straight');
assert.deepEqual(escapeSample({x:5.7,y:0,z:4.7},{x:4.7,z:3.7},.1),{x:5.7,z:4.7},'dead corner does not move toward threat or leave room');
assert.deepEqual(escapeSample({x:0,y:0,z:0},{x:0,z:0},.1),{x:0,z:0},'coincident positions remain finite');
assert.deepEqual(escapeSample({x:0,y:0,z:0},{x:-1,z:0},0),{x:0,z:0});
element('#reset').onclick();assert.equal(read('roach.position.x'),-4);assert.equal(read('roach.position.z'),3);
console.log('PASS: AI side escape at room wall, furniture tangent steering, separation/speed limits, unchanged clear path, facing, pause/end, detection range, corner limit and restart. Local steering only; DOM/Three substitutes.');


element('#role').value='roach';element('#type').value='fast';element('#mood').value='shy';element('#reset').onclick();
read('human.position.set(5.7,0,0);roach.position.set(4.5,0,0)');
const shyWallDistance=read('dist(human.position,roach.position)');frames(100);
assert.ok(Math.abs(read('human.position.z'))>.3,'shy NPC escapes sideways instead of remaining against wall');
assert.ok(read('dist(human.position,roach.position)')>shyWallDistance);
assert.ok(Math.abs(read('Math.cos(human.rotation.y)'))>.9,'human faces actual sideward travel');
const shyFrozen=read('JSON.stringify(human.position)');element('#pause').onclick();frames(20);
assert.equal(read('JSON.stringify(human.position)'),shyFrozen);element('#pause').onclick();read('end=true');frames(20);
assert.equal(read('JSON.stringify(human.position)'),shyFrozen);
element('#reset').onclick();read('human.position.set(5.7,0,0);roach.position.set(0,0,0)');
const shyDistant=read('JSON.stringify(human.position)');frames(20);assert.equal(read('JSON.stringify(human.position)'),shyDistant,'detection range unchanged');
element('#role').value='human';element('#reset').onclick();read('human.position.set(5.7,0,0);roach.position.set(4.5,0,0)');
const ownedHuman=read('JSON.stringify(human.position)');frames(20);assert.equal(read('JSON.stringify(human.position)'),ownedHuman,'player human is never forced to flee');
function humanEscapeSample(position,threat,distance,boxes=[]){return JSON.parse(read('JSON.stringify(stepHumanEscape('+JSON.stringify(position)+','+JSON.stringify(threat)+','+distance+','+JSON.stringify(boxes)+'))'))}
const humanTangent=humanEscapeSample({x:.75,y:0,z:0},{x:-.5,z:0},.1,[thinWall]);
assert.ok(Math.abs(humanTangent.x-.75)<1e-9,'human body stays outside wall');
assert.ok(Math.abs(humanTangent.z)>.09,'human finds tangent escape');
assert.ok(Math.hypot(humanTangent.x-.75,humanTangent.z)<=.1+1e-9,'fallback never boosts speed');
assert.ok(Math.hypot(humanTangent.x+.5,humanTangent.z)>1.25,'escape increases separation');
assert.deepEqual(humanEscapeSample({x:0,y:0,z:0},{x:-1,z:0},.1),{x:.1,z:0},'free route unchanged');
assert.deepEqual(humanEscapeSample({x:5.7,y:0,z:4.7},{x:4.7,z:3.7},.1),{x:5.7,z:4.7},'dead corner remains in bounds');
assert.deepEqual(humanEscapeSample({x:0,y:0,z:0},{x:0,z:0},.1),{x:0,z:0},'coincident origin stays finite');
assert.deepEqual(humanEscapeSample({x:0,y:0,z:0},{x:-1,z:0},0),{x:0,z:0});
const beamEscape=humanEscapeSample({x:.75,y:0,z:0},{x:-.5,z:0},.1,[lowBeam]);
assert.ok(Math.abs(beamEscape.x-.75)<1e-9,'escape uses human head clearance');
assert.ok(Math.abs(beamEscape.z)>.09);
element('#reset').onclick();assert.equal(read('human.position.x'),3);assert.equal(read('human.position.z'),2);
console.log('PASS: shy human wall and tabletop side escape, collision/body/head clearance, separation and speed cap, heading/walk, pause/end/reset, range and player ownership. Local steering, DOM/Three substitutes; no rendered gameplay.');

assert.equal(element('#quality').value,'low');assert.equal(read('renderer.pixelRatio'),1,'low is initial rendering cap');
const qualityGameState=read('JSON.stringify([hp,score,progress,flight,cool,human.position,roach.position,yaw,pitch])');
element('#quality').value='standard';element('#quality').onchange();
assert.equal(read('renderer.pixelRatio'),1.5);
assert.equal(read('renderer.size.width'),844);assert.equal(read('renderer.size.height'),390);
assert.equal(read('JSON.stringify([hp,score,progress,flight,cool,human.position,roach.position,yaw,pitch])'),qualityGameState,'quality change cannot reset game');
element('#pause').onclick();const qualityPaused=read('JSON.stringify([hp,score,flight,roach.position])');
element('#quality').value='low';element('#quality').onchange();assert.equal(read('renderer.pixelRatio'),1);
assert.equal(read('paused'),true);assert.equal(read('JSON.stringify([hp,score,flight,roach.position])'),qualityPaused);
c.innerWidth=390;c.innerHeight=844;event('resize');
assert.equal(read('cam.aspect'),390/844);assert.equal(read('renderer.pixelRatio'),1);
assert.equal(read('renderer.size.width'),390);assert.equal(read('renderer.size.height'),844);
element('#quality').value='standard';element('#quality').onchange();event('resize');assert.equal(read('renderer.pixelRatio'),1.5,'resize preserves selected cap');
c.devicePixelRatio=.8;event('resize');assert.equal(read('renderer.pixelRatio'),.8,'low density device is not supersampled');
c.devicePixelRatio=2;c.innerWidth=844;c.innerHeight=390;event('resize');assert.equal(read('renderer.pixelRatio'),1.5);
element('#reset').onclick();assert.equal(element('#quality').value,'standard');assert.equal(read('renderer.pixelRatio'),1.5,'restart keeps quality preference');
element('#quality').value='low';element('#quality').onchange();
console.log('PASS: low default/standard caps, unchanged game state, paused switch, rotated viewport/aspect, device density change and restart preference. Renderer stub calls only; no GPU/FPS/visual test.');

// Role and flight state must agree across HUD and native action controls.
element('#role').value='human';element('#type').value='fly';element('#reset').onclick();frames(1);
assert.equal(element('#act').textContent,'處理蟑螂');assert.equal(element('#act').ariaLabel,'處理蟑螂');
assert.match(element('#status').textContent,/處理動作就緒/);assert.doesNotMatch(element('#status').textContent,/飛行就緒|不能飛/);
for(const id of ['#rise','#lower','#scare','#carry'])assert.equal(element(id).disabled,true,id+' unavailable to human');
read('cool=.8');frames(1);assert.match(element('#status').textContent,/處理冷卻/);
element('#role').value='roach';element('#type').value='fast';element('#reset').onclick();
assert.equal(element('#act').textContent,'型態說明');assert.equal(element('#rise').disabled,true);
assert.match(element('#rise').title,/地面型不能飛行/);assert.equal(element('#carry').disabled,false);
element('#type').value='fly';element('#reset').onclick();
assert.equal(element('#act').textContent,'起飛');assert.match(element('#rise').title,/請先按起飛/);
element('#act').onclick();assert.equal(element('#act').textContent,'降落');assert.equal(element('#rise').disabled,false);
element('#pause').onclick();assert.equal(element('#rise').disabled,true);assert.match(element('#rise').title,/繼續/);
element('#pause').onclick();assert.equal(element('#rise').disabled,false);
read('flight=.001');frames(1);assert.equal(element('#act').textContent,'起飛');assert.equal(element('#lower').disabled,true);
assert.match(element('#status').textContent,/飛行冷卻/);
read('end=true');frames(1);assert.match(element('#lower').title,/本局已結束/);
element('#reset').onclick();assert.equal(element('#act').textContent,'起飛');assert.match(element('#act').title,/飛行就緒/);
console.log('PASS: role-specific action labels/accessible names, human cooldown HUD, ground/air altitude availability, pause/resume, expiry/end/restart and roach-only controls. DOM property checks; native disabled behavior and touch rendering unverified.');

// Execute the real boot script and module against a failed renderer constructor.
const startupEvents={};
const rejectedRenderer=new Proxy(T,{get(target,key){if(key==='WebGLRenderer')return class{constructor(){throw new Error('simulated context unavailable')}};return target[key]}});
const startup=vm.createContext({...globals,T:rejectedRenderer,document,innerWidth:844,innerHeight:390,devicePixelRatio:2,performance:{now:()=>0},setTimeout(){return 1},clearTimeout(){},location:{reload(){}},addEventListener(key,fn){startupEvents[key]=fn},requestAnimationFrame(){throw new Error('failed startup must not schedule frames')}});
vm.runInContext(html.split('<script id="boot-watch">')[1].split('</script>')[0],startup);
assert.throws(()=>vm.runInContext(code,startup),/simulated context unavailable/);
assert.equal(startup.gameBoot.isFatal(),true);assert.equal(element('#boot-panel').hidden,false);
const webglFailureMessage=element('#boot-message').textContent;assert.match(webglFailureMessage,/WebGL/);
startupEvents.error();startupEvents.unhandledrejection();startup.gameBoot.ready();
assert.equal(element('#boot-message').textContent,webglFailureMessage,'generic events cannot overwrite first fatal diagnosis');
assert.equal(element('#boot-panel').hidden,false,'late ready cannot hide WebGL failure');
console.log('PASS: actual boot/module renderer failure, fatal WebGL explanation, no frame scheduling, retained first diagnosis and no false readiness. Constructor failure simulated; not a successful WebGL render.');

startFlight();
for(let i=0;i<50;i++)slowFrame(100);
assert.equal(read('flight'),0,'5 seconds of flight expires at 10 FPS');
assert.ok(Math.abs(read('cool')-3)<1e-8,'8 second cooldown uses real elapsed time');
for(let i=0;i<30;i++)slowFrame(100);assert.equal(read('cool'),0);
startFlight();now+=20;element('#pause').onclick();
assert.ok(Math.abs(read('flight')-4.98)<1e-8,'pause accounts for time since last frame');
const pausedFlight=read('flight'),pausedCool=read('cool');now+=60000;element('#pause').onclick();slowFrame(100);
assert.ok(Math.abs(read('flight')-(pausedFlight-.1))<1e-8,'paused minute excluded without frames');
assert.ok(Math.abs(read('cool')-(pausedCool-.1))<1e-8);
startFlight();now+=9000;element('#act').onclick();
assert.equal(read('flight'),5,'action synchronizes expired cooldown before next frame and starts a fresh flight');
assert.equal(read('cool'),8);
startFlight();slowFrame(1000);element('#act').onclick();assert.equal(read('flight'),0);
assert.ok(Math.abs(read('cool')-7)<1e-8,'manual landing retains cooldown');
startFlight();slowFrame(9000);assert.equal(read('flight'),0);assert.equal(read('cool'),0,'long active stall expires timers');
startFlight();event('blur');const backgroundTimers=read('JSON.stringify([flight,cool])');slowFrame(60000);
assert.equal(read('JSON.stringify([flight,cool])'),backgroundTimers,'blur freezes timers');
element('#pause').onclick();read('end=true');const endedTimers=read('JSON.stringify([flight,cool])');slowFrame(10000);
assert.equal(read('JSON.stringify([flight,cool])'),endedTimers,'end freezes timers');
element('#reset').onclick();assert.equal(read('flight'),0);assert.equal(read('cool'),0);
startFlight();holdAltitude('#rise',81);const expiryAltitude=read('altitude');now+=5000;
element('#rise').onclick();assert.equal(read('flight'),0);assert.equal(read('altitudeHolds.size'),0);
assert.equal(read('altitude'),expiryAltitude,'altitude input cannot extend expired flight between frames');
startFlight();slowFrame(100);const beforeOldTimestamp=read('flight');
read('syncActiveTime(activeLast-50)');slowFrame(100);
assert.ok(Math.abs(read('flight')-(beforeOldTimestamp-.1))<1e-8,'old timestamps cannot rewind flight clock');
element('#role').value='human';element('#reset').onclick();
read('roach.position.set(human.position.x,0,human.position.z)');element('#act').onclick();assert.equal(read('score'),1);
now+=1000;read('roach.position.set(human.position.x,0,human.position.z)');element('#act').onclick();
assert.equal(read('score'),2,'human shared action cooldown expires before next frame');
element('#reset').onclick();
console.log('PASS: flight/cooldown at 10 FPS, active stalls, action before frame, pause between frames, background/end freeze, manual landing and reset. Simulated monotonic clock, no device timing or flight render test.');

element('#role').value='roach';element('#type').value='fast';element('#mood').value='spray';spraySetup();
for(let i=0;i<8;i++)slowFrame(100);
assert.equal(read('sprayAttack.phase'),'cloud','spray warning expires after .8 active seconds at 10 FPS');
for(let i=0;i<30;i++)slowFrame(100);
assert.equal(read('sprayAttack.phase'),'recovery','cloud expires after 3 active seconds at 10 FPS');
assert.equal(read('hp'),70,'low FPS does not delay damage immunity or add burst hits');
read('roach.position.z-=3');for(let i=0;i<40;i++)slowFrame(100);
assert.equal(read('sprayAttack.phase'),'idle','recovery expires after 4 active seconds');
spraySetup();const noRetroactiveDamage=read('hp');slowFrame(5000);
assert.equal(read('sprayAttack.phase'),'recovery');assert.equal(read('hp'),noRetroactiveDamage,'expired cloud cannot damage after an active stall');
spraySetup();slowFrame(200);now+=20;element('#pause').onclick();
const pendingSprayBeforePause=read('sprayAttack.remaining');now+=60000;element('#pause').onclick();slowFrame(100);
assert.ok(Math.abs(read('sprayAttack.remaining')-(pendingSprayBeforePause-.12))<1e-8,'pre-pause partial time retained, paused minute excluded');
element('#reset').onclick();assert.equal(read('pendingSprayTime'),0);
console.log('PASS: real-time spray warning/cloud/recovery at 10 FPS, three damage ticks, no expired-cloud retroactive damage, partial-frame pause and reset. Simulated clock/DOM, no WebGL or device test.');

element('#role').value='roach';element('#type').value='fast';element('#mood').value='chase';chaseSetup();
for(let i=0;i<6;i++)slowFrame(100);
assert.equal(read('chaseAttack.phase'),'recovery','0.6s chase warning ends at 10 FPS');assert.equal(read('hp'),80);
read('roach.position.z-=3');for(let i=0;i<15;i++)slowFrame(100);
assert.equal(read('chaseAttack.phase'),'idle','1.5s recovery ends at 10 FPS');assert.equal(read('hp'),80);
chaseSetup();slowFrame(5000);assert.equal(read('chaseAttack.phase'),'idle');assert.equal(read('hp'),100,'stale strike is not replayed after stall');
chaseSetup();slowFrame(200);now+=20;element('#pause').onclick();const chaseBeforePause=read('chaseAttack.remaining');
now+=60000;element('#pause').onclick();slowFrame(100);
assert.ok(Math.abs(read('chaseAttack.remaining')-(chaseBeforePause-.12))<1e-8,'partial active time retained; pause excluded');
element('#reset').onclick();assert.equal(read('pendingChaseTime'),0);
console.log('PASS: chase warning/recovery at 10 FPS, one damage event, expired strike skipped, partial-frame pause and reset. Simulated clock/DOM, no rendered or device validation.');

function fearPose(){return read('JSON.stringify([humanRig.head.rotation.x,humanRig.torso.rotation.x,humanRig.arms.map(j=>j.rotation.z)])')}
fearScenario('shy');const fearRoot=read('JSON.stringify([human.position,human.rotation])');frames(20);
assert.ok(read('humanRig.arms[1].rotation.z')>0,'fear raises arms outward');
assert.ok(read('humanRig.arms[0].rotation.z')<0,'arms react on opposite sides');
assert.ok(read('humanRig.head.rotation.x')<0);assert.ok(read('humanRig.torso.rotation.x')<0);
assert.equal(read('JSON.stringify([human.position,human.rotation])'),fearRoot,'visual recoil never moves player root');
const fearPoseByPersonality={};
for(const mood of ['shy','chase','spray']){fearScenario(mood);frames(20);fearPoseByPersonality[mood]=read('humanRig.arms[1].rotation.z');}
assert.ok(fearPoseByPersonality.shy>fearPoseByPersonality.spray&&fearPoseByPersonality.spray>fearPoseByPersonality.chase,'same rig reacts according to existing fear rates');
fearScenario();read('humanFear=80');frames(1);const fearfulPose=fearPose();
assert.ok(read('humanRig.arms[1].rotation.z')>.5);
element('#pause').onclick();frames(20);assert.equal(fearPose(),fearfulPose,'pause freezes emotion pose');
element('#pause').onclick();read('end=true');frames(20);assert.equal(fearPose(),fearfulPose,'end freezes emotion pose');
element('#reset').onclick();assert.equal(fearPose(),'[0,0,[0,0]]','restart clears all fear pose offsets');
fearScenario();read('humanFear=80');frames(1);const emotionArm=read('humanRig.arms[1].rotation.z');
read('roach.position.set(4,0,3)');frames(20);assert.ok(read('humanRig.arms[1].rotation.z')<emotionArm,'retreat recovers pose');
element('#role').value='roach';element('#mood').value='chase';element('#reset').onclick();frames(1);
assert.equal(fearPose(),'[0,0,[0,0]]','player fear offsets never leak into NPC chase pose');
console.log('PASS: fear-driven head/torso/arm offsets, shared rig personality rates, root control preservation, recovery, pause/end, reset and AI role isolation. Transform checks only; no rendered emotion or mesh-intersection validation.');

function wingPose(){return read('JSON.stringify([wingPhase,roachWings.map(w=>[w.visible,w.rotation.z])])')}
element('#role').value='roach';element('#type').value='fast';element('#reset').onclick();frames(1);
assert.equal(read('roachWings.length'),2);assert.equal(read('roachWings.every(w=>!w.visible)'),true,'ground type has no flight wings');
startFlight();const airborneRoot=read('JSON.stringify([roach.position.x,roach.position.z,roach.rotation])');frames(1);
assert.equal(read('roachWings.every(w=>w.visible)'),true,'takeoff opens placeholder wings');
assert.equal(read('JSON.stringify([roach.position.x,roach.position.z,roach.rotation])'),airborneRoot,'wing animation does not steer or propel actor');
const wingBeforeFlap=wingPose();frames(2);assert.notEqual(wingPose(),wingBeforeFlap,'flying wings animate');
assert.ok(Math.abs(read('roachWings[0].rotation.z+roachWings[1].rotation.z'))<1e-9,'paired wing rotations mirror');
element('#pause').onclick();const wingPaused=wingPose();frames(20);assert.equal(wingPose(),wingPaused,'pause freezes flap');
element('#pause').onclick();read('end=true');const wingEnded=wingPose();frames(20);assert.equal(wingPose(),wingEnded,'end freezes flap');
startFlight();frames(2);element('#act').onclick();frames(1);assert.equal(read('roachWings.every(w=>!w.visible)'),true,'manual landing hides wings');
startFlight();slowFrame(5000);assert.equal(read('roachWings.every(w=>!w.visible)'),true,'flight expiry hides wings');
startFlight();frames(2);element('#reset').onclick();assert.equal(read('wingPhase'),0);assert.equal(read('roachWings.every(w=>!w.visible)'),true,'restart clears wing state');
for(const wingType of ['fast','agile']){element('#type').value=wingType;element('#type').onchange();frames(1);assert.equal(read('roachWings.every(w=>!w.visible)'),true);}
element('#role').value='human';element('#type').value='fly';element('#reset').onclick();frames(1);
assert.equal(read('roachWings.every(w=>!w.visible)'),true,'ground-only AI roach does not display player flight animation');
console.log('PASS: two placeholder wings, flight-only visibility, mirrored flap, no actor propulsion, pause/end, landing/expiry, reset and role/type isolation. Transform substitutes; no rendered wing anatomy or visual acceptance.');

element('#role').value='roach';element('#type').value='fast';element('#mood').value='spray';spraySetup();
assert.equal(read('humanRig.sprayer.visible'),true);assert.equal(read('humanRig.slipper.visible'),false);
assert.equal(read('humanRig.sprayer.children.length'),2,'placeholder can and nozzle attached to hand');
frames(25);assert.ok(read('humanRig.arms[1].rotation.x')>.5,'arm raises during spray warning');assert.equal(read('hp'),100);
element('#pause').onclick();const frozenSprayPose=read('humanRig.arms[1].rotation.x');frames(20);
assert.equal(read('humanRig.arms[1].rotation.x'),frozenSprayPose,'pause freezes spray arm');
element('#pause').onclick();frames(26);assert.equal(read('sprayAttack.phase'),'cloud');
assert.equal(read('humanRig.arms[1].rotation.x'),1.15);assert.equal(read('hp'),90,'gesture adds no early or extra damage');
frames(188);assert.equal(read('sprayAttack.phase'),'recovery');
assert.ok(read('humanRig.arms[1].rotation.x')>1,'arm begins lowering at cloud expiry');
frames(20);assert.ok(Math.abs(read('humanRig.arms[1].rotation.x'))<=.45*.65,'after return gesture walking pose resumes');
spraySetup();read('roach.position.z-=2');frames(51);assert.equal(read('hp'),100,'visible gesture still misses an evaded cloud');
assert.equal(read('humanRig.arms[1].rotation.x'),1.15);
read('end=true');const endedSprayArm=read('humanRig.arms[1].rotation.x');frames(20);assert.equal(read('humanRig.arms[1].rotation.x'),endedSprayArm);
element('#reset').onclick();assert.equal(read('humanRig.arms[1].rotation.x'),0,'restart clears spray pose');
for(const sprayOtherMood of ['shy','chase']){element('#mood').value=sprayOtherMood;element('#reset').onclick();frames(1);assert.equal(read('humanRig.sprayer.visible'),false);}
element('#role').value='human';element('#mood').value='spray';element('#reset').onclick();frames(1);
assert.equal(read('humanRig.sprayer.visible'),false,'player human never receives NPC spray gesture or prop');
console.log('PASS: spray can/nozzle, warning raise, cloud hold, recovery return, original damage/evade, pause/end/reset and personality/controller prop isolation. Transform substitutes; no rendered pose or nozzle alignment validation.');

// Actual page movement drives all six placeholder leg pivots.
element('#role').value='roach';element('#type').value='fast';element('#mood').value='shy';element('#reset').onclick();
assert.equal(read('roachLegs.length'),6);
assert.equal(read('roachWalkPhase'),0);assert.equal(read('roachLegs.every(l=>l.hip.rotation.y===0)'),true);
const legRootBefore=read('JSON.stringify([roach.position,roach.rotation])');
frames(3);assert.equal(read('roachWalkPhase'),0,'idle cannot animate walking');
assert.equal(read('JSON.stringify([roach.position,roach.rotation])'),legRootBefore,'idle animation must not move actor');
const walkStart=read('({x:roach.position.x,z:roach.position.z})');
event('keydown',{key:'w',code:'KeyW'});frames(1);
const walkDistance=read('Math.hypot(roach.position.x-('+walkStart.x+'),roach.position.z-('+walkStart.z+'))');
assert.ok(walkDistance>0);assert.ok(Math.abs(read('roachWalkPhase')-walkDistance*32)<1e-9,'phase tracks resolved travel distance');
const legAngles=read('roachLegs.map(l=>l.hip.rotation.y)');
assert.ok(Math.abs(legAngles[0])>0);assert.equal(legAngles[0],legAngles[2]);assert.equal(legAngles[0],legAngles[4]);
assert.equal(legAngles[1],legAngles[3]);assert.equal(legAngles[1],legAngles[5]);assert.equal(legAngles[0],-legAngles[1]);
element('#pause').onclick();const gaitPaused=read('JSON.stringify([roachWalkPhase,roachLegs.map(l=>l.hip.rotation.y)])');frames(10);
assert.equal(read('JSON.stringify([roachWalkPhase,roachLegs.map(l=>l.hip.rotation.y)])'),gaitPaused,'pause freezes gait');
element('#pause').onclick();frames(1);assert.equal(read('roachWalkPhase'),0,'released input returns neutral pose');
read('roach.position.set(-5.7,0,3);roach.rotation.y=Math.PI/2;yaw=Math.PI/2');
event('keydown',{key:'w',code:'KeyW'});frames(2);event('keyup',{key:'w'});
assert.equal(read('roach.position.x'),-5.7);assert.equal(read('roachWalkPhase'),0,'held movement at wall cannot animate blocked actor');
for(const gaitType of ['fast','agile','fly']){
 element('#type').value=gaitType;element('#reset').onclick();event('keydown',{key:'w',code:'KeyW'});frames(1);event('keyup',{key:'w'});
 assert.ok(read('roachWalkPhase')>0,'each build walks on ground');
}
element('#act').onclick();assert.equal(read('roachWalkPhase'),0,'takeoff immediately clears ground gait');
event('keydown',{key:'w',code:'KeyW'});frames(30);event('keyup',{key:'w'});
assert.ok(read('roach.position.y')>.4);assert.equal(read('roachLegs.every(l=>l.hip.rotation.y===0)'),true,'no walking cycle in flight');
element('#act').onclick();event('keydown',{key:'w',code:'KeyW'});frames(2);event('keyup',{key:'w'});
assert.equal(read('flight'),0);assert.ok(read('roach.position.y')>.4);assert.equal(read('roachWalkPhase'),0,'descent before contact is not walking');
frames(150);event('keydown',{key:'w',code:'KeyW'});frames(1);event('keyup',{key:'w'});
assert.ok(read('roachWalkPhase')>0,'landing restores ground gait');
read('end=true');const endedGait=read('JSON.stringify([roachWalkPhase,roachLegs.map(l=>l.hip.rotation.y)])');frames(5);
assert.equal(read('JSON.stringify([roachWalkPhase,roachLegs.map(l=>l.hip.rotation.y)])'),endedGait,'end freezes gait');
element('#reset').onclick();assert.equal(read('roachWalkPhase'),0);assert.equal(read('roachLegs.every(l=>l.hip.rotation.y===0)'),true);
read('roach.position.set(0,1.01,2.3)');event('keydown',{key:'w',code:'KeyW'});frames(1);event('keyup',{key:'w'});
assert.equal(read('roach.position.y'),1.01);assert.ok(read('roachWalkPhase')>0,'tabletop support also permits walking');
element('#role').value='human';element('#reset').onclick();read('human.position.set(3,0,2);roach.position.set(3.5,0,2)');frames(2);
assert.ok(read('roach.position.x')>3.5);assert.ok(read('roachWalkPhase')>0,'AI escape uses same leg rig');
read('human.position.set(-4,0,3)');frames(1);assert.equal(read('roachWalkPhase'),0,'unthreatened stationary AI returns neutral');
element('#role').value='roach';element('#type').value='fast';element('#reset').onclick();
console.log('PASS: six distance-driven leg pivots, alternating groups, idle/wall stop, all builds, takeoff/air/descent/landing, tabletop support, pause/end/reset and AI escape. Transform substitutes only; no rendered gait, foot-contact or species motion validation.');

assert.equal(bootCalls.ready,1,'boot ready signaled once, after first successful renderer call');

event('keydown',{key:'w',code:'KeyW'});
read('globalThis.gameBoot.onFailure()');assert.equal(read('runtimeFailed'),true);assert.equal(read('paused'),true);assert.equal(read('keys.size'),0);
const failureState=read('JSON.stringify([huntRemaining,hp,score,roach.position,human.position])');
const failureRenders=renders,failureRequests=requests;
element('#pause').onclick();element('#reset').onclick();element('#role').onchange();element('#act').onclick();frames(100);
assert.equal(read('paused'),true);assert.equal(read('JSON.stringify([huntRemaining,hp,score,roach.position,human.position])'),failureState);
assert.equal(renders,failureRenders,'fatal error stops rendering');assert.equal(requests,failureRequests,'fatal error stops scheduling new frames');
let lossPrevented=false;element('canvas').fire('webglcontextlost',{preventDefault(){lossPrevented=true}});
assert.equal(lossPrevented,true);assert.equal(read('paused'),true);assert.match(bootCalls.failed.at(-1),/繪圖連線已中斷/);
console.log('PASS: first rendered frame readiness and WebGL context-loss pause/failure signal.');
console.log('PASS: real elapsed time at 10 FPS, long active stall, pause/resume between frames, input deadline and reset timestamp.');
console.log('PASS: human 120s boundary, pause/blur freeze, timeout loss, frozen actors/actions, restart, victory freeze and role reset.');
console.log('PASS: refuge blocks detection and damage, pending strike and cloud timers continue, exit restores damage, airborne pad and restart.');
console.log('PASS: actual cabinet NPC blocking, screened attack/scare/human action, restored sight and independent cloud lifetime.');
console.log('PASS: spray warning, damage interval, cloud expiry, pause, evade, low/high flight, role reset and loss.');
console.log('PASS: chase warning marker, stopped windup, pause freeze, single damage, evade, flight height, loss and reset.');
console.log('PASS: large food strength gate, carrying slowdown, ground-only pickup, drop/re-pickup, pause, all archetype collection/delivery victory, level 3, reset and role gating.');
console.log('PASS: entire page startup/module exports, rendered loop, arrow movement, role/type handlers, takeoff/altitude/landing, camera drag, joystick/background reset, pause freeze/resume/background gating, human action and full restart. DOM/Three substitutes; no real WebGL rendering or mobile device test.');

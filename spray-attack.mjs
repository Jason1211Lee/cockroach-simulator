export function createSprayAttack(){return {phase:'idle',remaining:0,target:null,tick:0};}
export function insideSprayCloud(player,target){
 return !!target&&player.y>=0&&player.y<=1.5&&Math.hypot(player.x-target.x,player.z-target.z)<=.85;
}
export function stepSprayAttack(state,dt,attacker,player){
 const result={damage:false};
 dt=Number.isFinite(dt)?Math.max(0,dt):0;
 if(state.phase==='idle'){
  if(Math.hypot(attacker.x-player.x,attacker.z-player.z)<=2.2&&player.y<=1.5){
   state.phase='windup';state.remaining=.8;state.target={x:player.x,y:0,z:player.z};
  }
  return result;
 }
 let enteredCloud=false;
 if(state.phase==='windup'){
  if(dt<state.remaining-1e-9){state.remaining-=dt;return result;}
  dt=Math.max(0,dt-state.remaining);
  state.phase='cloud';state.remaining=3;state.tick=1;enteredCloud=true;
 }
 if(state.phase==='cloud'){
  // Do not retroactively damage for a cloud that expired during a stalled frame.
  if(dt>=state.remaining-1e-9){
   dt=Math.max(0,dt-state.remaining);state.phase='recovery';state.remaining=4;state.tick=0;
  }else{
   state.remaining-=dt;state.tick=enteredCloud?1:state.tick-dt;
   if(enteredCloud||state.tick<=1e-9){
    result.damage=insideSprayCloud(player,state.target);
    state.tick=1;
   }
   return result;
  }
 }
 if(state.phase==='recovery'){
  state.remaining=Math.max(0,state.remaining-dt);
  if(state.remaining<=1e-9){state.phase='idle';state.target=null;state.remaining=0;}
 }
 return result;
}

// Fixed ground target, with at most one visible strike event per windup.
export const CHASE_IMPACT_WINDOW=.15;
export function createChaseAttack(){return {phase:'idle',remaining:0,target:null};}
export function stepChaseAttack(state,dt,attacker,player){
 const result={started:false,strike:null};
 dt=Number.isFinite(dt)?Math.max(0,dt):0;
 if(state.phase==='idle'){
  if(Math.hypot(attacker.x-player.x,attacker.z-player.z)<=.9&&player.y<=.3){
   state.phase='windup';state.remaining=.6;
   state.target={x:player.x,y:0,z:player.z};result.started=true;
  }
  return result;
 }
 if(state.phase==='windup'){
  if(dt<state.remaining-1e-9){state.remaining-=dt;return result;}
  dt=Math.max(0,dt-state.remaining);
  // A stalled frame must not replay an attack after its visible impact window.
  if(dt<CHASE_IMPACT_WINDOW)result.strike={...state.target};
  state.phase='recovery';state.remaining=1.5;
 }
 state.remaining=Math.max(0,state.remaining-dt);
 if(state.remaining<=1e-9){state.phase='idle';state.remaining=0;state.target=null;}
 return result;
}

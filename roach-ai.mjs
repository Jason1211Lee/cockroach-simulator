import {moveRoachHorizontal} from './horizontal-collision.mjs';
// Local escape steering, not a global route planner.
// Only choose alternatives that increase distance from the threat.
export function stepRoachEscape(position,threat,distance,boxes){
 const dx=position.x-threat.x,dz=position.z-threat.z,separation=Math.hypot(dx,dz);
 if(distance<=0||separation<1e-9)return {x:position.x,z:position.z};
 const heading=Math.atan2(dz,dx);
 const candidate=angle=>moveRoachHorizontal(position,Math.cos(angle)*distance,Math.sin(angle)*distance,boxes);
 let best=candidate(heading);
 const travelled=point=>Math.hypot(point.x-position.x,point.z-position.z);
 if(travelled(best)>=distance*.25)return best;
 let score=Math.hypot(best.x-threat.x,best.z-threat.z);
 for(const offset of [Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,3*Math.PI/4,-3*Math.PI/4]){
  const next=candidate(heading+offset);
  if(travelled(next)<distance*.25)continue;
  const nextScore=Math.hypot(next.x-threat.x,next.z-threat.z);
  if(nextScore>score+1e-10){best=next;score=nextScore;}
 }
 return best;
}

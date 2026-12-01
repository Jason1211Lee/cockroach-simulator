// Axis-separated swept horizontal motion for the placeholder character bodies.
// Existing overlaps are not repaired; callers must start from a valid position.
function moveBodyHorizontal(position,dx,dz,boxes,radius,height){
 const margin=.01,epsilon=1e-9;
 const result={x:position.x,z:position.z};
 for(const [axis,delta,limit] of [['x',dx,5.7],['z',dz,4.7]]){
  const other=axis==='x'?'z':'x',start=result[axis];
  let next=Math.max(-limit,Math.min(limit,start+delta));
  for(const box of boxes){
   // Ignore surfaces below the feet and above the body.
   if(position.y+.02>=box.max.y||position.y+height<=box.min.y)continue;
   const otherMin=box.min[other]-radius-margin,otherMax=box.max[other]+radius+margin;
   if(result[other]<=otherMin+epsilon||result[other]>=otherMax-epsilon)continue;
   const lo=box.min[axis]-radius-margin,hi=box.max[axis]+radius+margin;
   if(delta>0&&start<=lo+epsilon)next=Math.min(next,Math.max(start,lo));
   else if(delta<0&&start>=hi-epsilon)next=Math.max(next,Math.min(start,hi));
  }
  result[axis]=next;
 }
 return result;
}

export function moveRoachHorizontal(position,dx,dz,boxes){return moveBodyHorizontal(position,dx,dz,boxes,.12,.18);}
export function moveHumanHorizontal(position,dx,dz,boxes){return moveBodyHorizontal(position,dx,dz,boxes,.24,1.85);}

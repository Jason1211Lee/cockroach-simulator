// Swept vertical collision for the placeholder roach volume.
// This does not resolve horizontal motion or an already-overlapping spawn.
export function resolveRoachHeight(position,nextY,boxes){
 const radius=.12,height=.18,margin=.01,epsilon=1e-9;
 let result=Math.max(0,nextY);
 for(const box of boxes){
  if(position.x+radius<box.min.x||position.x-radius>box.max.x||
     position.z+radius<box.min.z||position.z-radius>box.max.z)continue;
  if(nextY>position.y&&position.y+height<=box.min.y+epsilon){
   result=Math.min(result,Math.max(position.y,box.min.y-height-margin));
  }else if(nextY<position.y&&position.y>=box.max.y-epsilon){
   result=Math.max(result,Math.min(position.y,box.max.y+margin));
  }
 }
 return result;
}

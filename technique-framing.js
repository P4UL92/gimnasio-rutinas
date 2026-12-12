(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.RendoTechniqueFraming=factory();})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const blank=()=>({x:0,y:0,visibility:0,presence:0});
 const bodyOnly=points=>Array.isArray(points)&&points.length===33?points.map((p,i)=>i<11?blank():({...p})):[];
 const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 function headCrop(points,width,height){
  if(points?.length!==33||![0,11,12,23,24].every(i=>finite(points[i])))return null;
  const n=points[0];if(n.x<=.01||n.x>=.99||n.y<=.01||n.y>=.99)return null;
  const torso=Math.max(Math.hypot((points[11].x-points[23].x)*width,(points[11].y-points[23].y)*height),Math.hypot((points[12].x-points[24].x)*width,(points[12].y-points[24].y)*height));
  const size=Math.min(width,height,Math.max(64,torso*.9));
  return {x:Math.max(0,Math.min(width-size,n.x*width-size/2)),y:Math.max(0,Math.min(height-size,n.y*height-size/2)),width:size,height:size,outputWidth:256,outputHeight:256};
 }
 function verifyHead(points,width,height,crop,detections){
  const clean=bodyOnly(points),fail=()=>({points:clean,headVerified:false});
  if(!clean.length||!crop||!finite(points[0]))return fail();
  const pixel=k=>({x:crop.x+k.x*crop.width,y:crop.y+k.y*crop.height});
  const matches=(detections||[]).filter(d=>{
   const b=d.boundingBox,score=d.categories?.[0]?.score,k=d.keypoints;
   if(!b||!Number.isFinite(score)||score<.65||k?.length!==6||!k.every(finite))return false;
   const x=crop.x+b.originX/crop.outputWidth*crop.width,y=crop.y+b.originY/crop.outputHeight*crop.height,w=b.width/crop.outputWidth*crop.width,h=b.height/crop.outputHeight*crop.height;
   if(![x,y,w,h].every(Number.isFinite)||w<8||h<8||x<1||y<1||x+w>width-1||y+h>height-1)return false;
   const nose={x:points[0].x*width,y:points[0].y*height},observed=pixel(k[2]);
   if(nose.x<x-w*.1||nose.x>x+w*1.1||nose.y<y-h*.1||nose.y>y+h*1.1||Math.hypot(nose.x-observed.x,nose.y-observed.y)>Math.max(w,h)*.5)return false;
   // Head-dependent profiles use a frontal view. Neither a face elsewhere
   // in the image nor inferred hidden-side ears can authorize head cues.
   if(Math.abs(k[0].x-k[1].x)*crop.width<w*.2)return false;
   return [2,4,5].every(i=>{const p=pixel(k[i]);return p.x>width*.01&&p.x<width*.99&&p.y>height*.01&&p.y<height*.99;});
  });
  if(matches.length!==1)return fail();
  const face=matches[0],score=face.categories[0].score,ears=[pixel(face.keypoints[4]),pixel(face.keypoints[5])].sort((a,b)=>a.x-b.x);
  if(points[11].x>points[12].x)ears.reverse();
  for(const [id,p]of [[0,pixel(face.keypoints[2])],[7,ears[0]],[8,ears[1]]])clean[id]={x:p.x/width,y:p.y/height,visibility:score,presence:score};
  return {points:clean,headVerified:true};
 }
 return {bodyOnly,headCrop,verifyHead};
});

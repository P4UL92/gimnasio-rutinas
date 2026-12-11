// Synthetic projected landmarks for deterministic software tests. These are
// not human motion recordings and cannot validate biomechanical accuracy.
function pose(config,value,rightValue=value){
 const p=Array.from({length:33},()=>({x:.5,y:.5,visibility:.95,presence:.95}));const set=(i,x,y)=>Object.assign(p[i],{x,y}),r=a=>a*Math.PI/180;
 const front=config.view==='frontal';set(0,.5,.08);
 for(const [sh,el,wr,hip,knee,ankle,heel,toe,ear,x,d] of [[11,13,15,23,25,27,29,31,7,front?.35:.45,-1],[12,14,16,24,26,28,30,32,8,front?.65:.46,1]]){
  const hx=front?(d<0?.4:.6):x;set(sh,x,.25);set(hip,hx,.5);set(el,x,.4);set(wr,x,.56);set(knee,hx,.7);set(ankle,hx,.87);set(heel,hx-.02,.89);set(toe,hx+.08,.9);set(ear,x,.13);
  if(config.posture==='seated'&&config.view==='lateral'){set(knee,hx+.2,.5);set(ankle,hx+.2,.7);}
  const a=r(d>0?rightValue:value);
  if(config.metric==='elbow'){
   let arm=({row:90,pulldown:150,press:70,overhead:70,triceps:0,dip:20,curl:0})[config.family]||0;
   if(['preacher-machine-curl','concentration-curl'].includes(config.id))arm=45;
   if(config.id==='high-cable-bicep-curl')arm=90;
   if(config.id==='face-pull')arm=90;
   if(['tricep-overhead','mid-cable-overhead-triceps','dumbbell-overhead-triceps'].includes(config.id))arm=150;
   if(config.id==='ezbar-skullcrusher')arm=90;
   const dx=(front?d:1)*.12*Math.sin(r(arm)),dy=.12*Math.cos(r(arm));set(el,x+dx,.25+dy);
   const ux=-dx/.12,uy=-dy/.12,rotation=front?a*d:a;set(wr,p[el].x+.12*(ux*Math.cos(rotation)-uy*Math.sin(rotation)),p[el].y+.12*(ux*Math.sin(rotation)+uy*Math.cos(rotation)));
  }
  if(config.metric==='knee'){
   if(config.posture==='seated')set(ankle,p[knee].x-.17*Math.cos(a),p[knee].y+.17*Math.sin(a));
   else set(ankle,p[knee].x+.17*Math.sin(a),p[knee].y-.17*Math.cos(a));
  }
  if(config.metric==='hip'){
   if(config.family==='hinge'){set(sh,hx+.25*Math.sin(a),.5+.25*Math.cos(a));set(knee,hx,.7);set(ankle,hx,.88);set(el,p[sh].x,.55);set(wr,p[sh].x,.7);}
   else{set(knee,hx+.17*Math.sin(a),.5-.17*Math.cos(a));set(ankle,p[knee].x+(p[knee].x-hx)*.8,p[knee].y+(p[knee].y-.5)*.8);}
  }
  if(config.metric==='shoulder'){
   set(el,x+(front?d:1)*.12*Math.sin(a),.25+.12*Math.cos(a));set(wr,x+(front?d:1)*.24*Math.sin(a),.25+.24*Math.cos(a));
  }
  if(config.metric==='hipSide'){set(knee,hx+d*.16*Math.sin(a),.5+.16*Math.cos(a));set(ankle,hx+d*.32*Math.sin(a),.5+.32*Math.cos(a));}
  if(config.metric==='ankle'){
   const k=p[knee],an=p[ankle],dx=k.x-an.x,dy=k.y-an.y,len=Math.hypot(dx,dy);const ux=dx/len,uy=dy/len;
   set(toe,an.x+.09*(ux*Math.cos(a)-uy*Math.sin(a)),an.y+.09*(ux*Math.sin(a)+uy*Math.cos(a)));set(heel,an.x-.02,an.y+.015);
  }
  if(config.metric==='shrug'){const y=(.5*value/100+.13)/(1+value/100);set(sh,x,y);set(ear,x,.13);}
 }
 if(config.family==='hinge'){set(0,p[11].x+(p[11].x-p[23].x)*.4,p[11].y+(p[11].y-p[23].y)*.4);}
 if(config.metric==='wristSpread'){set(15,.5-.3*value/200,.4);set(16,.5+.3*value/200,.4);}
 if(config.metric==='kneeSpread'){set(25,.5-.2*value/200,.65);set(26,.5+.2*value/200,.65);}
 if(config.metric==='plank'){for(const [s,e,h,k,a,offset] of [[11,13,23,25,27,0],[12,14,24,26,28,.01]]){set(s,.25+offset,.5);set(e,.25+offset,.65);set(h,.5+offset,.5);set(k,.65+offset,.5);set(a,.8+offset,.5);}set(0,.13,.45);return p;}
 if(config.posture==='horizontal'||config.posture==='inclined'||config.posture==='reclined'){
  const a=r(config.posture==='horizontal'?80:35),c=Math.cos(a),s=Math.sin(a);
  for(const point of p){const x=point.x-.5,y=point.y-.5;point.x=.5+x*c-y*s;point.y=.5+x*s+y*c;}
 }
 return p;
}
function range(config){if(config.adaptive)return config.metric==='shrug'?{rest:40,peak:20}:{rest:85,peak:110};if(config.count===false)return {rest:config.metric==='hip'?150:0,peak:config.metric==='hip'?100:0};return {rest:config.up?Math.max(0,config.rest-15):Math.min(config.unit==='°'?175:400,config.rest+20),peak:config.up?config.peak+15:config.peak-15};}
module.exports={pose,range};

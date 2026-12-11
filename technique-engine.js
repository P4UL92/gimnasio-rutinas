(function(root){
 'use strict';
 const MODES={
  curl:{name:'Curl de pie, práctica sin carga',view:'lateral',guide:'Colócate de perfil, con cabeza, torso y brazo completos a la vista. Empieza con el brazo abajo. Practica sin carga.',rest:145,peak:75,up:false},
  squat:{name:'Sentadilla sin carga',view:'lateral',guide:'Colócate de perfil, de cabeza a pies. Empieza de pie y usa un recorrido cómodo, sin forzar profundidad.',rest:155,peak:110,up:false},
  lateral:{name:'Elevación lateral, práctica sin carga',view:'frontal',guide:'Colócate de frente, con ambos brazos y caderas visibles. Empieza con los brazos abajo y practica sin carga.',rest:25,peak:65,up:true}
 };
 const CUES={torso:'Se aprecia balanceo del torso. Prueba un movimiento más estable, sin carga.',arm:'El brazo se está separando del torso. Intenta estabilizarlo durante el curl.',asymmetry:'Los brazos avanzan a ritmos distintos. Intenta moverlos juntos.',fast:'El movimiento fue rápido para esta práctica controlada. Prueba un ritmo más pausado.'};
 const visible=p=>p&&[p.x,p.y,p.visibility,p.presence??1].every(Number.isFinite)&&p.x>.01&&p.x<.99&&p.y>.01&&p.y<.99&&p.visibility>=.65&&(p.presence??1)>=.6;
 const point=(p,aspect)=>({x:p?.x*aspect,y:p?.y});
 function angle(a,b,c){const x=a.x-b.x,y=a.y-b.y,u=c.x-b.x,v=c.y-b.y;const den=Math.hypot(x,y)*Math.hypot(u,v);return den<1e-7?null:Math.acos(Math.max(-1,Math.min(1,(x*u+y*v)/den)))*180/Math.PI;}
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function measure(mode,points,aspect){
  if(!Array.isArray(points)||points.length!==33||!visible(points[0]))return {reason:'Mantén la cabeza y el cuerpo dentro del encuadre.'};
  const p=points.map(v=>point(v,aspect));
  const torso=distance(p[11],p[23]);
  if(!Number.isFinite(torso)||torso<.08)return {reason:'Acércate un poco y deja margen alrededor del cuerpo.'};
  if(mode==='lateral'){
   if(![11,12,13,14,15,16,23,24].every(i=>visible(points[i])))return {reason:'Necesito ver ambos brazos completos y las caderas.'};
   if(distance(p[11],p[12])/torso<.45)return {reason:'Para este movimiento, colócate de frente a la cámara.'};
   const left=angle(p[23],p[11],p[13]),right=angle(p[24],p[12],p[14]);
   const sh={x:(p[11].x+p[12].x)/2,y:(p[11].y+p[12].y)/2},hip={x:(p[23].x+p[24].x)/2,y:(p[23].y+p[24].y)/2};
   return {angle:(left+right)/2,leftAngle:left,rightAngle:right,asymmetry:Math.abs(left-right),tilt:Math.atan2(sh.x-hip.x,hip.y-sh.y)*180/Math.PI,side:'both',arm:0};
  }
  const candidates=[[11,13,15,23,25,27],[12,14,16,24,26,28]].map((ids,index)=>{const needed=mode==='squat'?[ids[0],ids[3],ids[4],ids[5]]:[ids[0],ids[1],ids[2],ids[3]];return {ids,index,ok:needed.every(i=>visible(points[i])),score:Math.min(...needed.map(i=>points[i].visibility))};}).filter(c=>c.ok).sort((a,b)=>b.score-a.score);
  if(!candidates.length)return {reason:mode==='squat'?'Necesito ver cadera, rodilla y tobillo del mismo lado.':'Necesito ver hombro, codo, muñeca y cadera del mismo lado.'};
  if(visible(points[11])&&visible(points[12])&&distance(p[11],p[12])/torso>.65)return {reason:'Colócate de perfil para estimar el movimiento con esta vista.'};
  const {ids,index}=candidates[0],sh=p[ids[0]],hip=p[ids[3]];
  return {angle:mode==='squat'?angle(hip,p[ids[4]],p[ids[5]]):angle(sh,p[ids[1]],p[ids[2]]),arm:angle(hip,sh,p[ids[1]]),tilt:Math.atan2(sh.x-hip.x,hip.y-sh.y)*180/Math.PI,side:index?'right':'left',asymmetry:0};
 }
 function createTracker(id){
  if(!MODES[id])throw Error('Movimiento no compatible');
  const config=MODES[id];let first=null,last=null,lastValid=null,previousValid=false,frames=0,validFrames=0,visibleMs=0,reps=0,phase='calibrate',neutralSince=null,neutralTilt=0,neutralAngle=0,baseTilt=0,baseArm=0,filtered=null,side=null,stage='rest',armed=false,cycleStart=null,atThreshold=null,cueId='',cueSince=null,activeCue='',lastFast=-Infinity,min=null,max=null;
  const observations={};
  const resetMotion=()=>{stage='rest';armed=false;cycleStart=null;atThreshold=null;};
  function invalid(reason,t){previousValid=false;resetMotion();activeCue='';cueId='';cueSince=null;if(lastValid===null||t-lastValid>700){filtered=null;neutralSince=null;phase='calibrate';side=null;}return {tracking:false,message:reason,phase:'Sin seguimiento',reps,angle:null,cue:null};}
  function process(frame){
   const t=frame.timestamp;if(!Number.isFinite(t)||last!==null&&t<=last)return invalid('Esperando una imagen nueva.',last??0);
   if(first===null)first=t;const gap=last===null?0:t-last;last=t;frames++;
   if(frame.poseCount!==1)return invalid(frame.poseCount>1?'Deja solo una persona en el encuadre.':'No veo una persona completa. Revisa la luz y el encuadre.',t);
   const m=measure(id,frame.points,frame.width/frame.height);
   if(m.reason||!Number.isFinite(m.angle)||!Number.isFinite(m.tilt))return invalid(m.reason||'No puedo medir desde esta posición.',t);
   if(gap>700){resetMotion();filtered=null;phase='calibrate';neutralSince=null;}
   if(side&&side!==m.side){resetMotion();filtered=null;phase='calibrate';neutralSince=null;}side=m.side;
   validFrames++;if(previousValid&&gap<=350)visibleMs+=gap;lastValid=t;previousValid=true;
   filtered=filtered===null?m.angle:filtered*.55+m.angle*.45;
   const rest=config.up?filtered<=config.rest&&m.leftAngle<=config.rest&&m.rightAngle<=config.rest:filtered>=config.rest,peak=config.up?filtered>=config.peak&&m.leftAngle>=config.peak&&m.rightAngle>=config.peak:filtered<=config.peak;
   if(phase==='calibrate'){
    if(!rest){neutralSince=null;return {tracking:true,reps,angle:Math.round(filtered),phase:'Posición inicial',message:'Empieza en la posición inicial y mantente un instante.',cue:null};}
    if(neutralSince===null||Math.abs(m.tilt-neutralTilt)>3||Math.abs(filtered-neutralAngle)>8){neutralSince=t;neutralTilt=m.tilt;neutralAngle=filtered;}
    baseTilt=m.tilt;baseArm=m.arm;
    if(t-neutralSince<700)return {tracking:true,reps,angle:Math.round(filtered),phase:'Preparando seguimiento',message:'Mantén un instante la posición inicial y el teléfono fijo.',cue:null};
    phase='track';resetMotion();
   }
   min=min===null?filtered:Math.min(min,filtered);max=max===null?filtered:Math.max(max,filtered);
   if(stage==='rest'&&rest)armed=true;
   if(stage==='rest'&&!rest&&armed&&cycleStart===null)cycleStart=t;
   const target=stage==='rest'?peak:rest;
   if(target){if(atThreshold===null)atThreshold=t;if(t-atThreshold>=150){if(stage==='rest'&&cycleStart!==null){stage='return';atThreshold=null;}else if(stage==='return'){const duration=t-cycleStart;if(duration>=800&&duration<=15000){reps++;if(duration<1400)lastFast=t;}resetMotion();}}}else atThreshold=null;
   if(cycleStart!==null&&t-cycleStart>15000)resetMotion();
   let candidate='';
   if(id!=='squat'&&Math.abs(m.tilt-baseTilt)>12)candidate='torso';
   else if(id==='curl'&&m.arm-baseArm>25)candidate='arm';
   else if(id==='lateral'&&m.asymmetry>25)candidate='asymmetry';
   else if(t-lastFast<2200)candidate='fast';
   if(candidate!==cueId){cueId=candidate;cueSince=t;activeCue='';}
   if(candidate&&t-cueSince>=400){if(activeCue!==candidate){observations[candidate]=(observations[candidate]||0)+1;activeCue=candidate;}}
   const cue=activeCue||null;
   return {tracking:true,reps,angle:Math.round(filtered),phase:stage==='return'?'Regreso':cycleStart!==null?'Movimiento':'Posición inicial',cue,message:cue?CUES[cue]:'Sigue un movimiento cómodo y controlado. Esta vista no confirma que la técnica sea correcta.'};
  }
  function summary(){return {version:1,mode:id,exercise:config.name,view:config.view,repetitions:reps,durationSeconds:Math.round(first===null?0:((last??first)-first)/1000),visibleSeconds:Math.round(visibleMs/1000),validFrames,totalFrames:frames,estimatedAngleMin:min===null?null:Math.round(min),estimatedAngleMax:max===null?null:Math.round(max),observations:Object.entries(observations).map(([code,count])=>({code,count,text:CUES[code]})),scope:'Práctica sin carga, ángulos proyectados y observaciones orientativas. No certifica técnica, seguridad ni lesiones.'};}
  return {process,summary};
 }
 const api={MODES,CUES,angle,measure,createTracker};if(typeof module==='object'&&module.exports)module.exports=api;else root.RendoTechniqueEngine=api;
})(typeof window==='object'?window:globalThis);

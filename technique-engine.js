(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./technique-catalog.js'));else root.RendoTechniqueEngine=factory(root.RendoTechniqueCatalog);})(typeof globalThis==='object'?globalThis:this,function(catalog){
 'use strict';
 const MODES=catalog.PROFILES,CUES=catalog.CUES;
 const visible=p=>p&&[p.x,p.y,p.visibility,p.presence??1].every(Number.isFinite)&&p.x>.01&&p.x<.99&&p.y>.01&&p.y<.99&&p.visibility>=.65&&(p.presence??1)>=.6;
 const point=(p,aspect)=>({x:p?.x*aspect,y:p?.y});
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function angle(a,b,c){const x=a.x-b.x,y=a.y-b.y,u=c.x-b.x,v=c.y-b.y,den=Math.hypot(x,y)*Math.hypot(u,v);return !Number.isFinite(den)||den<1e-7?null:Math.acos(Math.max(-1,Math.min(1,(x*u+y*v)/den)))*180/Math.PI;}
 function measure(id,points,aspect,requestedSide='auto'){
  const config=MODES[id];if(!config)return {reason:'Ejercicio sin perfil de análisis. No se usa una regla de otro ejercicio.'};
  if(!Array.isArray(points)||points.length!==33||!Number.isFinite(aspect)||aspect<=0)return {reason:'Mantén los segmentos necesarios dentro del encuadre.'};
  const p=points.map(v=>point(v,aspect)),has=ids=>ids.every(i=>visible(points[i]));
  const sides=[[11,13,15,23,25,27,29,31,7],[12,14,16,24,26,28,30,32,8]];
  const extra=config.metric==='knee'?[0,3,4,5]:config.metric==='hip'?[0,3,4]:config.metric==='ankle'?[0,3,4,5,6,7]:config.metric==='plank'?[0,1,3,5]:config.metric==='hipSide'?[0,3,4,5]:[0,1,2,3];
  if(config.cues.includes('knee')||config.cues.includes('calfKnee'))extra.push(4,5);
  if(config.posture==='seated')extra.push(4);
  let candidates=sides.map((ids,index)=>({ids,index,needed:[...new Set(extra)].map(i=>ids[i])})).filter(c=>has(c.needed)&&(requestedSide==='auto'||requestedSide===(c.index?'right':'left'))).sort((a,b)=>Math.min(...b.needed.map(i=>points[i].visibility))-Math.min(...a.needed.map(i=>points[i].visibility)));
  const frontal=['wristSpread','kneeSpread','shrug','guide'].includes(config.metric)||config.view==='frontal'&&config.bilateral;
  if(frontal){const ids=config.metric==='kneeSpread'?[11,12,23,24,25,26]:config.metric==='shrug'?[7,8,11,12,23,24]:config.metric==='guide'?[11,12,23,24]:[11,12,13,14,15,16,23,24];if(config.posture==='seated')ids.push(25,26);if(!has(ids))return {reason:'Necesito ver ambos lados y los segmentos indicados; el equipo no debe taparlos.'};}
  else if(!candidates.length)return {reason:'No se ven completos los segmentos del lado de trabajo. Reencuadra sin que la máquina los oculte.'};
  const selected=candidates[0]||{ids:sides[0],index:0},ids=selected.ids,sh=p[ids[0]],hip=p[ids[3]],torso=distance(sh,hip);
  if(!Number.isFinite(torso)||torso<.08)return {reason:'Acércate un poco y deja margen alrededor del cuerpo.'};
  const shoulderWidth=has([11,12])?distance(p[11],p[12]):0;
  if(config.view==='lateral'&&shoulderWidth/torso>.65)return {reason:'Colócate de perfil para esta medición. No se mide desde una vista frontal.'};
  if(config.view==='frontal'&&shoulderWidth/torso<.45)return {reason:'Colócate de frente para este ejercicio; necesito distinguir ambos lados.'};
  const tilt=Math.atan2(sh.x-hip.x,hip.y-sh.y)*180/Math.PI;
  const arm=angle(hip,sh,p[ids[1]]),kneeAngle=has([ids[3],ids[4],ids[5]])?angle(hip,p[ids[4]],p[ids[5]]):null;
  const result={tilt,arm,kneeAngle,side:frontal?'both':selected.index?'right':'left',asymmetry:0,thighVertical:has([ids[3],ids[4]])?Math.abs(p[ids[4]].x-hip.x)/Math.max(.001,distance(p[ids[4]],hip)):null};
  let value=null;
  if(config.metric==='elbow')value=angle(sh,p[ids[1]],p[ids[2]]);
  if(config.metric==='knee'){value=kneeAngle;result.segmentRatios=[distance(hip,p[ids[4]])/torso,distance(p[ids[4]],p[ids[5]])/torso];}
  if(config.metric==='hip')value=angle(sh,hip,p[ids[4]]);
  if(config.metric==='shoulder')value=arm;
  if(config.bilateral&&['elbow','shoulder'].includes(config.metric)){
   const values=sides.map(s=>config.metric==='elbow'?angle(p[s[0]],p[s[1]],p[s[2]]):angle(p[s[3]],p[s[0]],p[s[1]]));
   result.leftValue=values[0];result.rightValue=values[1];result.arms=sides.map(s=>angle(p[s[3]],p[s[0]],p[s[1]]));
   if(values.some(v=>v===null))return {reason:'No puedo medir ambos lados con este encuadre.'};value=(values[0]+values[1])/2;result.asymmetry=Math.abs(values[0]-values[1]);
  }
  if(config.metric==='wristSpread'||config.metric==='kneeSpread'){
   const wrist=config.metric==='wristSpread',a=wrist?15:25,b=wrist?16:26,l=wrist?11:23,r=wrist?12:24,center=(p[l].x+p[r].x)/2,width=Math.abs(p[l].x-p[r].x),axis=Math.sign(p[r].x-p[l].x);
   if(width<.02)return {reason:'No se distingue el ancho del cuerpo para esta medición. Reencuadra de frente.'};
   result.leftValue=axis*(center-p[a].x)/width*200;result.rightValue=axis*(p[b].x-center)/width*200;result.asymmetry=Math.abs(result.leftValue-result.rightValue);value=(result.leftValue+result.rightValue)/2;
  }
  if(config.metric==='hipSide'){
   if(!has([23,24])||Math.abs(p[24].x-p[23].x)<.02)return {reason:'Necesito distinguir ambas caderas de frente para medir la dirección de la pierna.'};
   const dx=p[ids[5]].x-hip.x,dy=p[ids[5]].y-hip.y,axis=Math.sign(p[24].x-p[23].x);value=Math.atan2(axis*(selected.index?1:-1)*dx,dy)*180/Math.PI;
  }
  if(config.metric==='ankle')value=angle(p[ids[4]],p[ids[5]],p[ids[7]]);
  if(config.metric==='shrug'){value=(distance(p[7],p[11])+distance(p[8],p[12]))/2/torso*100;const axis=Math.sign(p[12].x-p[11].x);result.headTilt=Math.atan2(axis*(p[8].y-p[7].y),axis*(p[8].x-p[7].x))*180/Math.PI;}
  if(config.metric==='plank'){
   value=angle(sh,hip,p[ids[5]]);const ankle=p[ids[5]],den=ankle.x-sh.x;if(Math.abs(den)<torso*.5)return {reason:'Para la plancha, coloca la cámara de perfil con el cuerpo horizontal.'};
   result.hipOffset=(hip.y-(sh.y+(ankle.y-sh.y)*(hip.x-sh.x)/den))/torso;
  }
  if(config.metric==='guide')value=0;
  if(value===null||!Number.isFinite(value))return {reason:'Los puntos se superponen o no permiten una medición fiable.'};
  return {...result,value,angle:config.unit==='°'&&config.metric!=='guide'?value:null};
 }
 function postureOK(config,m){if(config.metric==='guide')return true;const t=Math.abs(m.tilt);if(config.posture==='upright'&&t>45)return false;if(config.posture==='uprightOrInclined'&&t>85)return false;if(config.posture==='seated'&&(t>45||config.view==='lateral'&&m.thighVertical!==null&&m.thighVertical<.55))return false;if(config.posture==='horizontal'&&(t<55||t>125))return false;if(config.posture==='inclined'&&(t<15||t>85))return false;if(config.posture==='reclined'&&(t<10||t>90))return false;return true;}
 function createTracker(id,options={}){
  const config=MODES[id];if(!config)throw Error('Movimiento no compatible');
  const requestedSide=['left','right'].includes(options.side)?options.side:'auto';
  const headRequired=config.metric==='shrug'||config.cues.includes('head');
  if(config.unilateral&&requestedSide==='auto')throw Error('Selecciona el lado de trabajo para este ejercicio unilateral.');
  let first=null,last=null,lastValid=null,previousValid=false,frames=0,validFrames=0,visibleMs=0,reps=0,phase='calibrate',neutralSince=null,neutralTilt=0,neutralValue=0,baseTilt=0,baseArm=0,baseArms=null,baseKnee=null,baseHead=0,baseValue=0,filtered=null,side=null,stage='rest',armed=false,cycleStart=null,atThreshold=null,cueId='',cueSince=null,activeCue='',lastFast=-Infinity,min=null,max=null;
  let baseSegments=null;
  const observations={};const resetMotion=()=>{stage='rest';armed=false;cycleStart=null;atThreshold=null;};
  const resetCalibration=()=>{resetMotion();filtered=null;neutralSince=null;phase='calibrate';cueId='';activeCue='';cueSince=null;};
  function output(extra){return {reps,angle:config.unit==='°'&&filtered!==null&&config.metric!=='guide'?Math.round(filtered):null,value:filtered===null||config.metric==='guide'?null:Math.round(filtered),unit:config.unit,metricLabel:config.label,...extra};}
  function invalid(reason,t){previousValid=false;resetMotion();activeCue='';cueId='';cueSince=null;if(phase==='calibrate')neutralSince=null;if(lastValid===null||t-lastValid>700){resetCalibration();side=null;}return output({tracking:false,message:reason,phase:'Sin seguimiento',angle:null,value:null,cue:null});}
  function thresholds(m){
   if(config.count===false)return {rest:true,peak:false};
   if(config.adaptive){const sign=Math.sign(config.adaptive),delta=(filtered-baseValue)*sign;return {rest:Math.abs(filtered-baseValue)<=4,peak:delta>=Math.abs(config.adaptive)};}
   const test=(value,limit,isPeak)=>config.up?(isPeak?value>=limit:value<=limit):(isPeak?value<=limit:value>=limit);
   return {rest:test(filtered,config.rest,false)&&(!config.bilateral||[m.leftValue,m.rightValue].every(v=>test(v,config.rest,false))),peak:test(filtered,config.peak,true)&&(!config.bilateral||[m.leftValue,m.rightValue].every(v=>test(v,config.peak,true)))};
  }
  function process(frame){
   const t=frame.timestamp;if(!Number.isFinite(t)||last!==null&&t<=last)return invalid('Esperando una imagen nueva.',last??0);
   if(first===null)first=t;const gap=last===null?0:t-last;last=t;frames++;
   if(frame.poseCount!==1){if(headRequired)resetCalibration();return invalid(frame.poseCount>1?'Deja solo una persona en el encuadre.':'No veo una persona completa. Revisa la luz y el encuadre.',t);}
   if(headRequired&&frame.headVerified!==true){resetCalibration();return invalid('No puedo verificar la cabeza en esta imagen. Para este ejercicio colócate de frente y deja el rostro completo dentro del encuadre.',t);}
   const m=measure(id,frame.points,frame.width/frame.height,requestedSide);if(m.reason)return invalid(m.reason,t);
   if(gap>700||side&&side!==m.side)resetCalibration();side=m.side;
   if(phase==='calibrate'&&!postureOK(config,m))return invalid('Revisa la posición inicial y el ángulo de cámara indicados para «'+config.name+'».',t);
   if(phase==='calibrate'&&config.initialArm){const arms=m.arms||[m.arm];if(arms.some(a=>!Number.isFinite(a)||a<config.initialArm[0]||a>config.initialArm[1]))return invalid('La posición inicial del brazo no coincide con esta variante. '+config.start+' Revisa la referencia sin forzar la articulación.',t);}
   // Strong foreshortening or landmark drift makes this projected knee angle
   // unreliable even when the detector reports high confidence. Abstain rather
   // than interpreting the changed skeleton as a technique correction.
   if(phase==='track'&&config.segmentStability&&baseSegments&&m.segmentRatios?.some((value,i)=>value<baseSegments[i]*.6||value>baseSegments[i]*1.8))return invalid('No puedo medir la pierna con fiabilidad: cambia demasiado su proyección o el equipo la oculta. Reencuadra de perfil y mantén el teléfono fijo.',t);
   validFrames++;if(previousValid&&gap<=350)visibleMs+=gap;lastValid=t;previousValid=true;
   filtered=filtered===null?m.value:filtered*.55+m.value*.45;
   let {rest,peak}=thresholds(m);
   if(phase==='calibrate'){
    if(!config.adaptive&&!rest){neutralSince=null;return output({tracking:true,phase:'Posición inicial',message:config.start+' No fuerces el recorrido para alcanzar un número.',cue:null});}
    if(neutralSince===null||Math.abs(m.tilt-neutralTilt)>3||Math.abs(filtered-neutralValue)>(config.unit==='°'?8:10)){neutralSince=t;neutralTilt=m.tilt;neutralValue=filtered;}
    baseTilt=m.tilt;baseArm=m.arm;baseArms=m.arms;baseKnee=m.kneeAngle;baseHead=m.headTilt;baseValue=filtered;baseSegments=m.segmentRatios;
    if(t-neutralSince<700)return output({tracking:true,phase:'Preparando seguimiento',message:'Mantén un instante la posición inicial y el teléfono fijo.',cue:null});
    phase='track';resetMotion();({rest,peak}=thresholds(m));
   }
   if(config.metric!=='guide'){min=min===null?filtered:Math.min(min,filtered);max=max===null?filtered:Math.max(max,filtered);}
   if(config.count!==false){
    if(stage==='rest'&&rest)armed=true;
    if(stage==='rest'&&!rest&&armed&&cycleStart===null)cycleStart=t;
    const target=stage==='rest'?peak:rest;
    if(target){if(atThreshold===null)atThreshold=t;if(t-atThreshold>=150){if(stage==='rest'&&cycleStart!==null){stage='return';atThreshold=null;}else if(stage==='return'){const duration=t-cycleStart;if(duration>=800&&duration<=15000){reps++;if(duration<1400)lastFast=t;}resetMotion();}}}else atThreshold=null;
    if(cycleStart!==null&&t-cycleStart>15000)resetMotion();
   }
   const candidates={torso:Math.abs(m.tilt-baseTilt)>12,arm:baseArms&&m.arms?m.arms.some((v,i)=>Math.abs(v-baseArms[i])>25):Number.isFinite(m.arm)&&Number.isFinite(baseArm)&&Math.abs(m.arm-baseArm)>25,asymmetry:m.asymmetry>25,knee:Number.isFinite(baseKnee)&&Number.isFinite(m.kneeAngle)&&baseKnee-m.kneeAngle>25,calfKnee:Number.isFinite(baseKnee)&&Number.isFinite(m.kneeAngle)&&Math.abs(m.kneeAngle-baseKnee)>18,head:Number.isFinite(m.headTilt)&&Number.isFinite(baseHead)&&Math.abs(m.headTilt-baseHead)>12,plankLow:m.hipOffset>.12,plankHigh:m.hipOffset<-.16,fast:t-lastFast<2200};
   const candidate=config.cues.find(code=>candidates[code])||'';
   if(candidate!==cueId){cueId=candidate;cueSince=t;activeCue='';}
   if(candidate&&t-cueSince>=400&&activeCue!==candidate){observations[candidate]=(observations[candidate]||0)+1;activeCue=candidate;}
   const cue=activeCue||null;
   const message=cue?CUES[cue]:config.count===false?config.setup:'Sigue un recorrido cómodo y controlado. Esta medición parcial no confirma que la técnica sea correcta.';
   return output({tracking:true,phase:config.hold?'Sostén observado':config.count===false?'Observación parcial':stage==='return'?'Regreso':cycleStart!==null?'Movimiento':'Posición inicial',cue,message});
  }
  function summary(){return {version:2,mode:id,exercise:config.name,equipment:config.equipment,view:config.view,side:requestedSide,calibrated:phase==='track',counted:config.count!==false,hold:!!config.hold,repetitions:reps,durationSeconds:Math.round(first===null?0:((last??first)-first)/1000),visibleSeconds:Math.round(visibleMs/1000),validFrames,totalFrames:frames,estimatedAngleMin:config.unit==='°'&&min!==null?Math.round(min):null,estimatedAngleMax:config.unit==='°'&&max!==null?Math.round(max):null,measurement:{label:config.label,unit:config.unit,min:min===null?null:Math.round(min),max:max===null?null:Math.round(max)},observations:Object.entries(observations).map(([code,count])=>({code,count,text:CUES[code]})),scope:config.limits};}
  return {process,summary};
 }
 return {MODES,CUES,angle,measure,createTracker,resolveExercise:catalog.resolve};
});

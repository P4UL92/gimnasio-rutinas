// One transferred bitmap at a time; inference never runs on the interface thread.
let detector=null,ready=false;
self.onmessage=async event=>{
 const message=event.data;
 if(message.type==='init'){
  try{
   const {FilesetResolver,PoseLandmarker}=await import('./assets/pose/vision.js');
   const files=await FilesetResolver.forVisionTasks(new URL('./assets/pose',self.location.href).href,true);
   detector=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('./assets/pose/pose_landmarker_lite.task',self.location.href).href,delegate:'CPU'},runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.6,minPosePresenceConfidence:.6,minTrackingConfidence:.6});
   ready=true;self.postMessage({type:'ready'});
  }catch(_){self.postMessage({type:'error',message:'No se pudo cargar el detector local. Actualiza Android System WebView y vuelve a intentarlo.'});}
 }else if(message.type==='frame'){
  const bitmap=message.bitmap;
  try{
   if(!ready||!detector)throw Error();
   const started=performance.now(),result=detector.detectForVideo(bitmap,message.timestamp);
   self.postMessage({type:'pose',timestamp:message.timestamp,width:bitmap.width,height:bitmap.height,latencyMs:performance.now()-started,poseCount:result.landmarks.length,points:result.landmarks.length===1?result.landmarks[0].map(p=>({x:p.x,y:p.y,visibility:p.visibility??0,presence:p.presence??0})):[]});
  }catch(_){self.postMessage({type:'error',message:'El detector no pudo analizar la imagen. Detén la cámara y vuelve a intentarlo.'});}
  finally{bitmap?.close();}
 }
};

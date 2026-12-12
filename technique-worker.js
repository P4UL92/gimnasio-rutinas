// One transferred bitmap at a time; inference never runs on the interface thread.
let detector=null,faceDetector=null,framing=null,verifyHead=false,ready=false;
self.onmessage=async event=>{
 const message=event.data;
 if(message.type==='init'){
  try{
   await import('./technique-framing.js');framing=self.RendoTechniqueFraming;
   const {FilesetResolver,PoseLandmarker,FaceDetector}=await import('./assets/pose/vision.js');
   const files=await FilesetResolver.forVisionTasks(new URL('./assets/pose',self.location.href).href,true);
   detector=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('./assets/pose/pose_landmarker_lite.task',self.location.href).href,delegate:'CPU'},runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.6,minPosePresenceConfidence:.6,minTrackingConfidence:.6});
   verifyHead=message.verifyHead===true;
   // MediaPipe 1.3 consumes ModuleFactory. Give the second task an unchanged
   // loader at a distinct URL; both tasks reuse the same pinned WASM binary.
   if(verifyHead)faceDetector=await FaceDetector.createFromOptions({...files,wasmLoaderPath:new URL('./assets/pose/vision_face_wasm_module_internal.js',self.location.href).href},{baseOptions:{modelAssetPath:new URL('./assets/pose/blaze_face_short_range.tflite',self.location.href).href,delegate:'CPU'},runningMode:'IMAGE',minDetectionConfidence:.65});
   ready=true;self.postMessage({type:'ready'});
  }catch(_){self.postMessage({type:'error',message:'No se pudo cargar el detector local. Actualiza Android System WebView y vuelve a intentarlo.'});}
 }else if(message.type==='frame'){
  const bitmap=message.bitmap;
  try{
   if(!ready||!detector)throw Error();
   const started=performance.now(),result=detector.detectForVideo(bitmap,message.timestamp);
   const raw=result.landmarks.length===1?result.landmarks[0].map(p=>({x:p.x,y:p.y,visibility:p.visibility??0,presence:p.presence??0})):[];
   let observed={points:framing.bodyOnly(raw),headVerified:false};
   if(verifyHead&&raw.length){const crop=framing.headCrop(raw,bitmap.width,bitmap.height);if(crop){const head=await createImageBitmap(bitmap,crop.x,crop.y,crop.width,crop.height,{resizeWidth:crop.outputWidth,resizeHeight:crop.outputHeight});try{observed=framing.verifyHead(raw,bitmap.width,bitmap.height,crop,faceDetector.detect(head).detections);}finally{head.close();}}}
   self.postMessage({type:'pose',timestamp:message.timestamp,width:bitmap.width,height:bitmap.height,latencyMs:performance.now()-started,poseCount:result.landmarks.length,...observed,headAnalysis:verifyHead?'required':'not_used'});
  }catch(_){self.postMessage({type:'error',message:'El detector no pudo analizar la imagen. Detén la cámara y vuelve a intentarlo.'});}
  finally{bitmap?.close();}
 }
};

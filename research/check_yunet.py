"""Research only: independent face localization, not identity recognition."""
import cv2,json,math,hashlib,urllib.request
from pathlib import Path
root=Path(__file__).resolve().parents[1]
directory=root/'.git/native-validation/real-motion'
sources=json.loads((root/'research/real-motion-sources.json').read_text(encoding='utf-8'))['sources']
model=directory/'yunet.onnx'
if not model.exists():model.write_bytes(urllib.request.urlopen('https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx',timeout=30).read())
if hashlib.sha256(model.read_bytes()).hexdigest()!='8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4':raise RuntimeError('Research model checksum mismatch')
detector=cv2.FaceDetectorYN.create(str(directory/'yunet.onnx'),'',(320,320),.6,.3,5000)
results=[]
for identifier in ['wger-137','commons-lat-pulldown','commons-hack-segment','commons-press-segment','wger-213']:
    source=next(s for s in sources if s['id']==identifier)
    trace=json.loads((directory/(identifier+'-trace.json')).read_text())
    video=cv2.VideoCapture(str(directory/source['file']))
    for f in trace['frames'][::5]:
        video.set(cv2.CAP_PROP_POS_MSEC,f['time']*1000)
        ok,frame=video.read()
        if not ok:raise RuntimeError('Video decode failed')
        h,w=frame.shape[:2];scale=min(1,640/w,640/h)
        frame=cv2.resize(frame,(round(w*scale),round(h*scale)));h,w=frame.shape[:2]
        detector.setInputSize((w,h));_,faces=detector.detect(frame)
        faces=[] if faces is None else faces.tolist()
        nose=f['points'][0] if len(f['points'])==33 else None
        matched=bool(nose) and any(x<=nose['x']*w<=x+fw and y<=nose['y']*h<=y+fh for x,y,fw,fh,*rest in faces)
        results.append({'source':identifier,'time':f['time'],'faces':faces,'matched':matched,'poseCount':f['poseCount']})
    video.release()
report={'production':False,'model':'YuNet 2023mar','confidence':.6,'results':results}
(directory/'yunet-research.json').write_text(json.dumps(report,indent=2))
for identifier in dict.fromkeys(r['source'] for r in results):
    rows=[r for r in results if r['source']==identifier]
    print(json.dumps({'source':identifier,'samples':len(rows),'matched':sum(r['matched'] for r in rows),'faceFrames':sum(bool(r['faces']) for r in rows)}),flush=True)

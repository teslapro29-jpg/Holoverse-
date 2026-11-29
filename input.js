// Kirish: pointer/touch (asosiy) va ixtiyoriy MediaPipe qo'l kuzatuvi (CDN'dan, faqat tugma bosilganda).
export class Input{
  constructor(el){this.q=[];this.p=new Map();this.lm=null;this.h=null;this.t=-1;this.n=0;this.delegate='';this.state='o‘chiq';
    const uv=e=>{const r=el.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width,y:1-(e.clientY-r.top)/r.height};};
    el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);this.p.set(e.pointerId,uv(e));});
    el.addEventListener('pointermove',e=>{const o=this.p.get(e.pointerId);if(!o)return;const c=uv(e);
      this.q.push({x:c.x,y:c.y,dx:c.x-o.x,dy:c.y-o.y});this.p.set(e.pointerId,c);});
    for(const t of['pointerup','pointercancel'])el.addEventListener(t,e=>this.p.delete(e.pointerId));}
  async startHand(video){
    this.stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}}});
    video.srcObject=this.stream;await video.play();
    const B='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',{FilesetResolver,HandLandmarker}=await import(B);
    const fs=await FilesetResolver.forVisionTasks(B+'/wasm'),
      M='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
      mk=d=>HandLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:M,delegate:d},runningMode:'VIDEO',numHands:1});
    let d=new URLSearchParams(location.search).get('delegate')==='cpu'?'CPU':'GPU';
    try{this.lm=await mk(d);}catch(e){d='CPU';this.lm=await mk(d);}
    this.delegate=d;this.state='yoqilgan ('+d+')';
  }
  poll(video,now){
    if(!this.lm||video.readyState<2||video.currentTime===this.t||now-this.n<33)return; // ~30 Hz
    this.t=video.currentTime;this.n=now;
    const r=this.lm.detectForVideo(video,now);
    if(r.landmarks.length){const l=r.landmarks[0][9],rx=1-l.x,ry=1-l.y,h=this.h,
        x=h?h.x+(rx-h.x)*.5:rx,y=h?h.y+(ry-h.y)*.5:ry;
      if(h)this.q.push({x,y,dx:x-h.x,dy:y-h.y});this.h={x,y};}else this.h=null;
  }
  take(){const q=this.q;this.q=[];return q;}
}

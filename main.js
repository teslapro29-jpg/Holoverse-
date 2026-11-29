import{initGL}from'./gl.js';import{Fluid}from'./solver.js';import{Input}from'./input.js';
const $=s=>document.querySelector(s),cv=$('#c'),info=$('#info'),btn=$('#hand'),vid=$('#v'),msg=$('#msg');
const Q=[{s:128,d:512,i:20},{s:96,d:384,i:14},{s:64,d:256,i:8}]; // sifat darajalari
const hsv=(h,s,v)=>{const f=n=>{const k=(n+h*6)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1));};return[f(5),f(3),f(1)];};
const{gl,caps}=initGL(cv);
if(!gl||!caps.rgba16fRenderable){
  msg.style.display='grid';
  msg.textContent=(!gl?'Bu brauzerda WebGL2 yo‘q.':'Bu qurilma RGBA16F teksturaga chizishni qo‘llamaydi.')+'\n\n'+JSON.stringify(caps,null,1);
}else{
  const input=new Input(cv);let fl,lvl=0,hue=Math.random(),last=0,acc=0,n=0,fps=0,warm=true,raf=0;
  const size=()=>{const d=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(cv.clientWidth*d);cv.height=Math.round(cv.clientHeight*d);};
  const build=()=>{size();fl=fl||new Fluid(gl);fl.resize(cv.width,cv.height);fl.setRes(Q[lvl].s,Q[lvl].d);};
  const hud=()=>{info.textContent=`${caps.gpu}\nFPS ${fps}, sim ${Q[lvl].s}, boya ${Q[lvl].d}\nqo‘l: ${input.state}`;};
  const burst=()=>{for(let i=0;i<3;i++){const a=Math.random()*6.28;fl.splat(.3+Math.random()*.4,.3+Math.random()*.4,Math.cos(a)*.02,Math.sin(a)*.02,hsv(Math.random(),1,1).map(v=>v*.3));}};
  const frame=t=>{raf=requestAnimationFrame(frame);
    const dt=Math.min((t-last)/1000||.016,.033);last=t;
    input.poll(vid,t);
    for(const s of input.take()){hue=(hue+.004)%1;fl.splat(s.x,s.y,s.dx,s.dy,hsv(hue,1,1).map(v=>v*.15));}
    fl.step(dt,Q[lvl].i);fl.draw();
    acc+=dt;n++;
    if(acc>=2){ // har 2 soniyada kadr vaqtini baholaydi, faqat pastga tushiradi
      const ms=acc/n*1000;fps=Math.round(n/acc);
      if(!warm&&ms>24&&lvl<Q.length-1){lvl++;fl.setRes(Q[lvl].s,Q[lvl].d);}
      warm=false;acc=n=0;hud();}
  };
  build();burst();hud();raf=requestAnimationFrame(frame);
  addEventListener('resize',()=>{build();});
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);});
  cv.addEventListener('webglcontextrestored',()=>{fl=null;build();raf=requestAnimationFrame(frame);});
  btn.onclick=async()=>{btn.disabled=true;btn.textContent='Yuklanmoqda';
    try{await input.startHand(vid);btn.textContent='Qo‘l kamerasi yoqilgan';}
    catch(e){input.state='xato: '+(e.message||e);btn.disabled=false;btn.textContent='Qayta urinish';}hud();};
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw-fluid.js',{scope:'./'}).catch(()=>{});

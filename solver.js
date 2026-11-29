// Stam usulidagi GPU suyuqlik: curl, vorticity, divergence, Jacobi bosim, gradient, advection.
const VS=`#version 300 es
out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const HD=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 vUv;out vec4 o;uniform vec2 tx;
`;
const N=`vec2(tx.x,0)`,M=`vec2(0,tx.y)`;
const S={
curl:`uniform sampler2D u;void main(){float L=texture(u,vUv-${N}).y,R=texture(u,vUv+${N}).y,B=texture(u,vUv-${M}).x,T=texture(u,vUv+${M}).x;o=vec4(.5*(R-L-T+B),0,0,1);}`,
vort:`uniform sampler2D u,c;uniform float k,dt;void main(){float L=texture(c,vUv-${N}).x,R=texture(c,vUv+${N}).x,B=texture(c,vUv-${M}).x,T=texture(c,vUv+${M}).x,C=texture(c,vUv).x;vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+1e-4;f*=k*C;f.y=-f.y;o=vec4(clamp(texture(u,vUv).xy+f*dt,-1000.,1000.),0,1);}`,
div:`uniform sampler2D u;void main(){vec2 C=texture(u,vUv).xy;float L=texture(u,vUv-${N}).x,R=texture(u,vUv+${N}).x,T=texture(u,vUv+${M}).y,B=texture(u,vUv-${M}).y;if(vUv.x-tx.x<0.)L=-C.x;if(vUv.x+tx.x>1.)R=-C.x;if(vUv.y+tx.y>1.)T=-C.y;if(vUv.y-tx.y<0.)B=-C.y;o=vec4(.5*(R-L+T-B),0,0,1);}`,
scale:`uniform sampler2D t;uniform float v;void main(){o=texture(t,vUv)*v;}`,
jac:`uniform sampler2D p,d;void main(){float L=texture(p,vUv-${N}).x,R=texture(p,vUv+${N}).x,B=texture(p,vUv-${M}).x,T=texture(p,vUv+${M}).x;o=vec4((L+R+B+T-texture(d,vUv).x)*.25,0,0,1);}`,
grad:`uniform sampler2D p,u;void main(){float L=texture(p,vUv-${N}).x,R=texture(p,vUv+${N}).x,B=texture(p,vUv-${M}).x,T=texture(p,vUv+${M}).x;o=vec4(texture(u,vUv).xy-vec2(R-L,T-B),0,1);}`,
adv:`uniform sampler2D u,s;uniform float dt,dis;void main(){o=texture(s,vUv-dt*texture(u,vUv).xy*tx)/(1.+dis*dt);}`,
spl:`uniform sampler2D t;uniform float ar,r;uniform vec2 pt;uniform vec3 col;void main(){vec2 p=vUv-pt;p.x*=ar;o=vec4(texture(t,vUv).xyz+exp(-dot(p,p)/r)*col,1);}`,
disp:`uniform sampler2D t;void main(){vec3 c=texture(t,vUv).rgb;c=c/(1.+c*.35);o=vec4(pow(c,vec3(.85)),1);}`
};
export class Fluid{
  constructor(gl){this.gl=gl;this.P={};this.W=1;this.H=1;for(const k in S)this.P[k]=this.mk(S[k]);}
  mk(fs){const gl=this.gl,p=gl.createProgram();
    for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,HD+fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);
      if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const nm=gl.getActiveUniform(p,i).name;u[nm]=gl.getUniformLocation(p,nm);}
    return{p,u};}
  fbo(w,h){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);
    const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    return{t,f,w,h,tx:[1/w,1/h]};}
  dbl(w,h){return{r:this.fbo(w,h),w:this.fbo(w,h),swap(){[this.r,this.w]=[this.w,this.r];}};}
  free(){const gl=this.gl,d=x=>{if(x){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f);}};
    for(const k of['vel','dye','pre']){if(this[k]){d(this[k].r);d(this[k].w);}}d(this.cur);d(this.dv);}
  resize(w,h){this.W=w;this.H=h;}
  setRes(s,d){this.free();const a=this.W/this.H,r=n=>a>=1?[Math.round(n*a),n]:[n,Math.round(n/a)],[sw,sh]=r(s),[dw,dh]=r(d);
    this.vel=this.dbl(sw,sh);this.dye=this.dbl(dw,dh);this.pre=this.dbl(sw,sh);this.cur=this.fbo(sw,sh);this.dv=this.fbo(sw,sh);}
  run(n,tg,tex,v){const gl=this.gl,p=this.P[n],U=p.u;gl.useProgram(p.p);let i=0;
    for(const k in tex){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[k].t);gl.uniform1i(U[k],i++);}
    for(const k in v){const x=v[k];if(U[k]==null)continue;x.length===2?gl.uniform2fv(U[k],x):x.length===3?gl.uniform3fv(U[k],x):gl.uniform1f(U[k],x);}
    gl.bindFramebuffer(gl.FRAMEBUFFER,tg?tg.f:null);gl.viewport(0,0,tg?tg.w:this.W,tg?tg.h:this.H);gl.drawArrays(gl.TRIANGLES,0,3);}
  splat(x,y,dx,dy,col){const ar=this.W/this.H,v=this.vel,d=this.dye;
    this.run('spl',v.w,{t:v.r},{ar,r:.0035,pt:[x,y],col:[dx*6000,dy*6000,0]});v.swap();
    this.run('spl',d.w,{t:d.r},{ar,r:.0035,pt:[x,y],col});d.swap();}
  step(dt,it){const V=this.vel,D=this.dye,P=this.pre,tx=V.r.tx;
    this.run('curl',this.cur,{u:V.r},{tx});
    this.run('vort',V.w,{u:V.r,c:this.cur},{tx,k:30,dt});V.swap();
    this.run('div',this.dv,{u:V.r},{tx});
    this.run('scale',P.w,{t:P.r},{v:.8});P.swap();
    for(let i=0;i<it;i++){this.run('jac',P.w,{p:P.r,d:this.dv},{tx});P.swap();}
    this.run('grad',V.w,{p:P.r,u:V.r},{tx});V.swap();
    this.run('adv',V.w,{u:V.r,s:V.r},{tx,dt,dis:.2});V.swap();
    this.run('adv',D.w,{u:V.r,s:D.r},{tx,dt,dis:1});D.swap();}
  draw(){this.run('disp',null,{t:this.dye.r},{});}
}

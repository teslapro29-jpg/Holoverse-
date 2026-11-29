// WebGL2 kontekst va imkoniyatlarni qurilmada o'lchaydi (taxmin qilmaydi).
export function initGL(canvas){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
  if(!gl)return{gl:null,caps:{webgl2:false}};
  const ext=n=>!!gl.getExtension(n),dbg=gl.getExtension('WEBGL_debug_renderer_info');
  const caps={webgl2:true,colorBufferFloat:ext('EXT_color_buffer_float'),colorBufferHalfFloat:ext('EXT_color_buffer_half_float'),
    floatLinear:ext('OES_texture_float_linear'),maxTex:gl.getParameter(gl.MAX_TEXTURE_SIZE),
    gpu:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'noma\u2019lum'};
  caps.rgba16fRenderable=probe(gl);
  return{gl,caps};
}
function probe(gl){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,4,4,0,gl.RGBA,gl.HALF_FLOAT,null);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.deleteTexture(t);return ok;
}

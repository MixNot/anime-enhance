// One pass, separable Catmull-Rom. The four central texels cap ringing
// at flat colour boundaries. Contrast weighting limits sharpening of noise.
const vert = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const frag = `#version 300 es
precision highp float;
uniform sampler2D frame;
uniform vec2 size;
uniform vec4 params;
in vec2 uv;
out vec4 color;
vec4 cubic(float t){
 return vec4(0.,1.,0.,0.) + t*(vec4(-.5,0.,.5,0.)+t*(vec4(1.,-2.5,2.,-.5)+t*vec4(-.5,1.5,-1.5,.5)));
}
vec3 readAt(vec2 xy){return textureLod(frame,xy,0.).rgb;}
void main(){
 vec2 st=uv; float split=params.y;
 if(params.z>.5){
   st=vec2(fract(uv.x*2.),(uv.y-.25)*2.);
   if(st.y<0.||st.y>1.){color=vec4(.06,.06,.09,1.);return;}
   split=.5;
 }
 if(split>0. && split<1. && abs(uv.x-split)<1./params.w){color=vec4(.81,.75,1.,1.);return;}
 vec3 base=readAt(st);
 if(uv.x<split || params.x==0.){color=vec4(base,1.);return;}
 vec2 pixel=st*size-.5, f=fract(pixel);
 vec4 a=cubic(f.x), b=cubic(f.y);
 vec2 p=floor(pixel)+.5;
 vec3 lo=vec3(1.),hi=vec3(0.),v=vec3(0.);
 for(int j=0;j<4;j++){
  vec3 row=vec3(0.);
  for(int i=0;i<4;i++){
   vec3 c=readAt((p+vec2(i-1,j-1))/size);
   row+=a[i]*c;
   if(i>0&&i<3&&j>0&&j<3){lo=min(lo,c);hi=max(hi,c);}
  }
  v+=row*b[j];
 }
 float contrast=dot(hi-lo,vec3(.2126,.7152,.0722));
 vec3 sharp=v+(v-base)*(.85*smoothstep(.03,.25,contrast));
 color=vec4(mix(base,clamp(sharp,lo,hi),params.x),1.);
}`;
export class LightPass {
  constructor(canvas, fail) {
    const gl = (this.gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
    }));
    if (!gl) throw Error("WEBGL_UNAVAILABLE");
    canvas.addEventListener("webglcontextlost", () => fail(Error("GPU_LOST")), {
      once: true,
    });
    const program = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
    for (const key of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
    gl.uniform2f(
      gl.getUniformLocation(program, "size"),
      canvas.width / 2,
      canvas.height / 2,
    );
    this.params = gl.getUniformLocation(program, "params");
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  render(video, data, newFrame) {
    const gl = this.gl;
    if (newFrame)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        video,
      );
    gl.uniform4fv(this.params, data);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!this.ready && gl.getError() !== gl.NO_ERROR)
      throw Error("WEBGL_FRAME");
    this.ready = true;
    // Poll a fence without blocking the main thread. Never queue stale frames.
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    return new Promise((resolve, reject) => {
      const check = () => {
        if (!this.gl) return resolve();
        const status = gl.clientWaitSync(fence, 0, 0);
        if (status === gl.TIMEOUT_EXPIRED) return setTimeout(check, 2);
        gl.deleteSync(fence);
        if (status === gl.WAIT_FAILED) reject(Error("GPU_LOST"));
        else resolve();
      };
      setTimeout(check, 1);
    });
  }
  dispose() {
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.gl = null;
  }
}
export const lightSample = `
 let dim=vec2f(textureDimensions(enhanced));
 let px=sampleUV*dim-.5;
 let t=fract(px);
 let wx=cubic(t.x);
 let wy=cubic(t.y);
 let center=floor(px)+.5;
 var lo=vec3f(1);
 var hi=vec3f(0);
 var v=vec3f(0);
 for(var j=0;j<4;j++){
   var row=vec3f(0);
   for(var i=0;i<4;i++){
     let c=textureSampleLevel(enhanced,imageSampler,(center+vec2f(f32(i-1),f32(j-1)))/dim,0).rgb;
     row+=wx[i]*c;
     if(i>0&&i<3&&j>0&&j<3){lo=min(lo,c);hi=max(hi,c);}
   }
   v+=row*wy[j];
 }
 let contrast=dot(hi-lo,vec3f(.2126,.7152,.0722));
 let processed=clamp(v+(v-source)*(.85*smoothstep(.03,.25,contrast)),lo,hi);`;
export const cubic = `fn cubic(t:f32)->vec4f{
 return vec4f(0,1,0,0)+t*(vec4f(-.5,0,.5,0)+t*(vec4f(1,-2.5,2,-.5)+t*vec4f(-.5,1.5,-1.5,.5)));
}`;

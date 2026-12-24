import { ART, BLINK_PATCH, type Pose } from "./rig";

/** Anything that can draw a pose. The component depends on this, not on WebGL. */
export interface CharacterRenderer {
  draw(pose: Pose): void;
  dispose(): void;
}

/** Room around the drawing so the scarf can move without being cropped. */
export const BLEED = 24;

const VERT = `attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}`;

// One texture, bent. Each block moves a soft-edged region of the original illustration.
const FRAG = `precision highp float;
varying vec2 v;uniform sampler2D art,lids;uniform float breath,lean,tilt,hx,hy,scarf,cup,blink;
const vec2 SIZE=vec2(${ART.width}.,${ART.height}.);
float s(float a,float b,float x){return smoothstep(a,b,x);}
void main(){
  vec2 p=v*(SIZE+${2 * BLEED}.)-${BLEED}.;
  p.x-=lean*pow(clamp((1470.-p.y)/1470.,0.,1.),1.6);
  p.y+=breath*2.4*(1.-s(300.,900.,p.y));
  float arm=exp(-dot((p-vec2(430.,370.))/vec2(66.,92.),(p-vec2(430.,370.))/vec2(66.,92.)));
  p.y+=cup*arm;
  float tail=s(560.,900.,p.y)*(1.-s(985.,1060.,p.y))*exp(-pow((p.x-372.)/72.,2.));
  p.x-=scarf*tail;
  float head=1.-s(170.,300.,p.y);
  vec2 n=vec2(285.,235.);vec2 q=p-n;
  float c=cos(-tilt*head),d=sin(-tilt*head);
  p=n+vec2(c*q.x-d*q.y,d*q.x+c*q.y)-vec2(hx,hy)*head*.6;
  vec2 f=(p-vec2(252.,128.))/vec2(84.,88.);
  p-=vec2(hx,hy)*.55*exp(-dot(f,f)*1.3);
  vec2 uv=p/SIZE;
  vec4 col=texture2D(art,uv);
  vec2 b=(p-vec2(${BLINK_PATCH.x.toFixed(1)},${BLINK_PATCH.y.toFixed(1)}))/vec2(${BLINK_PATCH.width.toFixed(1)},${BLINK_PATCH.height.toFixed(1)});
  float inside=step(0.,b.x)*step(b.x,1.)*step(0.,b.y)*step(b.y,1.);
  col=mix(col,texture2D(lids,clamp(b,0.,1.)),blink*inside);
  col*=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  gl_FragColor=col;
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("no shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
  return shader;
}

export function createWebglRenderer(canvas: HTMLCanvasElement, art: HTMLImageElement, lids: HTMLImageElement): CharacterRenderer {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) throw new Error("WebGL is not available");
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  [art, lids].forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  });
  const at = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform1i(at("art"), 0);
  gl.uniform1i(at("lids"), 1);
  const u = { breath: at("breath"), lean: at("lean"), headTilt: at("tilt"), headX: at("hx"), headY: at("hy"), scarf: at("scarf"), cup: at("cup"), blink: at("blink") };

  return {
    draw(pose) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      for (const key of Object.keys(u) as (keyof Pose)[]) gl.uniform1f(u[key], pose[key]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteProgram(program);
    },
  };
}

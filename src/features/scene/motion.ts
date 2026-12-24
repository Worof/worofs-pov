import { PAINTING } from "./painting";

const VERTEX = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";

/**
 * Moves parts of the painting by a pixel or two. `mask` says what moves: red is the river, green the scarf,
 * blue the leaves. The feluccas and her breathing are small soft areas worked out here. Her face never moves.
 */
const FRAGMENT = `precision highp float;varying vec2 v;uniform sampler2D art,mask;uniform float t;
const vec2 S=vec2(${PAINTING.width}.,${PAINTING.height}.);
float spot(vec2 q,vec2 c,vec2 r){vec2 d=(q-c)/r;return smoothstep(1.,.45,length(d));}
void main(){vec2 q=v*S;vec4 m=texture2D(mask,v);vec2 o=vec2(0.);
float near=clamp((q.y-495.)/300.,0.,1.);float w=m.r*(.25+near);
o.x+=w*(sin(q.y*.42-t*1.5+sin(q.x*.013+t*.4)*2.)*1.5+sin(q.y*.17+q.x*.03+t*1.1)*1.3);
o.y+=w*(sin(q.x*.05+q.y*.21+t*1.7)*1.1);
o.x+=m.b*(sin(t*.9+q.x*.011+q.y*.017)*1.9+sin(t*2.1+q.x*.05+q.y*.04)*.7);
o.y+=m.b*sin(t*1.2+q.x*.03)*.8;
o.x+=m.g*(sin(t*1.25-q.y*.021)*3.2+sin(t*2.3-q.y*.05)*1.1);
float b1=spot(q,vec2(884.,440.),vec2(52.,105.));float b2=spot(q,vec2(1568.,480.),vec2(46.,80.));
o.x+=b1*sin(t*.8)*(530.-q.y)*.012+b2*sin(t*.7+2.)*(540.-q.y)*.012;
o.y+=b1*sin(t*1.1)*1.+b2*sin(t*1.+1.)*.9;
o.y+=spot(q,vec2(425.,500.),vec2(120.,120.))*sin(t*1.45)*.9;
gl_FragColor=vec4(texture2D(art,v+o/S).rgb,1.);}`;

export interface Motion { draw(seconds: number): void; dispose(): void }

function compile(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/** Returns null when the browser has no WebGL; the still painting stays in view. */
export function createMotion(canvas: HTMLCanvasElement, art: HTMLImageElement, mask: HTMLImageElement): Motion | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  const program = gl && compile(gl);
  if (!gl || !program) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  [art, mask].forEach((image, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  });
  gl.uniform1i(gl.getUniformLocation(program, "art"), 0);
  gl.uniform1i(gl.getUniformLocation(program, "mask"), 1);
  const t = gl.getUniformLocation(program, "t");
  return {
    draw(seconds) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(t, seconds);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose: () => gl.deleteProgram(program),
  };
}

// Studio lights reflected in silver. Mesh data is an indexed export from Blender.
// Each vertex packs position, smooth normal and baked ambient occlusion in 10 bytes.
const vertex = `
attribute vec3 position;
attribute vec3 normal;
attribute float exposure;
uniform vec3 turn;
varying vec3 n;
varying vec3 p;
varying float ao;
mat2 rot(float a) {return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 orient(vec3 v) {
  v.xy=rot(turn.x)*v.xy;
  v.yz=rot(turn.y)*v.yz;
  v.xy=rot(turn.z)*v.xy;
  return v;
}
void main() {
  p=orient(position/16384.);
  n=orient(normal);
  ao=exposure;
  gl_Position=vec4(p*vec3(.605,.758,-.55),1.);
}`;

const fragment = `
precision highp float;
varying vec3 n;
varying vec3 p;
varying float ao;
// Soft rectangular strip lights at three different elevations.
float strip(float x, float at, float w) {
  return 1.-smoothstep(w*.38,w,abs(x-at));
}
void main(){
  vec3 N=normalize(n);
  vec3 v=normalize(vec3(p.xy*.18,-1.));
  vec3 r=reflect(v,N);
  float a=dot(r,normalize(vec3(.24,1.,-.34)))+.08*p.y;
  float b=dot(r,normalize(vec3(1.,-.45,.1)))+.15*p.x;
  float rim=pow(1.-abs(dot(v,N)),2.);
  vec3 tint=vec3(1.,.988,.95);
  vec3 rgb=tint*(.048+.065*N.y+.25*rim);
  rgb+=tint*(strip(a,.67,.29)*1.05+strip(a,-.26,.09)*.64+strip(b,.94,.09)*.7);
  rgb+=vec3(.56,.58,.62)*strip(a,.13,.35)*smoothstep(-.8,.7,r.z);
  rgb+=vec3(1.,.04,.018)*(strip(b,-.75,.27)+strip(a,-.78,.2)*.96)*(.65+rim*.5);
  rgb+=tint*(strip(b,.39,.047)+strip(a,.51,.038))*.63;
  rgb*=ao*ao*.84+.16;
  gl_FragColor=vec4(pow(max(rgb,vec3(0.)),vec3(.84)),1.);
}`;

export function silver(canvas: HTMLCanvasElement, bytes: ArrayBuffer) {
  const gl = canvas.getContext("webgl", {
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const count = new DataView(bytes).getUint32(0, true);
  const offset = 4 + count * 10;
  if (!count || offset >= bytes.byteLength || (bytes.byteLength - offset) % 6 !== 0) return null;
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const data = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, data);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bytes, 4, offset - 4), gl.STATIC_DRAW);
  for (const [name, length, type, normalized, at] of [
    ["position", 3, gl.SHORT, false, 0],
    ["normal", 3, gl.BYTE, true, 6],
    ["exposure", 1, gl.UNSIGNED_BYTE, true, 9],
  ] as const) {
    const id = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(id);
    gl.vertexAttribPointer(id, length, type, normalized, 10, at);
  }
  const index = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
  const faces = new Uint16Array(bytes, offset);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
  const turn = gl.getUniformLocation(program, "turn");
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 1);
  return {
    draw(spin: number, tilt: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(
        turn,
        spin,
        1.065 + tilt + 0.22 * Math.sin(spin),
        0.32 + 0.09 * Math.sin(spin * 1.5),
      );
      gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteBuffer(data);
      gl.deleteBuffer(index);
      gl.deleteProgram(program);
    },
  };
}

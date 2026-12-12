/* CIPRODEC – Modelo 3D de la obra con observaciones del cliente (obra.html).
   - Visor WebGL propio (sin librerías): capas, vistas, corte por altura, girar / zoom / mover.
   - Observaciones: el cliente toca un punto del modelo y deja un comentario; el personal responde
     y marca resuelta. Se guardan en Firestore, colección "observaciones" (ver firestore.rules). */
import * as D from './datos.js';
const esc = D.esc;

/* ===================== VISOR ===================== */
function crearVisor(caja, M) {
  const cv = document.createElement('canvas'); caja.prepend(cv);
  const gl = cv.getContext('webgl', { antialias: true, preserveDrawingBuffer: false });
  if (!gl) throw new Error('Este navegador no tiene WebGL activado.');
  const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const vs = 'attribute vec3 p;attribute vec3 n;uniform mat4 M;uniform mat4 LS;varying vec3 vn;varying vec3 vw;varying vec4 vl;void main(){vn=n;vw=p;vl=LS*vec4(p,1.0);gl_Position=M*vec4(p,1.0);}';
  const fs = PREC + [
    'uniform vec3 c;uniform float cut;uniform float a;uniform float tipo;uniform vec3 eye;uniform vec3 L;uniform sampler2D sm;uniform float usaSombra;',
    'varying vec3 vn;varying vec3 vw;varying vec4 vl;',
    'float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}',
    'float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float unpack(vec4 v){return dot(v,vec4(1.0,1.0/255.0,1.0/65025.0,1.0/16581375.0));}',
    'float sombra(){if(usaSombra<0.5)return 1.0;vec3 q=vl.xyz/vl.w*0.5+0.5;if(q.x<0.0||q.x>1.0||q.y<0.0||q.y>1.0)return 1.0;float s=0.0;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float d=unpack(texture2D(sm,q.xy+vec2(float(i),float(j))/2048.0));s+=(q.z-0.0015>d)?0.0:1.0;}return s/9.0;}',
    'void main(){if(vw.z>cut)discard;vec3 N=normalize(vn);vec3 V=normalize(eye-vw);if(dot(N,V)<0.0)N=-N;',
    'vec3 col=c;float sp=0.0;',
    'if(tipo>0.5&&tipo<1.5){float g=ns(vw.xy*3.0)*0.6+ns(vw.xy*0.6)*0.4;col=c*(0.78+0.4*g);}',            // pasto
    'else if(tipo>1.5&&tipo<2.5){float g=ns(vw.xy*1.3+vw.z);col=c*(0.7+0.55*g);}',                         // follaje
    'else if(tipo>2.5&&tipo<3.5){float w=ns(vw.xy*1.5+vec2(0.0,vw.x*0.2))*0.5+ns(vw.xy*5.0)*0.5;col=mix(c,vec3(0.75,0.88,0.95),0.25*w);sp=0.9;}', // agua
    'else if(tipo>3.5&&tipo<4.5){sp=0.4;col=c*0.9;}',                                                                   // vidrio
    'else if(tipo>4.5&&tipo<5.5){vec2 q=vec2(vw.x+vw.y,vw.z)*4.0;float g=ns(q)*0.7+ns(q*3.1)*0.3;col=c*(0.62+0.7*g);}', // piedra
    'else if(tipo>5.5&&tipo<6.5){float g=ns(vec2(vw.x*0.8+vw.y*0.8,vw.z*30.0+vw.x*12.0));col=c*(0.8+0.35*g);}',        // madera
    'else if(tipo>6.5&&tipo<7.5){col=c*(0.9+0.15*ns(vw.xy*8.0));}',                                          // asfalto
    'else if(tipo>7.5&&tipo<8.5){vec2 f=fract(vw.xy/vec2(0.8,0.6));float j=step(0.97,max(f.x,f.y));col=c*(0.92+0.1*ns(vw.xy*6.0))*(1.0-0.25*j);}', // piso
    'else if(tipo>8.5&&tipo<9.5){col=c*(0.85+0.25*ns(vw.xy*4.0+vw.z*4.0));}',                                // tierra
    'else if(tipo>9.5&&tipo<10.5){col=c*(0.96+0.05*ns(vec2(vw.x+vw.y,vw.z)*6.0));}',                          // revoque
    'else if(tipo>10.5&&tipo<11.5){float fz=fract(vw.z/0.1);float hil=floor(vw.z/0.1);float fx=fract((vw.x+vw.y)/0.3+0.5*hil);col=c*(0.82+0.22*ns(vec2(hil,floor((vw.x+vw.y)/0.3+0.5*hil))*1.7))*(1.0-0.32*smoothstep(0.78,1.0,fz))*(1.0-0.18*step(0.94,fx));}','else if(tipo>13.5){float u=vw.x+vw.y;float rz=vw.z/0.075;float r=floor(rz);float pz=fract(rz);float uu=u/0.25+0.5*mod(r,2.0);float k=floor(uu);float pu=fract(uu);float jt=max(1.0-smoothstep(0.08,0.14,pz),max(1.0-smoothstep(0.02,0.045,pu),1.0-smoothstep(0.02,0.045,1.0-pu)));vec3 b=c*(0.84+0.3*h(vec2(k,r)))*(0.9+0.18*ns(vec2(u*14.0,vw.z*30.0)));col=mix(b,vec3(0.80,0.77,0.71),jt);}','else if(tipo>12.5&&tipo<13.5){float g=ns(vec2((vw.x+vw.y)*55.0,vw.z*0.9))*0.6+ns(vec2((vw.x+vw.y)*9.0,vw.z*6.0))*0.4;col=c*(0.78+0.4*g);}','else if(tipo>11.5&&tipo<12.5){float u=vw.x+vw.y;float rz=vw.z/0.085;float r=floor(rz);float pz=fract(rz);float o=h(vec2(r,3.1))*2.0;float uu=u/0.38+o;float k=floor(uu);float pu=fract(uu);float v=h(vec2(k,r));vec3 tone=mix(vec3(0.40,0.35,0.30),vec3(0.66,0.61,0.54),v);tone=mix(tone,vec3(0.33,0.32,0.31),step(0.8,h(vec2(r,k*1.3))));float j=(1.0-smoothstep(0.0,0.09,pz))+(1.0-smoothstep(0.0,0.03,pu))+(1.0-smoothstep(0.0,0.03,1.0-pu));col=tone*(0.82+0.32*ns(vec2(u*9.0,vw.z*22.0)))*(1.0-0.5*min(j,1.0));}', // teja
    'float d=max(dot(N,L),0.0);float sh=d>0.0?sombra():1.0;float sky=0.5+0.5*N.z;',
    'vec3 amb=col*(0.36+0.16*sky)*vec3(0.95,0.98,1.06);vec3 dif=col*0.62*d*sh*vec3(1.05,1.0,0.93);',
    'vec3 R=reflect(-L,N);float s=pow(max(dot(R,V),0.0),40.0)*sp*sh;float fr=sp*pow(1.0-max(dot(N,V),0.0),3.0);',
    'vec3 o=amb+dif+vec3(s)+fr*vec3(0.55,0.7,0.85);float al=a+(1.0-a)*min(1.0,fr+s);gl_FragColor=vec4(o,al);}'
  ].join('');
  const vsS = 'attribute vec3 p;uniform mat4 LS;varying float z;varying float vz;void main(){vz=p.z;vec4 q=LS*vec4(p,1.0);z=q.z/q.w*0.5+0.5;gl_Position=q;}';
  const fsS = PREC + 'uniform float cut;varying float z;varying float vz;vec4 pack(float d){vec4 e=fract(d*vec4(1.0,255.0,65025.0,16581375.0));e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);return e;}void main(){if(vz>cut)discard;gl_FragColor=pack(z);}';
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const prog = (a, b) => { const o = gl.createProgram(); gl.attachShader(o, sh(gl.VERTEX_SHADER, a)); gl.attachShader(o, sh(gl.FRAGMENT_SHADER, b)); gl.linkProgram(o); return o; };
  const pr = prog(vs, fs), prS = prog(vsS, fsS); gl.useProgram(pr);
  const aP = gl.getAttribLocation(pr, 'p'), aN = gl.getAttribLocation(pr, 'n'), aPS = gl.getAttribLocation(prS, 'p');
  const U = n => gl.getUniformLocation(pr, n);
  const uM = U('M'), uC = U('c'), uCut = U('cut'), uA = U('a'), uT = U('tipo'), uEye = U('eye'), uL = U('L'), uLS = U('LS'), uSm = U('sm'), uUS = U('usaSombra');
  const uLS2 = gl.getUniformLocation(prS, 'LS'), uCut2 = gl.getUniformLocation(prS, 'cut');
  const TIPOS = { pasto: 1, follaje: 2, agua: 3, vidrio: 4, piedra: 5, madera: 6, asfalto: 7, piso: 8, tierra: 9, revoque: 10, teja: 11, laja: 12, listones: 13, ladrillo: 14 };
  const MAT = M.material || {}, SIN_SOMBRA = new Set(M.sinSombra || []), FUERA = new Set(['rio', 'entorno_pasto', 'arbol_tronco', 'arbol_copa']);
  const LUZ = (() => { const v = [-0.42, -0.55, 0.72], l = Math.hypot(...v); return v.map(x => x / l); })();
  /* mapa de sombras (profundidad empaquetada en RGBA) */
  const SM = 2048, tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SM, SM, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer(), rb = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SM, SM);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  const sombraOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  let sombraSucia = true;
  const hex = h => [1, 3, 5].map(i => parseInt(String(h || '#cccccc').substr(i, 2), 16) / 255);
  const mallas = {}; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const k in M.mallas) {
    const P = M.mallas[k].p, I = M.mallas[k].i, n = I.length;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    for (let t = 0; t < n; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      [a, b, c].forEach((q, j) => {
        for (let d = 0; d < 3; d++) { const v = P[q + d]; pos[(t + j) * 3 + d] = v; if (!FUERA.has(k)) { if (v < mn[d]) mn[d] = v; if (v > mx[d]) mx[d] = v; } }
        nor[(t + j) * 3] = nx; nor[(t + j) * 3 + 1] = ny; nor[(t + j) * 3 + 2] = nz;
      });
    }
    const bp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    const bn = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bn); gl.bufferData(gl.ARRAY_BUFFER, nor, gl.STATIC_DRAW);
    mallas[k] = { bp, bn, n, pos, col: hex((M.colores || {})[k]), vis: true, tipo: TIPOS[MAT[k]] || 0 };
  }
  const C = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  const R = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2;
  const cam = { yaw: -0.75, pitch: 0.55, dist: R * 1.6, tx: C[0], ty: C[1], tz: C[2] };
  let corte = 99, cuadro = [], alDibujar = () => {};
  const TF = Math.tan(0.35);
  function base() {
    const cp = Math.cos(cam.pitch);
    const e = [cam.tx + cam.dist * cp * Math.sin(cam.yaw), cam.ty - cam.dist * cp * Math.cos(cam.yaw), cam.tz + cam.dist * Math.sin(cam.pitch)];
    let z = [e[0] - cam.tx, e[1] - cam.ty, e[2] - cam.tz]; let l = Math.hypot(...z); z = z.map(v => v / l);
    let up = [0, 0, 1]; if (cam.pitch > 1.55) up = [-Math.sin(cam.yaw), Math.cos(cam.yaw), 0];
    let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; l = Math.hypot(...x); x = x.map(v => v / l);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return { e, x, y, z };
  }
  function matriz() {
    const W = cv.width, H = cv.height, asp = W / H, f = 1 / TF, near = R * 0.02, far = R * 40;
    const { e, x, y, z } = base();
    const Pm = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += Pm[k * 4 + j] * V[i * 4 + k]; o[i * 4 + j] = s; }
    return o;
  }
  function matLuz() {
    const r = R * 1.15, c = C, z = LUZ, up = [0, 0, 1];
    let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; let l = Math.hypot(...x); x = x.map(v => v / l);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const e = [c[0] + z[0] * r * 2, c[1] + z[1] * r * 2, c[2] + z[2] * r * 2], n = r * 0.5, f = r * 3.5;
    const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
    const P = [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + j] * V[i * 4 + k]; o[i * 4 + j] = s; }
    return o;
  }
  const LSM = matLuz();
  function pasadaSombra() {
    if (!sombraOk) return; gl.useProgram(prS); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SM, SM);
    gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.uniformMatrix4fv(uLS2, false, LSM); gl.uniform1f(uCut2, corte);
    for (const k in mallas) { const m = mallas[k]; if (!m.vis || SIN_SOMBRA.has(k) || FUERA.has(k) && k !== 'arbol_copa' && k !== 'arbol_tronco') continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, m.bp); gl.enableVertexAttribArray(aPS); gl.vertexAttribPointer(aPS, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, m.n); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(pr); sombraSucia = false;
  }
  let raf = 0;
  function dibujar() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (sombraSucia) pasadaSombra();
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      cuadro = matriz(); gl.uniformMatrix4fv(uM, false, cuadro); gl.uniform1f(uCut, corte);
      gl.uniformMatrix4fv(uLS, false, LSM); gl.uniform3fv(uL, LUZ); gl.uniform3fv(uEye, base().e); gl.uniform1f(uUS, sombraOk ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(uSm, 0);
      const ALFA = M.alfa || { losas: 0.55 };
      const orden = Object.keys(mallas).sort((a, b) => (a in ALFA) - (b in ALFA));
      for (const k of orden) {
        const m = mallas[k]; if (!m.vis) continue;
        if (k in ALFA) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(uA, ALFA[k]); }
        else { gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(uA, 1); }
        gl.uniform3fv(uC, m.col); gl.uniform1f(uT, m.tipo);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.bp); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.bn); gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, m.n);
      }
      gl.depthMask(true); alDibujar();
    });
  }
  function medir() { const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.max(1, caja.clientWidth * d); cv.height = Math.max(1, caja.clientHeight * d); dibujar(); }
  const ro = new ResizeObserver(medir); ro.observe(caja);
  /* proyectar un punto del modelo a pixeles de la caja */
  function proyectar(p) {
    if (!cuadro.length) return null;
    const m = cuadro, x = p[0], y = p[1], z = p[2];
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 0) return null;
    return [(cx / cw * 0.5 + 0.5) * caja.clientWidth, (1 - (cy / cw * 0.5 + 0.5)) * caja.clientHeight, p[2] <= corte];
  }
  /* rayo desde un punto de la pantalla: devuelve el punto del modelo tocado (o null) */
  function tocar(px, py) {
    const W = caja.clientWidth, H = caja.clientHeight, asp = W / H, { e, x, y, z } = base();
    const nx = (px / W) * 2 - 1, ny = 1 - (py / H) * 2;
    const d = [0, 1, 2].map(i => -z[i] + x[i] * nx * TF * asp + y[i] * ny * TF);
    let mejor = Infinity;
    for (const k in mallas) {
      const m = mallas[k]; if (!m.vis || FUERA.has(k)) continue; const P = m.pos;
      for (let t = 0; t < m.n * 3; t += 9) {
        const e1x = P[t + 3] - P[t], e1y = P[t + 4] - P[t + 1], e1z = P[t + 5] - P[t + 2];
        const e2x = P[t + 6] - P[t], e2y = P[t + 7] - P[t + 1], e2z = P[t + 8] - P[t + 2];
        const hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x;
        const det = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(det) < 1e-9) continue;
        const f = 1 / det, sx = e[0] - P[t], sy = e[1] - P[t + 1], sz = e[2] - P[t + 2];
        const u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        const v = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (v < 0 || u + v > 1) continue;
        const tt = f * (e2x * qx + e2y * qy + e2z * qz);
        if (tt > 0.01 && tt < mejor && e[2] + d[2] * tt <= corte) mejor = tt;
      }
    }
    return mejor < Infinity ? [0, 1, 2].map(i => +(e[i] + d[i] * mejor).toFixed(3)) : null;
  }
  /* interacción: girar, mover, zoom (mouse y táctil) */
  let arr = null; const dedos = new Map(); let movido = 0;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); arr = { x: e.clientX, y: e.clientY, mover: e.button === 2 || e.shiftKey || dedos.size === 2 }; movido = 0; });
  cv.addEventListener('pointermove', e => {
    if (!arr) return;
    if (dedos.size === 2) {
      const a = [...dedos.values()], d0 = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); dedos.set(e.pointerId, [e.clientX, e.clientY]);
      const b = [...dedos.values()], d1 = Math.hypot(b[0][0] - b[1][0], b[0][1] - b[1][1]); if (d0 > 0 && d1 > 0) cam.dist = Math.min(R * 8, Math.max(R * 0.08, cam.dist * d0 / d1));
    }
    const dx = e.clientX - arr.x, dy = e.clientY - arr.y; arr.x = e.clientX; arr.y = e.clientY; dedos.set(e.pointerId, [e.clientX, e.clientY]); movido += Math.abs(dx) + Math.abs(dy);
    if (arr.mover) { const s = cam.dist * 0.0016, cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw); cam.tx -= (dx * cy + dy * sy * Math.sin(cam.pitch)) * s; cam.ty -= (dx * sy - dy * cy * Math.sin(cam.pitch)) * s; cam.tz += dy * Math.cos(cam.pitch) * s; }
    else { cam.yaw -= dx * 0.008; cam.pitch = Math.min(1.5699, Math.max(-0.2, cam.pitch + dy * 0.006)); }
    dibujar();
  });
  const soltar = e => { dedos.delete(e.pointerId); if (!dedos.size) arr = null; };
  cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);
  cv.addEventListener('wheel', e => { e.preventDefault(); cam.dist = Math.min(R * 8, Math.max(R * 0.08, cam.dist * Math.exp(e.deltaY * 0.0012))); dibujar(); }, { passive: false });
  new MutationObserver(dibujar).observe(document.documentElement, { attributes: true });
  return {
    cv, R, C, cam, dibujar, proyectar, tocar, fueArrastre: () => movido > 6,
    capas(keys, on) { keys.forEach(k => { if (mallas[k]) mallas[k].vis = on; }); sombraSucia = true; dibujar(); },
    vista(v) { cam.yaw = v.yaw; cam.pitch = v.pitch; cam.dist = R * (v.f || 1.6); const t = v.t || C; cam.tx = t[0]; cam.ty = t[1]; cam.tz = t[2]; dibujar(); },
    corte(z) { corte = z; sombraSucia = true; dibujar(); },
    camara() { return { yaw: +cam.yaw.toFixed(3), pitch: +cam.pitch.toFixed(3), dist: +cam.dist.toFixed(2), t: [cam.tx, cam.ty, cam.tz].map(v => +v.toFixed(2)) }; },
    irA(c) { if (!c) return; Object.assign(cam, { yaw: c.yaw, pitch: c.pitch, dist: c.dist, tx: c.t[0], ty: c.t[1], tz: c.t[2] }); dibujar(); },
    alDibujar(f) { alDibujar = f; }
  };
}

/* ===================== PÁGINA ===================== */
const $ = id => document.getElementById(id);
const STAFF = ['admin', 'editor'];
const fecha = iso => { try { return new Date(iso).toLocaleString('es-PY', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };

export async function iniciar() {
  const obraId = new URLSearchParams(location.search).get('id') || '';
  const aviso = (t, tipo) => { const m = $('aviso'); m.hidden = !t; m.className = 'aviso ' + (tipo || 'info'); m.textContent = t || ''; };
  if (!/^[\w-]{1,80}$/.test(obraId)) { aviso('Falta indicar la obra. Entrá desde "Ingresar" y tocá "Ver modelo 3D".', 'err'); return; }
  D.alCambiarSesion(async s => {
    if (s.motivo !== 'ok') { location.replace('./cliente.html?volver=' + encodeURIComponent('./obra.html?id=' + obraId)); return; }
    const perfil = s.perfil, staff = STAFF.includes(perfil.rol);
    let obra;
    try { obra = await D.obtener('obrasClientes', obraId); } catch (e) { aviso(D.mensajeError(e), 'err'); return; }
    if (!obra) { aviso('No encontramos esa obra o no tenés acceso.', 'err'); return; }
    $('titulo').textContent = obra.titulo || 'Mi obra';
    $('sub').textContent = [obra.estado, obra.ubicacion].filter(Boolean).join(' · ');
    if (staff) await panelModelo(obra);
    if (!obra.modelo3d) { aviso(staff ? 'Esta obra todavía no tiene modelo 3D: elegilo arriba y tocá "Asignar".' : 'El modelo 3D de tu obra todavía no está cargado. Te avisamos cuando esté.', 'info'); return; }
    let M;
    try { const r = await fetch(D.okUrl(obra.modelo3d) + '?v=' + Date.now()); if (!r.ok) throw 0; M = await r.json(); }
    catch (e) { aviso('No se pudo cargar el modelo 3D (' + obra.modelo3d + ').', 'err'); return; }
    $('zona').hidden = false; $('nota').textContent = M.nota || '';
    let V;
    try { V = crearVisor($('visor'), M); } catch (e) { aviso(e.message, 'err'); return; }
    armarControles(V, M);
    await observaciones(V, obra, perfil, staff);
  });
}

async function panelModelo(obra) {
  const box = $('asignar'); box.hidden = false;
  let lista = [];
  try { lista = (await fetch('./modelos/lista.json?v=' + Date.now()).then(r => r.json())).modelos || []; } catch (e) { }
  box.innerHTML = '<label for="selModelo" style="font-weight:600">Modelo 3D de esta obra (solo personal):</label> ' +
    '<select id="selModelo"><option value="">— sin modelo —</option>' + lista.map(m => '<option value="./modelos/' + esc(m.archivo) + '"' + ('./modelos/' + m.archivo === obra.modelo3d ? ' selected' : '') + '>' + esc(m.titulo || m.archivo) + '</option>').join('') + '</select> ' +
    '<button type="button" class="btn" id="btnAsignar">Asignar</button> <span class="src" id="asigMsg"></span>';
  $('btnAsignar').onclick = async () => {
    const v = $('selModelo').value; $('btnAsignar').disabled = true;
    try { const o = Object.assign({}, obra, { modelo3d: v }); delete o.actualizado; await D.guardar('obrasClientes', o); $('asigMsg').textContent = 'Guardado. Recargando…'; location.reload(); }
    catch (e) { $('asigMsg').textContent = D.mensajeError(e); $('btnAsignar').disabled = false; }
  };
}

function armarControles(V, M) {
  const EST = { 'definido': 'ok', 'propuesta': 'prop', 'a definir': 'adef', 'referencia': 'ref' };
  $('capas').innerHTML = '<div class="o3-capas-t">Capas <span class="src">— prendé o apagá cada parte del proyecto</span></div>' + (M.capas || []).map(c => '<label class="o3-tg"><input type="checkbox" data-id="' + esc(c.id) + '" data-k="' + esc(c.keys.join(',')) + '"' + (/^(techo|acceso|fondo|tanque)/.test(c.id) ? ' data-g="' + c.id.match(/^(techo|acceso|fondo|tanque)/)[1] + '"' : '') + (c.on !== false ? ' checked' : '') + '><span class="o3-sw" style="background:' + esc(c.col) + '"></span>' + esc(c.nombre) + (c.estado ? ' <span class="o3-est ' + (EST[c.estado] || '') + '">' + esc(c.estado) + '</span>' : '') + '</label>').join('');
  (M.capas || []).forEach(c => { if (c.on === false) V.capas(c.keys, false); });
  $('capas').onchange = e => {
    const i = e.target.closest('input[data-k]'); if (!i) return;
    if (i.dataset.g && i.checked) $('capas').querySelectorAll('input[data-g="' + i.dataset.g + '"]').forEach(o => { if (o !== i && o.checked) { o.checked = false; V.capas(o.dataset.k.split(','), false); } });
    V.capas(i.dataset.k.split(','), i.checked);
  };
  const vistas = M.vistas || {};
  $('vistas').innerHTML = Object.entries(vistas).map(([k, v]) => '<button type="button" class="btn sm" data-v="' + esc(k) + '">' + esc(v.nombre || k) + '</button>').join('');
  $('vistas').onclick = e => {
    const b = e.target.closest('[data-v]'); if (!b) return; const v = vistas[b.dataset.v];
    if (v.solo || v.todo) {
      const def = {}; (M.capas || []).forEach(c => def[c.id] = c.on !== false);
      $('capas').querySelectorAll('input[data-id]').forEach(i => { const on = v.solo ? v.solo.includes(i.dataset.id) : def[i.dataset.id]; if (i.checked !== on) { i.checked = on; V.capas(i.dataset.k.split(','), on); } });
    }
    V.vista(v);
  };
  const cortes = M.cortes || [];
  $('cortes').innerHTML = cortes.map(c => '<button type="button" class="btn sm" data-z="' + c.z + '">' + esc(c.nombre) + '</button>').join('') + '<button type="button" class="btn sm" data-z="99">Sin corte</button>';
  $('cortes').onclick = e => { const b = e.target.closest('[data-z]'); if (!b) return; V.corte(+b.dataset.z); $('cortes').querySelectorAll('button').forEach(x => x.classList.toggle('red', x === b && b.dataset.z !== '99')); };
  if (vistas.iso) V.vista(vistas.iso);
}

async function observaciones(V, obra, perfil, staff) {
  const yo = perfil.email, nombreYo = perfil.nombre && perfil.nombre !== 'Demo' ? perfil.nombre : yo;
  let lista = [], filtro = 'todas', marcando = false, nuevoPunto = null, activa = null;
  const capaPines = $('pines');
  async function cargar() {
    try {
      const r = staff ? await D.listar('observaciones', ['obra', '==', obra.id]) : (await D.listar('observaciones', ['clientes', 'array-contains', yo])).filter(x => x.obra === obra.id);
      lista = r.sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    } catch (e) { $('obsLista').innerHTML = '<p class="aviso err">' + esc(D.mensajeError(e)) + '</p>'; lista = []; }
    pintar();
  }
  function pines() {
    const html = [];
    lista.forEach((o, i) => {
      if (filtro !== 'todas' && o.estado !== filtro) return;
      const q = o.punto && V.proyectar(o.punto); if (!q || !q[2]) return;
      html.push('<button type="button" class="o3-pin' + (o.estado === 'resuelta' ? ' ok' : '') + (activa === o.id ? ' act' : '') + '" data-id="' + esc(o.id) + '" style="left:' + q[0].toFixed(1) + 'px;top:' + q[1].toFixed(1) + 'px" aria-label="Observación ' + (i + 1) + '">' + (i + 1) + '</button>');
    });
    if (nuevoPunto) { const q = V.proyectar(nuevoPunto); if (q) html.push('<span class="o3-pin nuevo" style="left:' + q[0].toFixed(1) + 'px;top:' + q[1].toFixed(1) + 'px">+</span>'); }
    capaPines.innerHTML = html.join('');
  }
  V.alDibujar(pines);
  capaPines.onclick = e => { const b = e.target.closest('.o3-pin[data-id]'); if (b) enfocar(b.dataset.id, true); };
  function enfocar(id, desdePin) {
    activa = id; const o = lista.find(x => x.id === id); if (!o) return;
    if (!desdePin && o.camara) V.irA(o.camara); else V.dibujar();
    pintar(); const el = document.querySelector('.o3-obs[data-id="' + CSS.escape(id) + '"]'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function pintar() {
    const ab = lista.filter(o => o.estado !== 'resuelta').length;
    $('obsCuenta').textContent = lista.length ? lista.length + ' en total · ' + ab + ' abiertas' : 'Todavía no hay observaciones.';
    const vis = lista.map((o, i) => [o, i]).filter(([o]) => filtro === 'todas' || o.estado === filtro);
    $('obsLista').innerHTML = vis.map(([o, i]) => {
      const puedeBorrar = staff || (o.autor === yo && !(o.respuestas || []).length);
      return '<article class="o3-obs' + (activa === o.id ? ' act' : '') + '" data-id="' + esc(o.id) + '">' +
        '<div class="o3-cab"><span class="o3-num' + (o.estado === 'resuelta' ? ' ok' : '') + '">' + (i + 1) + '</span><div><b>' + esc(o.nombre || o.autor) + '</b><div class="src">' + esc(fecha(o.fecha)) + ' · ' + (o.estado === 'resuelta' ? 'Resuelta' : 'Abierta') + '</div></div>' +
        '<button type="button" class="btn sm" data-ver="' + esc(o.id) + '">Ver en el modelo</button></div>' +
        '<p class="o3-txt">' + esc(o.texto) + '</p>' +
        (o.respuestas || []).map(r => '<div class="o3-resp"><b>' + esc(r.nombre || r.autor) + '</b> <span class="src">' + esc(fecha(r.fecha)) + '</span><p>' + esc(r.texto) + '</p></div>').join('') +
        '<form class="o3-responder" data-id="' + esc(o.id) + '"><input name="t" maxlength="1000" placeholder="Escribir una respuesta" aria-label="Respuesta"><button class="btn sm" type="submit">Responder</button></form>' +
        '<div class="o3-acc">' + (staff ? '<button type="button" class="btn sm" data-estado="' + esc(o.id) + '">' + (o.estado === 'resuelta' ? 'Reabrir' : 'Marcar resuelta') + '</button>' : '') +
        (puedeBorrar ? '<button type="button" class="btn sm" data-borrar="' + esc(o.id) + '">Borrar</button>' : '') + '</div>' +
        '</article>';
    }).join('') || '<p class="src">' + (lista.length ? 'No hay observaciones con ese filtro.' : 'Tocá "Nueva observación" y después el lugar del modelo que querés comentar.') + '</p>';
    V.dibujar();
  }
  $('obsLista').onclick = async e => {
    const t = e.target;
    if (t.dataset.ver) return enfocar(t.dataset.ver);
    if (t.dataset.estado) {
      const o = lista.find(x => x.id === t.dataset.estado); t.disabled = true;
      try { await D.guardar('observaciones', Object.assign({}, o, { estado: o.estado === 'resuelta' ? 'abierta' : 'resuelta' })); await cargar(); } catch (er) { alertar(D.mensajeError(er)); t.disabled = false; }
      return;
    }
    if (t.dataset.borrar) {
      if (!t.dataset.seguro) { t.dataset.seguro = '1'; t.textContent = '¿Borrar? tocá de nuevo'; return; }
      try { await D.borrar('observaciones', t.dataset.borrar); await cargar(); } catch (er) { alertar(D.mensajeError(er)); }
      return;
    }
    const art = t.closest('.o3-obs'); if (art && !t.closest('form,button')) enfocar(art.dataset.id);
  };
  $('obsLista').onsubmit = async e => {
    e.preventDefault(); const f = e.target, txt = f.t.value.trim(); if (!txt) { f.t.focus(); return; }
    const o = lista.find(x => x.id === f.dataset.id); f.querySelector('button').disabled = true;
    try {
      const resp = (o.respuestas || []).concat([{ autor: yo, nombre: nombreYo, texto: txt.slice(0, 1000), fecha: new Date().toISOString() }]);
      const upd = Object.assign({}, o, { respuestas: resp }); delete upd.actualizado;
      await D.guardar('observaciones', upd); await cargar();
      if (!STAFF.includes(perfil.rol)) D.avisarCorreo('Respuesta del cliente – ' + (obra.titulo || obra.id), { Obra: obra.titulo || obra.id, Cliente: nombreYo + ' (' + yo + ')', 'Sobre la observacion': String(o.texto || '').slice(0, 300), Respuesta: txt.slice(0, 1000), Ver: location.origin + '/obra.html?id=' + obra.id });
    } catch (er) { alertar(D.mensajeError(er)); f.querySelector('button').disabled = false; }
  };
  $('filtro').onchange = e => { filtro = e.target.value; pintar(); };
  function alertar(t) { const m = $('obsMsg'); m.hidden = !t; m.className = 'aviso err'; m.textContent = t || ''; }
  /* nueva observación: tocar el modelo */
  const btnNueva = $('btnNueva'), form = $('formObs');
  btnNueva.onclick = () => {
    marcando = !marcando; nuevoPunto = null; form.hidden = true; alertar('');
    btnNueva.classList.toggle('red', marcando); btnNueva.textContent = marcando ? 'Cancelar' : '＋ Nueva observación';
    $('ayuda').hidden = !marcando; $('visor').classList.toggle('marcando', marcando); V.dibujar();
  };
  V.cv.addEventListener('click', e => {
    if (!marcando || V.fueArrastre()) return;
    const r = V.cv.getBoundingClientRect(), p = V.tocar(e.clientX - r.left, e.clientY - r.top);
    if (!p) { $('ayuda').textContent = 'Tocá sobre una parte del modelo (no sobre el fondo).'; return; }
    nuevoPunto = p; form.hidden = false; $('obsTexto').focus(); V.dibujar();
    $('ayuda').textContent = 'Punto marcado. Escribí tu observación abajo (podés tocar otro lugar para cambiarlo).';
  });
  form.onsubmit = async e => {
    e.preventDefault(); const txt = $('obsTexto').value.trim();
    if (!nuevoPunto) { alertar('Tocá primero el lugar del modelo.'); return; }
    if (!txt) { alertar('Escribí la observación.'); $('obsTexto').focus(); return; }
    const b = form.querySelector('button[type=submit]'); b.disabled = true;
    const item = { id: D.nuevoId('obs-' + obra.id), obra: obra.id, clientes: obra.clientes || [], autor: yo, nombre: nombreYo, texto: txt.slice(0, 2000), punto: nuevoPunto, camara: V.camara(), fecha: new Date().toISOString(), estado: 'abierta', respuestas: [] };
    try {
      await D.guardar('observaciones', item);
      if (!STAFF.includes(perfil.rol)) D.avisarCorreo('Nueva observación – ' + (obra.titulo || obra.id), { Obra: obra.titulo || obra.id, Cliente: nombreYo + ' (' + yo + ')', Observacion: txt.slice(0, 2000), Fecha: new Date().toLocaleString('es-PY'), Ver: location.origin + '/obra.html?id=' + obra.id });
      $('obsTexto').value = ''; form.hidden = true; nuevoPunto = null; marcando = false;
      btnNueva.classList.remove('red'); btnNueva.textContent = '＋ Nueva observación'; $('ayuda').hidden = true; $('visor').classList.remove('marcando');
      await cargar(); enfocar(item.id, true);
      if (!STAFF.includes(perfil.rol)) {
        const wa = (window.CIPRODEC_CONFIG || {}).whatsapp;
        if (wa) { const m = $('obsMsg'); m.hidden = false; m.className = 'aviso ok'; m.innerHTML = 'Observación guardada. <a href="https://wa.me/' + esc(wa) + '?text=' + encodeURIComponent('Hola CIPRODEC, dejé una observación en el modelo 3D de mi obra "' + (obra.titulo || '') + '": ' + txt.slice(0, 200)) + '" target="_blank" rel="noopener">Avisar por WhatsApp ↗</a>'; }
      }
    } catch (er) { alertar(D.mensajeError(er)); }
    b.disabled = false;
  };
  $('btnCancelar').onclick = () => { nuevoPunto = null; form.hidden = true; if (marcando) btnNueva.click(); };
  await cargar();
}

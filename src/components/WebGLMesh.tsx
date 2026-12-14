import React, { useEffect, useRef, useSyncExternalStore } from 'react';

export interface MeshAnchor {
  x: number;
  y: number;
  color: string;
  seed: number;
}

export const CORPUS_HERO_ANCHORS: MeshAnchor[] = [
  { x: 0.651, y: 0.177, color: '#B8CBFA', seed: 6 },
  { x: 0.731, y: 0.174, color: '#FFFE73', seed: 7 },
  { x: 0.787, y: 0.373, color: '#B8CBFA', seed: 9 },
  { x: 0.278, y: 0.681, color: '#FFFFFF', seed: 11 },
];

export const CORPUS_PERSONA_PALETTES: MeshAnchor[][] = [
  [
    { x: 0.25, y: 0.3, color: '#B8CBFA', seed: 1 },
    { x: 0.75, y: 0.25, color: '#5B7CFA', seed: 2 },
    { x: 0.7, y: 0.75, color: '#FFFE73', seed: 3 },
    { x: 0.25, y: 0.75, color: '#FFFFFF', seed: 4 },
  ],
  [
    { x: 0.3, y: 0.25, color: '#FFB3E6', seed: 5 },
    { x: 0.75, y: 0.35, color: '#FFFE73', seed: 6 },
    { x: 0.65, y: 0.8, color: '#FF8A5B', seed: 7 },
    { x: 0.2, y: 0.7, color: '#FFFFFF', seed: 8 },
  ],
  [
    { x: 0.2, y: 0.35, color: '#9EF0D0', seed: 9 },
    { x: 0.7, y: 0.2, color: '#B8CBFA', seed: 10 },
    { x: 0.75, y: 0.7, color: '#4FD1C5', seed: 11 },
    { x: 0.3, y: 0.8, color: '#FFFFFF', seed: 12 },
  ],
  [
    { x: 0.3, y: 0.2, color: '#C9B8FA', seed: 13 },
    { x: 0.8, y: 0.45, color: '#FFFE73', seed: 14 },
    { x: 0.45, y: 0.75, color: '#8B5CF6', seed: 15 },
    { x: 0.15, y: 0.55, color: '#FFFFFF', seed: 16 },
  ],
  [
    { x: 0.25, y: 0.25, color: '#FFD27A', seed: 17 },
    { x: 0.75, y: 0.3, color: '#FF9F6B', seed: 18 },
    { x: 0.6, y: 0.8, color: '#FFFE73', seed: 19 },
    { x: 0.2, y: 0.75, color: '#FFFFFF', seed: 20 },
  ],
  [
    { x: 0.3, y: 0.3, color: '#D4FF73', seed: 21 },
    { x: 0.75, y: 0.25, color: '#B8CBFA', seed: 22 },
    { x: 0.7, y: 0.75, color: '#73FFB8', seed: 23 },
    { x: 0.2, y: 0.7, color: '#FFFFFF', seed: 24 },
  ],
];

export const CORPUS_CHAT_LIGHT_ANCHORS: MeshAnchor[] = [
  { x: 0.3, y: 0.15, color: '#B8CBFA', seed: 81 },
  { x: 0.8, y: 0.45, color: '#FFFE73', seed: 82 },
  { x: 0.25, y: 0.6, color: '#DCE6FF', seed: 83 },
  { x: 0.6, y: 0.9, color: '#FFFFFF', seed: 84 },
];

export const CORPUS_CARD_WARM_ANCHORS: MeshAnchor[] = [
  { x: 0.2, y: 0.2, color: '#FFFE73', seed: 71 },
  { x: 0.8, y: 0.3, color: '#B8CBFA', seed: 72 },
  { x: 0.35, y: 0.8, color: '#FFFFFF', seed: 73 },
  { x: 0.75, y: 0.8, color: '#C9D8FF', seed: 74 },
];

export const CORPUS_ORBITAL_PALETTES: MeshAnchor[][] = [
  [
    { x: 0.45, y: 0.12, color: '#0B4D3B', seed: 31 },
    { x: 0.92, y: 0.45, color: '#00A85A', seed: 32 },
    { x: 0.55, y: 0.6, color: '#00F0D2', seed: 33 },
    { x: 0.2, y: 0.88, color: '#00C3FF', seed: 34 },
    { x: 0.04, y: 0.45, color: '#E8FFFF', seed: 35 },
  ],
  [
    { x: 0.2, y: 0.2, color: '#0B4D3B', seed: 41 },
    { x: 0.8, y: 0.25, color: '#00A85A', seed: 42 },
    { x: 0.7, y: 0.75, color: '#B8FF5C', seed: 43 },
    { x: 0.25, y: 0.8, color: '#00F0D2', seed: 44 },
    { x: 0.5, y: 0.5, color: '#F4FFE0', seed: 45 },
  ],
  [
    { x: 0.75, y: 0.15, color: '#0B4D3B', seed: 51 },
    { x: 0.15, y: 0.35, color: '#00C3FF', seed: 52 },
    { x: 0.4, y: 0.85, color: '#0077FF', seed: 53 },
    { x: 0.85, y: 0.7, color: '#00F0D2', seed: 54 },
    { x: 0.5, y: 0.45, color: '#E8FFFF', seed: 55 },
  ],
  [
    { x: 0.6, y: 0.85, color: '#0B4D3B', seed: 61 },
    { x: 0.1, y: 0.6, color: '#00A85A', seed: 62 },
    { x: 0.3, y: 0.2, color: '#7CFFB2', seed: 63 },
    { x: 0.85, y: 0.3, color: '#00C3FF', seed: 64 },
    { x: 0.55, y: 0.45, color: '#E8FFFF', seed: 65 },
  ],
];

const VERTEX_SHADER = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.0-1.0,0.0,1.0); }`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 u_res; uniform float u_time; uniform int u_count;
uniform vec2 u_pos[12]; uniform vec3 u_col[12];
uniform float u_blend, u_warp, u_warpScale, u_grain, u_vignette, u_bloom, u_contrast, u_sat;

vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289(i);
  vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0); m=m*m; m=m*m;
  vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 ox=floor(x+0.5); vec3 a0=x-ox;
  m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}
float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<3;i++){ s+=a*snoise(p); p=p*1.9+vec2(17.1,9.7); a*=0.45; } return s; }

vec3 oklab2lin(vec3 c){
  float l_=c.x+0.3963377774*c.y+0.2158037573*c.z;
  float m_=c.x-0.1055613458*c.y-0.0638541728*c.z;
  float s_=c.x-0.0894841775*c.y-1.2914855480*c.z;
  float l=l_*l_*l_, m=m_*m_*m_, s=s_*s_*s_;
  return vec3( 4.0767416621*l-3.3077115913*m+0.2309699292*s,
              -1.2684380046*l+2.6097574011*m-0.3413193965*s,
              -0.0041960863*l-0.7034186147*m+1.7076147010*s);
}
vec3 lin2srgb(vec3 c){ return mix(12.92*c, 1.055*pow(c,vec3(1.0/2.4))-0.055, step(0.0031308,c)); }
float hash(vec2 p){ vec3 p3=fract(vec3(p.xyx)*0.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }

void main(){
  vec2 uv=gl_FragCoord.xy/u_res; uv.y=1.0-uv.y;
  float aspect=u_res.x/u_res.y;
  vec2 q=vec2(uv.x*aspect,uv.y);

  float t=u_time*0.08;
  vec2 n=q*u_warpScale;
  vec2 w1=vec2(fbm(n+vec2(0.0,t)), fbm(n+vec2(5.2,1.3)-t));
  vec2 w2=vec2(snoise(n*1.3+w1*1.2+vec2(1.7,9.2)+t*0.6), snoise(n*1.3+w1*1.2+vec2(8.3,2.8)-t*0.4));
  vec2 p=q+u_warp*(0.45*w1+0.12*w2);

  vec3 acc=vec3(0.0); float wsum=0.0;
  for(int i=0;i<12;i++){
    if(i>=u_count) break;
    vec2 ap=vec2(u_pos[i].x*aspect,u_pos[i].y);
    float d=length(p-ap);
    float w=1.0/(pow(d,u_blend)+0.0008);
    acc+=u_col[i]*w; wsum+=w;
  }
  vec3 lab=acc/max(wsum,1e-6);

  lab.yz*=u_sat;
  lab.x=0.5+(lab.x-0.5)*u_contrast;
  vec3 c=max(oklab2lin(lab),0.0);

  float luma=dot(c,vec3(0.2126,0.7152,0.0722));
  c+=u_bloom*0.35*c*smoothstep(0.35,1.0,luma);

  float vig=1.0-u_vignette*smoothstep(0.35,1.05,length((uv-0.5)*vec2(1.15,1.0))*1.35);
  c*=vig;

  c=c/(1.0+c*0.08);
  vec3 s=lin2srgb(clamp(c,0.0,1.0));

  float g=hash(gl_FragCoord.xy+fract(u_time)*vec2(311.7,157.3))-0.5;
  s+=g*(u_grain*0.09+1.0/255.0);
  o=vec4(s,1.0);
}`;

interface ShaderProgram {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

function hexToOklab(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function compileMeshProgram(gl: WebGL2RenderingContext, anchors: MeshAnchor[]): ShaderProgram {
  const program = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'shader compile error');
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'shader link error');
  }
  gl.useProgram(program);
  const uniformNames = [
    'u_res',
    'u_time',
    'u_count',
    'u_pos',
    'u_col',
    'u_blend',
    'u_warp',
    'u_warpScale',
    'u_grain',
    'u_vignette',
    'u_bloom',
    'u_contrast',
    'u_sat',
  ];
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  for (const name of uniformNames) uniforms[name] = gl.getUniformLocation(program, name);
  uploadColors(gl, uniforms, anchors);
  gl.uniform1f(uniforms.u_blend, 4);
  gl.uniform1f(uniforms.u_warp, 1);
  gl.uniform1f(uniforms.u_warpScale, 0.4);
  gl.uniform1f(uniforms.u_grain, 1);
  gl.uniform1f(uniforms.u_vignette, 0);
  gl.uniform1f(uniforms.u_bloom, 0.5);
  gl.uniform1f(uniforms.u_contrast, 1);
  gl.uniform1f(uniforms.u_sat, 2);
  return { program, uniforms };
}

function uploadColors(
  gl: WebGL2RenderingContext,
  uniforms: Record<string, WebGLUniformLocation | null>,
  anchors: MeshAnchor[]
) {
  gl.uniform1i(uniforms.u_count, Math.min(anchors.length, 12));
  gl.uniform3fv(
    uniforms.u_col,
    new Float32Array(anchors.slice(0, 12).flatMap((a) => hexToOklab(a.color)))
  );
}

const POS_BUFFER = new Float32Array(24);

function driftAnchor(a: MeshAnchor, time: number): { x: number; y: number } {
  const phase = 1.618 * a.seed;
  const amp = 0.16;
  return {
    x: a.x + amp * (0.6 * Math.sin(0.21 * time + phase) + 0.4 * Math.sin(0.37 * time + 2.1 * phase)),
    y: a.y + amp * (0.6 * Math.cos(0.17 * time + 1.3 * phase) + 0.4 * Math.sin(0.29 * time + 0.7 * phase)),
  };
}

function drawMeshFrame(
  gl: WebGL2RenderingContext,
  uniforms: Record<string, WebGLUniformLocation | null>,
  anchors: MeshAnchor[],
  time: number,
  pullFn?: (pos: { x: number; y: number }) => { x: number; y: number }
) {
  anchors.slice(0, 12).forEach((anchor, i) => {
    const pos = pullFn ? pullFn(driftAnchor(anchor, time)) : driftAnchor(anchor, time);
    POS_BUFFER[2 * i] = pos.x;
    POS_BUFFER[2 * i + 1] = pos.y;
  });
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.uniform2f(uniforms.u_res, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.uniform1f(uniforms.u_time, time);
  gl.uniform2fv(uniforms.u_pos, POS_BUFFER);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// Deterministic seeded palette generator (matches ProductLab's el(section, index))
function hashString(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 0x1000193);
  }
  return h >>> 0;
}

export function seededAnchors(section: string, index: number): MeshAnchor[] {
  const key = `${section}-${index}`;
  let state = hashString(key);
  const rand = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
  const palette = CORPUS_PERSONA_PALETTES[(index + hashString(section)) % CORPUS_PERSONA_PALETTES.length];
  const shift = Math.floor(rand() * palette.length);
  return palette.map((_, idx) => ({
    x: Math.round((0.15 + 0.7 * rand()) * 1000) / 1000,
    y: Math.round((0.15 + 0.7 * rand()) * 1000) / 1000,
    color: palette[(idx + shift) % palette.length].color,
    seed: 100 + Math.floor(900 * rand()),
  }));
}

const snapshotCache = new Map<string, string | null>();
let sharedRenderer: { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext; prog: ShaderProgram } | null = null;
let sharedTimer: ReturnType<typeof setTimeout> | null = null;

function renderSnapshotDataUrl(anchors: MeshAnchor[], time = 140.713, width = 256, height = width): string | null {
  try {
    if (sharedTimer) clearTimeout(sharedTimer);
    sharedTimer = setTimeout(() => {
      if (sharedRenderer) {
        sharedRenderer.gl.deleteProgram(sharedRenderer.prog.program);
        sharedRenderer.gl.getExtension('WEBGL_lose_context')?.loseContext();
        sharedRenderer = null;
      }
    }, 1000);
    if (!sharedRenderer || sharedRenderer.gl.isContextLost()) {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true });
      if (!gl) return null;
      sharedRenderer = { canvas, gl, prog: compileMeshProgram(gl, CORPUS_HERO_ANCHORS) };
    }
    const { canvas, gl, prog } = sharedRenderer;
    canvas.width = width;
    canvas.height = height;
    gl.useProgram(prog.program);
    uploadColors(gl, prog.uniforms, anchors);
    drawMeshFrame(gl, prog.uniforms, anchors, time);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

const noopSub = () => () => {};
export function useWebGLSnapshot(key: string, anchors: MeshAnchor[], time = 140.713, width = 256, height = width): string | null {
  return useSyncExternalStore(
    noopSub,
    () => {
      if (!snapshotCache.has(key)) {
        snapshotCache.set(key, renderSnapshotDataUrl(anchors, time, width, height));
      }
      return snapshotCache.get(key) ?? null;
    },
    () => null
  );
}

const PULL_CFG = { strength: 0.9, reach: 0.7, follow: 8, settle: 5 };

interface WebGLMeshProps {
  anchors?: MeshAnchor[];
  startTime?: number;
  animated?: boolean;
  speed?: number;
  pull?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

export const WebGLMesh: React.FC<WebGLMeshProps> = ({
  anchors = CORPUS_HERO_ANCHORS,
  startTime = 140.713,
  animated = true,
  speed = 1.2,
  pull = false,
  className = '',
  style,
  children,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const speedRef = useRef(speed);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      display: 'block',
    });
    host.prepend(canvas);

    const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: false });
    if (!gl) {
      canvas.remove();
      return;
    }

    let shader: ShaderProgram;
    try {
      shader = compileMeshProgram(gl, anchors);
    } catch {
      canvas.remove();
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shouldAnimate = animated && !reducedMotion;
    let simTime = startTime;
    let lastNow = performance.now();
    let rafId = 0;
    let isVisible = true;

    const pointer = { x: 0, y: 0, on: false };
    const spring = { x: 0.5, y: 0.5, strength: 0 };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.on = true;
      }
    };
    const onPointerLeave = () => {
      pointer.on = false;
    };

    const applyPull = (pos: { x: number; y: number }) => {
      if (spring.strength < 0.001) return pos;
      const aspect = canvas.width / Math.max(1, canvas.height);
      const dx = spring.x - pos.x;
      const dy = spring.y - pos.y;
      const distSq = (dx * aspect) ** 2 + dy ** 2;
      const factor = Math.exp(-distSq / PULL_CFG.reach ** 2) * PULL_CFG.strength * spring.strength;
      return { x: pos.x + dx * factor, y: pos.y + dy * factor };
    };

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(host.clientWidth * dpr));
      const h = Math.max(1, Math.round(host.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      drawMeshFrame(gl, shader.uniforms, anchors, simTime, pull ? applyPull : undefined);
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - lastNow) / 1000, 0.1);
      simTime += dt * speedRef.current;
      lastNow = now;
      if (pull) {
        const rect = host.getBoundingClientRect();
        const nx = (pointer.x - rect.left) / Math.max(1, rect.width);
        const ny = (pointer.y - rect.top) / Math.max(1, rect.height);
        const inside = pointer.on && nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1;
        if (inside) {
          const alpha = spring.strength < 0.01 ? 1 : Math.min(1, dt * PULL_CFG.follow);
          spring.x += (nx - spring.x) * alpha;
          spring.y += (ny - spring.y) * alpha;
        }
        spring.strength += ((inside ? 1 : 0) - spring.strength) * Math.min(1, dt * PULL_CFG.settle);
      }
      render();
    };

    const startLoop = () => {
      if (shouldAnimate && isVisible && !rafId) {
        lastNow = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };
    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const ro = new ResizeObserver(() => {
      if (!rafId) render();
    });
    ro.observe(host);

    const io = new IntersectionObserver(([entry]) => {
      isVisible = !!entry?.isIntersecting;
      if (isVisible) startLoop();
      else stopLoop();
    });
    io.observe(host);

    if (pull && shouldAnimate) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onPointerLeave);
    }

    render();
    startLoop();

    return () => {
      stopLoop();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      gl.deleteProgram(shader.program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    };
  }, [anchors, animated, pull, startTime]);

  const fallbackBg = `linear-gradient(135deg, ${anchors.map((a) => a.color).join(', ')})`;

  return (
    <div
      ref={hostRef}
      className={`relative overflow-hidden ${className}`}
      style={{ background: fallbackBg, ...style }}
    >
      {children != null && <div className="relative z-10 h-full w-full">{children}</div>}
    </div>
  );
};

const NOISE_SVG_DATA_URI = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>'
)}")`;

export const GrainOverlay: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none absolute inset-0 -z-10 opacity-50 mix-blend-overlay ${className}`}
    style={{ backgroundImage: NOISE_SVG_DATA_URI, backgroundSize: '200px 200px' }}
  />
);

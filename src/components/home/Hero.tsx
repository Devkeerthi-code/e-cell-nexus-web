import { useEffect, useRef, useState } from "react";
import type { HomeContent } from "@/content/schema";
import { spring, stepSpring, useFrame, useReducedMotion, useShouldAnimate } from "@/lib/motion";
import { SmartLink } from "@/components/SmartLink";

const VS = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
// Gold light refracting through a lens that follows the pointer, over graphite.
const FS = `precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uStr;
float caustic(vec2 uv, float t){
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0;
  vec2 i = p; float c = 1.0; float inten = 0.005;
  for (int n = 0; n < 5; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 5.0; c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 8.0);
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes.y;
  vec2 d = uv - uMouse; float r = 0.32;
  float h = exp(-dot(d, d) / (r * r));
  vec2 grad = -2.0 * d / (r * r) * h;
  float eta = 1.5;
  vec2 refr = (1.0 - 1.0 / eta) * grad * 0.09 * uStr;
  vec2 q = uv * 0.9 + refr;
  float c1 = caustic(q, uTime * 0.22);
  float c2 = caustic(q * 1.6 + vec2(3.1, 1.7), uTime * 0.16 + 2.0);
  float cr = caustic(q + refr * 0.35, uTime * 0.22);
  float c = c1 * 0.6 + c2 * 0.4;
  vec2 sp = gl_FragCoord.xy / uRes - 0.5; sp.x *= uRes.x / uRes.y;
  float vign = smoothstep(1.15, 0.15, length(sp));
  float lens = 0.35 + 0.65 * h * uStr;
  vec3 base = vec3(0.039, 0.039, 0.039);
  vec3 gold = vec3(0.79, 0.64, 0.42);
  vec3 warm = vec3(0.89, 0.77, 0.56);
  vec3 col = base + gold * c * 0.16 * lens * vign + warm * max(cr - c1, 0.0) * 0.06 * uStr + gold * h * 0.045 * uStr;
  gl_FragColor = vec4(col, 1.0);
}`;

type GL = {
  gl: WebGLRenderingContext;
  uRes: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uMouse: WebGLUniformLocation | null;
  uStr: WebGLUniformLocation | null;
};

/** Never throws: returns null if WebGL is unavailable or the shaders fail, and the CSS gradient shows instead. */
function initGL(canvas: HTMLCanvasElement): GL | null {
  try {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return null;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VS);
    const fs = compile(gl.FRAGMENT_SHADER, FS);
    const pr = gl.createProgram();
    if (!vs || !fs || !pr) return null;
    gl.attachShader(pr, vs);
    gl.attachShader(pr, fs);
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    return {
      gl,
      uRes: gl.getUniformLocation(pr, "uRes"),
      uTime: gl.getUniformLocation(pr, "uTime"),
      uMouse: gl.getUniformLocation(pr, "uMouse"),
      uStr: gl.getUniformLocation(pr, "uStr"),
    };
  } catch {
    return null;
  }
}

export function Hero({ hero }: { hero: HomeContent["hero"] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const glRef = useRef<GL | null>(null);
  const [glOk, setGlOk] = useState(false);
  const reduced = useReducedMotion();
  const animate = useShouldAnimate(sectionRef);
  const s = useRef({ px: 0, py: 0, on: false, time: 0, lens: { x: 0.9, y: 0.48, s: 0.5 }, lx: spring(9, 6, 30), ly: spring(9, 6, 45) });

  const size = () => {
    const cv = canvasRef.current;
    const g = glRef.current;
    if (!cv || !g) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * 0.75;
    const w = Math.max(1, Math.round(cv.clientWidth * dpr));
    const h = Math.max(1, Math.round(cv.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
      g.gl.viewport(0, 0, w, h);
    }
  };

  const draw = () => {
    const g = glRef.current;
    const cv = canvasRef.current;
    if (!g || !cv || g.gl.isContextLost()) return;
    const { gl } = g;
    const st = s.current;
    gl.uniform2f(g.uRes, cv.width, cv.height);
    gl.uniform1f(g.uTime, st.time);
    gl.uniform2f(g.uMouse, st.lens.x, st.lens.y);
    gl.uniform1f(g.uStr, st.lens.s);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    glRef.current = initGL(cv);
    setGlOk(!!glRef.current);
    size();
    draw();
    const onLost = (e: Event) => {
      e.preventDefault();
      glRef.current = null;
      setGlOk(false);
    };
    cv.addEventListener("webglcontextlost", onLost);
    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(cv);
    return () => {
      ro.disconnect();
      cv.removeEventListener("webglcontextlost", onLost);
      glRef.current?.gl.getExtension("WEBGL_lose_context")?.loseContext();
      glRef.current = null;
    };
  }, []);

  useFrame((dt) => {
    const st = s.current;
    st.time += dt;
    const cv = canvasRef.current;
    if (glRef.current && cv) {
      const asp = cv.width / cv.height;
      let tx: number, ty: number;
      if (st.on) {
        const r = cv.getBoundingClientRect();
        tx = (st.px - r.left) / r.height;
        ty = (r.bottom - st.py) / r.height;
      } else {
        tx = asp * (0.5 + 0.28 * Math.sin(st.time * 0.07));
        ty = 0.48 + 0.14 * Math.sin(st.time * 0.05 + 1);
      }
      const k = 1 - Math.exp(-dt / 1.4);
      st.lens.x += (tx - st.lens.x) * k;
      st.lens.y += (ty - st.lens.y) * k;
      st.lens.s += ((st.on ? 1 : 0.5) - st.lens.s) * (1 - Math.exp(-dt / 1.8));
      draw();
    }
    const title = titleRef.current;
    if (title) {
      if (st.on) {
        const r = title.getBoundingClientRect();
        st.lx.t = ((st.px - r.left) / r.width) * 100;
        st.ly.t = ((st.py - r.top) / r.height) * 100;
      } else {
        st.lx.t = 50 + 38 * Math.sin(st.time * 0.21);
        st.ly.t = 45 + 20 * Math.sin(st.time * 0.33);
      }
      stepSpring(st.lx, dt);
      stepSpring(st.ly, dt);
      title.style.setProperty("--lx", `${st.lx.x.toFixed(2)}%`);
      title.style.setProperty("--ly", `${st.ly.x.toFixed(2)}%`);
    }
  }, animate);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => {
        s.current.px = e.clientX;
        s.current.py = e.clientY;
        s.current.on = !reduced && e.pointerType !== "touch";
      }}
      onPointerLeave={() => {
        s.current.on = false;
      }}
      className="caustics-fallback relative z-[1] flex min-h-[680px] flex-col overflow-hidden md:min-h-[880px]"
    >
      <canvas ref={canvasRef} aria-hidden="true" className={`absolute inset-0 block h-full w-full transition-opacity duration-700 ${glOk ? "opacity-100" : "opacity-0"}`} />
      <div className="relative flex flex-1 flex-col items-center justify-center px-6 pb-[150px] pt-[160px] text-center">
        <p className="kicker m-0 text-muted">{hero.kicker}</p>
        <h1 ref={titleRef} className="metal-title m-0 mt-[22px] px-[0.02em] font-display text-[clamp(88px,15vw,220px)] font-normal leading-[0.9] tracking-[0.01em]">
          {hero.title}
        </h1>
        <p className="m-0 mt-[18px] text-[clamp(22px,2.6vw,34px)] italic text-gold">{hero.motto}</p>
        <p className="mx-auto mb-0 mt-[22px] max-w-[560px] text-lg leading-[1.65] text-muted">{hero.mission}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <SmartLink href={hero.primaryCta.href} className="btn btn-cream px-[30px]">
            {hero.primaryCta.label}
          </SmartLink>
          <SmartLink href={hero.secondaryCta.href} className="btn btn-outline px-[30px]">
            {hero.secondaryCta.label}
          </SmartLink>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef } from 'react';

/*
  Dhuni Backdrop — the sacred fire of Shiva
  • Vibhuti (ash) flakes drift down, swaying
  • Agni embers rise and flicker
  • Faint ॐ glyphs surface and fade like smoke
  • Cursor carries a soft crimson aura that parts the ash
  • Click anywhere = damru shockwave that scatters everything
*/

type Kind = 'ash' | 'ember';
interface Particle {
  kind: Kind;
  x: number; y: number;
  vx: number; vy: number;
  px: number; py: number; // push offset from cursor / shockwave
  r: number; a: number;
  phase: number; sway: number;
}
interface Glyph { x: number; y: number; size: number; life: number; max: number }
interface Wave { x: number; y: number; r: number; life: number }

export default function ParticleBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0, h = 0, rafId = 0, running = false, last = performance.now(), t = 0;
    let particles: Particle[] = [];
    let glyphs: Glyph[] = [];
    const waves: Wave[] = [];
    let mx = -9999, my = -9999;

    const spawn = (kind: Kind, anywhere: boolean): Particle => ({
      kind,
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : kind === 'ash' ? -10 : h + 10,
      vx: (Math.random() - 0.5) * 6,
      vy: kind === 'ash' ? 8 + Math.random() * 16 : -(18 + Math.random() * 34),
      px: 0, py: 0,
      r: kind === 'ash' ? 0.7 + Math.random() * 1.6 : 0.9 + Math.random() * 1.6,
      a: kind === 'ash' ? 0.15 + Math.random() * 0.35 : 0.5 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      sway: 6 + Math.random() * 14,
    });

    const newGlyph = (): Glyph => ({
      x: Math.random() * w, y: h * (0.2 + Math.random() * 0.7),
      size: 22 + Math.random() * 42, life: 0, max: 6 + Math.random() * 5,
    });

    const init = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(Math.max(Math.floor((w * h) / 16000), 40), 110);
      particles = Array.from({ length: n }, (_, i) => spawn(i % 3 === 0 ? 'ember' : 'ash', true));
      glyphs = Array.from({ length: w < 640 ? 1 : 3 }, () => ({ ...newGlyph(), life: Math.random() * 5 }));
    };

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      ctx.clearRect(0, 0, w, h);

      // Cursor aura
      if (mx > 0) {
        const g = ctx.createRadialGradient(mx, my, 0, mx, my, 160);
        g.addColorStop(0, 'rgba(239,68,68,0.10)');
        g.addColorStop(1, 'rgba(239,68,68,0)');
        ctx.fillStyle = g;
        ctx.fillRect(mx - 160, my - 160, 320, 320);
      }

      // ॐ glyphs breathing in and out
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < glyphs.length; i++) {
        const gl = glyphs[i];
        if (!reduced) {
          gl.life += dt;
          gl.y -= 4 * dt;
        }
        if (gl.life > gl.max) glyphs[i] = newGlyph();
        const k = Math.sin((gl.life / gl.max) * Math.PI);
        ctx.font = `${gl.size}px serif`;
        ctx.fillStyle = `rgba(239,68,68,${0.07 * k})`;
        ctx.fillText('ॐ', gl.x, gl.y);
      }

      // Damru shockwaves
      for (let i = waves.length - 1; i >= 0; i--) {
        const wv = waves[i];
        wv.r += 520 * dt;
        wv.life -= dt;
        if (wv.life <= 0) {
          waves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(239,68,68,${0.35 * wv.life})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reduced) {
          p.x += p.vx * dt + Math.sin(t * 0.8 + p.phase) * p.sway * dt;
          p.y += p.vy * dt;

          // Cursor parts the ash
          const dx = p.x - mx, dy = p.y - my;
          const d = Math.hypot(dx, dy);
          if (d < 120 && d > 0) {
            const f = (1 - d / 120) * 60 * dt;
            p.px += (dx / d) * f;
            p.py += (dy / d) * f;
          }
          // Shockwave impulse
          for (const wv of waves) {
            const wd = Math.hypot(p.x - wv.x, p.y - wv.y);
            if (Math.abs(wd - wv.r) < 30 && wd > 0) {
              p.px += ((p.x - wv.x) / wd) * 140 * dt * wv.life;
              p.py += ((p.y - wv.y) / wd) * 140 * dt * wv.life;
            }
          }
          p.x += p.px;
          p.y += p.py;
          p.px *= 0.9;
          p.py *= 0.9;

          if (p.y > h + 12 || p.y < -12 || p.x < -20 || p.x > w + 20) particles[i] = spawn(p.kind, false);
        }

        if (p.kind === 'ember') {
          const flicker = 0.55 + 0.45 * Math.sin(t * 9 + p.phase * 3);
          const near = mx > 0 && Math.hypot(p.x - mx, p.y - my) < 160 ? 1.6 : 1;
          ctx.fillStyle = `rgba(239,68,68,${0.18 * flicker * near})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(253,186,116,${Math.min(1, p.a * flicker * near)})`;
        } else {
          ctx.fillStyle = `rgba(207,200,187,${p.a})`;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (running) rafId = requestAnimationFrame(draw);
    };

    const start = () => {
      if (running || reduced) return;
      running = true;
      last = performance.now();
      rafId = requestAnimationFrame(draw);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(rafId);
    };

    const onResize = () => {
      init();
      if (!running) draw(performance.now());
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX;
      my = e.clientY;
    };
    const onLeave = () => {
      mx = -9999;
      my = -9999;
    };
    const onDown = (e: PointerEvent) => {
      if (reduced || waves.length > 4) return;
      waves.push({ x: e.clientX, y: e.clientY, r: 0, life: 1 });
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    init();
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('visibilitychange', onVisibility);
    if (reduced) draw(performance.now());
    else start();

    return () => {
      stop();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] h-full w-full opacity-80"
    />
  );
}
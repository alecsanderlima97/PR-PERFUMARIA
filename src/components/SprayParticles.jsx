import { useEffect, useRef } from 'react';

// Gotículas de borrifada contra a luz, desenhadas num canvas 2D leve.
// Um único sprite de brilho pré-renderizado, ~30 fps, pausa com a aba oculta
// e fica parado (um quadro) quando o usuário pede menos movimento.
export default function SprayParticles({ reducedMotion }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;

    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const sctx = sprite.getContext('2d');
    const glow = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,246,226,1)');
    glow.addColorStop(0.25, 'rgba(244,214,160,.55)');
    glow.addColorStop(1, 'rgba(214,170,100,0)');
    sctx.fillStyle = glow;
    sctx.fillRect(0, 0, 64, 64);

    let width = 0;
    let height = 0;
    let particles = [];
    const light = { x: 0, y: 0 };

    const spawn = (anywhere) => {
      const bokeh = Math.random() < 0.12;
      return {
        x: anywhere ? Math.random() * width : -20,
        y: anywhere ? Math.random() * height : height * (0.2 + Math.random() * 0.8),
        size: bokeh ? 16 + Math.random() * 26 : 4 + Math.random() * 9,
        alpha: bokeh ? 0.12 + Math.random() * 0.14 : 0.55 + Math.random() * 0.45,
        vx: 8 + Math.random() * 22,
        vy: -(3 + Math.random() * 12),
        phase: Math.random() * Math.PI * 2,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      light.x = width * (width < 760 ? 0.5 : 0.72);
      light.y = height * 0.28;
      const count = Math.min(width < 760 ? 90 : 190, Math.round((width * height) / 6500));
      particles = Array.from({ length: count }, () => spawn(true));
    };

    const draw = (time, dt) => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      const reach = Math.max(width, height) * 0.6;
      particles.forEach((p, index) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt + Math.sin(time * 0.0006 + p.phase) * 4 * dt;
        if (p.x > width + 40 || p.y < -40) particles[index] = spawn(false);
        const distance = Math.hypot(p.x - light.x, p.y - light.y);
        const backlight = 0.25 + 0.75 * Math.max(0, 1 - distance / reach);
        const twinkle = 0.75 + 0.25 * Math.sin(time * 0.002 + p.phase * 3);
        ctx.globalAlpha = p.alpha * backlight * twinkle;
        ctx.drawImage(sprite, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    resize();
    window.addEventListener('resize', resize);

    if (reducedMotion) {
      draw(0, 0);
      return () => window.removeEventListener('resize', resize);
    }

    let frame = 0;
    let last = 0;
    const loop = (time) => {
      frame = requestAnimationFrame(loop);
      if (time - last < 33) return;
      const dt = last ? Math.min((time - last) / 1000, 0.1) : 0;
      last = time;
      draw(time, dt);
    };
    const onVisibility = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (!document.hidden) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className="room-backdrop__spray" />;
}

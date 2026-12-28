import { useEffect, useRef, useState } from 'react';
import ScrollTitle from './ScrollTitle';

// Famílias olfativas genéricas (não são as notas de um perfume específico).
const families = [
  { name: 'Cítricos', example: 'Laranja' },
  { name: 'Florais', example: 'Pétalas de rosa' },
  { name: 'Baunilha', example: 'Fava de baunilha' },
  { name: 'Especiarias', example: 'Anis e pimenta-rosa' },
  { name: 'Amadeirados', example: 'Lascas de cedro' },
  { name: 'Âmbar', example: 'Resinas' },
];

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function ScentComposition({ reducedMotion, children }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const labelRefs = useRef([]);
  const captionRef = useRef(null);
  const hintRef = useRef(null);
  const [mode, setMode] = useState(() => (supportsWebGL() ? 'loading' : 'fallback'));
  const fallback = mode === 'fallback';

  useEffect(() => {
    if (fallback) return undefined;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    let scene = null;
    let disposed = false;
    let visible = false;

    const progress = () => {
      const rect = section.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      return distance > 0 ? -rect.top / distance : 1;
    };
    const onScroll = () => {
      const value = progress();
      canvas.style.setProperty('--leaving', Math.min(Math.max((value - 0.9) / 0.1, 0), 1).toFixed(3));
      scene?.setProgress(value);
    };
    const onResize = () => { scene?.resize(); onScroll(); };

    const load = () => {
      import('../three/compositionScene.js')
        .then(({ createCompositionScene }) => {
          if (disposed) return;
          const compact = window.innerWidth < 760 || window.innerHeight > window.innerWidth * 1.15;
          scene = createCompositionScene(canvas, { compact, reduced: reducedMotion, labels: labelRefs.current, caption: captionRef.current, hint: hintRef.current });
          scene.setProgress(progress());
          if (visible) scene.start(); else scene.renderOnce();
          setMode('ready');
        })
        .catch(() => { if (!disposed) setMode('fallback'); });
    };

    const loader = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { loader.disconnect(); load(); }
    }, { rootMargin: '800px 0px' });
    loader.observe(section);

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!scene) return;
      if (visible) scene.start(); else scene.stop();
    });
    visibility.observe(section);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      disposed = true;
      loader.disconnect();
      visibility.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      scene?.dispose();
    };
  }, [fallback, reducedMotion]);

  const animated = !fallback && !reducedMotion;

  return (
    <section
      ref={sectionRef}
      className={`composition ${animated ? 'composition--scroll' : ''} composition--${mode}`}
      id="composicao"
      aria-labelledby="composicao-titulo"
    >
      <div className="composition__stage">
        {!fallback && <canvas ref={canvasRef} className="composition__canvas" aria-hidden="true" />}
        <div className="composition__heading">
          <p className="section-label">03 · A composição</p>
          <ScrollTitle id="composicao-titulo">Todo perfume guarda <em>uma história.</em></ScrollTitle>
        </div>
        {animated && <p ref={hintRef} className="composition__hint" aria-hidden="true">Role para abrir o frasco</p>}
        <ul className="composition__labels" aria-label="Famílias olfativas">
          {families.map((family, index) => (
            <li key={family.name} ref={(el) => { labelRefs.current[index] = el; }}>
              <strong>{family.name}</strong>
              <span>{family.example}</span>
            </li>
          ))}
        </ul>
        <div ref={captionRef} className="composition__caption">
          <p>Notas de saída, coração e fundo: cada camada aparece em um momento. Conte o que você gosta e a PR encontra a combinação certa.</p>
          {children}
        </div>
      </div>
    </section>
  );
}

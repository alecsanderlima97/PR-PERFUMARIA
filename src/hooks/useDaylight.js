import { useEffect } from 'react';

const clamp = (value) => Math.min(Math.max(value, 0), 1);

// Acende a seção clara quando ela entra na tela e apaga quando sai (variável --day, de 0 a 1).
// O texto só fica visível com a luz acesa: a seção reserva uma faixa vazia (--band) em cada ponta.
export function useDaylight(sectionRef, enabled) {
  useEffect(() => {
    const section = sectionRef.current;
    if (!enabled || !section) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = window.innerHeight;
      const { top, bottom } = section.getBoundingClientRect();
      const rising = clamp((height - top) / (height * 0.36));
      const setting = clamp((bottom - height * 0.12) / (height * 0.3));
      section.style.setProperty('--day', Math.min(rising, setting).toFixed(3));
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    wake();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      section.style.removeProperty('--day');
    };
  }, [sectionRef, enabled]);
}

import { useEffect } from 'react';

const SMOOTHING_MS = 90;

// Progresso (0 a 1) de uma seção alta com um palco fixo (sticky) dentro.
// O valor persegue a rolagem com uma suavização curta e o laço para sozinho quando alcança o alvo.
export function useStageProgress(sectionRef, stageRef, onProgress, enabled) {
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!enabled || !section || !stage) return undefined;

    let frame = 0;
    let last = 0;
    let current = null;

    const target = () => {
      const rect = section.getBoundingClientRect();
      const distance = rect.height - stage.offsetHeight;
      return distance > 0 ? Math.min(Math.max(-rect.top / distance, 0), 1) : 0;
    };

    const tick = (time) => {
      const goal = target();
      const elapsed = last ? Math.min(time - last, 64) : 16;
      last = time;
      current = current === null ? goal : current + (goal - current) * (1 - Math.exp(-elapsed / SMOOTHING_MS));
      if (Math.abs(goal - current) < 0.0004) current = goal;
      onProgress(current);
      if (current === goal) {
        frame = 0;
        last = 0;
      } else {
        frame = requestAnimationFrame(tick);
      }
    };

    const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const observer = new ResizeObserver(wake);
    observer.observe(section);
    observer.observe(stage);
    window.addEventListener('scroll', wake, { passive: true });
    wake();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', wake);
    };
  }, [sectionRef, stageRef, onProgress, enabled]);
}

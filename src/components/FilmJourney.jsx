import { useCallback, useEffect, useRef, useState } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useStageProgress } from '../hooks/useStageProgress';
import ScrollTitle from './ScrollTitle';

const FILM_END = 5.85;
// A névoa cobre a tela inteira neste trecho: é onde o recuo da câmera (telas em pé) não aparece.
const MIST = [3.9, 4.6];
// Faixa horizontal do quadro que precisa caber na tela para o letreiro da loja aparecer inteiro.
const SIGN = { center: 0.473, width: 0.43 };

const clamp = (value) => Math.min(Math.max(value, 0), 1);
const between = (value, from, to) => clamp((value - from) / (to - from));
const ease = (value) => value * value * (3 - 2 * value);

// O filme avança e volta com a rolagem: entra no frasco, atravessa o perfume e chega à loja.
// O arquivo tem um quadro-chave a cada 6 quadros, para a busca ser imediata nos dois sentidos.
export default function FilmJourney({ reducedMotion, fallback }) {
  const tallEnough = useMediaQuery('(min-height: 480px)');
  const small = useMediaQuery('(max-width: 900px)');
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const pinned = tallEnough && !reducedMotion && !failed;
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const filmRef = useRef(null);
  const videoRef = useRef(null);
  const headingRef = useRef(null);
  const hintRef = useRef(null);
  const wantedRef = useRef(0);

  const seek = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.seeking) return;
    if (Math.abs(video.currentTime - wantedRef.current) > 0.02) video.currentTime = wantedRef.current;
  }, []);

  const onProgress = useCallback((progress) => {
    const time = between(progress, 0.04, 0.9) * FILM_END;
    wantedRef.current = time;
    seek();

    const film = filmRef.current;
    const amount = ease(between(time, MIST[0], MIST[1]));
    const target = Math.min(1, stageRef.current.clientWidth / (film.offsetWidth * SIGN.width));
    const upright = target < 1;
    const zoom = 1 + (target - 1) * amount;
    const slide = upright ? (0.5 - SIGN.center) * 100 * amount * zoom : 0;
    // Em telas em pé o frasco começa mais baixo, para o título não cair sobre a válvula.
    const drop = upright ? 13 * (1 - ease(between(time, 0.4, 1.7))) : 0;
    film.style.transform = `translate(${slide - 50}%, ${drop - 50}%) scale(${zoom})`;

    const leaving = ease(between(progress, 0.12, 0.24));
    headingRef.current.style.opacity = 1 - leaving;
    headingRef.current.style.transform = `translate3d(0, ${leaving * -40}px, 0)`;
    hintRef.current.style.opacity = 1 - between(progress, 0.02, 0.1);
  }, [seek]);

  useStageProgress(sectionRef, stageRef, onProgress, pinned);

  // Baixa o filme inteiro só quando a seção se aproxima; em memória, cada busca é instantânea.
  useEffect(() => {
    if (!pinned) return undefined;
    const video = videoRef.current;
    const request = new AbortController();
    let url = '';

    const load = async () => {
      try {
        const response = await fetch(`/video/exhibition/entrada-loja-${small ? 960 : 1600}.mp4`, { signal: request.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        if (request.signal.aborted) return;
        url = URL.createObjectURL(blob);
        video.src = url;
        video.load();
      } catch {
        if (!request.signal.aborted) setFailed(true);
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      load();
    }, { rootMargin: '1500px 0px' });
    observer.observe(sectionRef.current);

    return () => {
      request.abort();
      observer.disconnect();
      video.removeAttribute('src');
      video.load();
      if (url) URL.revokeObjectURL(url);
      setReady(false);
    };
  }, [pinned, small]);

  // O Safari do iPhone só desenha quadros buscados depois de um play; toca e pausa na hora.
  const prime = (event) => {
    const video = event.currentTarget;
    const start = () => { video.pause(); video.currentTime = wantedRef.current; setReady(true); };
    video.play().then(start).catch(start);
  };

  const heading = (
    <div>
      <p className="section-label">04 · Exposição em movimento</p>
      <ScrollTitle id="experiencia-titulo"><span>Perfume também</span> se <em>assiste.</em></ScrollTitle>
    </div>
  );

  if (!pinned) {
    return (
      <section className="exhibition section" id="experiencia" aria-labelledby="experiencia-titulo">
        <div className="exhibition__heading">
          <div className="section-heading exhibition__heading-copy">{heading}</div>
        </div>
        <div className="exhibition__grid">{fallback}</div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="journey" id="experiencia" aria-labelledby="experiencia-titulo">
      <div ref={stageRef} className={`journey__stage ${ready ? 'journey__stage--ready' : ''}`}>
        <div ref={filmRef} className="journey__film">
          <img src="/video/exhibition/entrada-loja.webp" alt="" loading="lazy" decoding="async" />
          <video
            ref={videoRef}
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            onLoadedData={prime}
            onSeeked={seek}
            onError={() => { if (videoRef.current?.getAttribute('src')) setFailed(true); }}
          />
        </div>
        <div ref={headingRef} className="journey__heading">{heading}</div>
        <p ref={hintRef} className="composition__hint" aria-hidden="true">Role para entrar no frasco</p>
      </div>
    </section>
  );
}

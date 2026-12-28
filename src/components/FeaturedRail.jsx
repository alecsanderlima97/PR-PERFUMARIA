import { useCallback, useEffect, useRef } from 'react';
import { ChevronRight } from 'lucide-react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useStageProgress } from '../hooks/useStageProgress';
import ScrollTitle from './ScrollTitle';

// Pequena pausa no começo e no fim, para o trilho não sair andando assim que a página para.
const HOLD = 0.05;

// Destaques em trilho horizontal: a página para e os perfumes passam de lado com a rolagem.
// Em telas muito baixas ou com movimento reduzido, volta a ser a grade comum.
export default function FeaturedRail({ perfumes, messageLink, reducedMotion }) {
  const tallEnough = useMediaQuery('(min-height: 440px)');
  const pinned = tallEnough && !reducedMotion;
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const barRef = useRef(null);
  const toneRef = useRef(null);
  const travelRef = useRef(0);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!pinned) return undefined;
    const measure = () => {
      travelRef.current = Math.max(track.scrollWidth - stage.clientWidth, 0);
      section.style.setProperty('--travel', `${travelRef.current}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(track);
    measure();
    return () => {
      observer.disconnect();
      section.style.removeProperty('--travel');
      track.style.transform = '';
      track.querySelectorAll('.product-card__visual img').forEach((img) => { img.style.translate = ''; });
    };
  }, [pinned]);

  const onProgress = useCallback((progress) => {
    const track = trackRef.current;
    const moved = Math.min(Math.max((progress - HOLD) / (1 - HOLD * 2), 0), 1);
    const shift = moved * travelRef.current;
    const viewport = stageRef.current.clientWidth;
    track.style.transform = `translate3d(${-shift}px, 0, 0)`;
    barRef.current.style.transform = `scaleX(${moved})`;
    // O frasco anda um pouco mais devagar que o cartão: dá profundidade sem distorcer nada.
    track.querySelectorAll('.product-card').forEach((card, index) => {
      const center = card.offsetLeft + card.offsetWidth / 2 - shift;
      const offset = Math.min(Math.max((center - viewport / 2) / viewport, -1), 1);
      card.querySelector('.product-card__visual img').style.translate = `${offset * -11}% 0`;
      // O fundo assume o tom do perfume que está no centro da tela.
      toneRef.current.children[index].style.opacity = Math.max(1 - Math.abs(offset) * 1.5, 0).toFixed(3);
    });
  }, []);

  useStageProgress(sectionRef, stageRef, onProgress, pinned);

  // Navegação por teclado: leva a rolagem até o cartão que recebeu o foco.
  const revealFocused = (event) => {
    if (!pinned || !event.target.matches(':focus-visible')) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    const item = event.target.closest('[data-rail-item]');
    if (!item || !travelRef.current) return;
    const shift = item.offsetLeft + item.offsetWidth / 2 - stage.clientWidth / 2;
    const moved = Math.min(Math.max(shift / travelRef.current, 0), 1);
    const progress = HOLD + moved * (1 - HOLD * 2);
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + progress * (section.offsetHeight - stage.offsetHeight), behavior: 'instant' });
  };

  const catalogText = 'Uma pequena vitrine para despertar o interesse. O catálogo completo e a disponibilidade são consultados diretamente com a PR.';

  return (
    <section
      ref={sectionRef}
      className={`featured ${pinned ? 'featured--rail' : 'section'}`}
      id="destaques"
      aria-labelledby="destaques-titulo"
      onFocus={revealFocused}
    >
      <div className="featured__stage" ref={stageRef}>
        {pinned && (
          <div className="featured__tone" ref={toneRef} aria-hidden="true">
            {perfumes.map((perfume) => <span key={perfume.name} />)}
          </div>
        )}
        <div className="featured__track" ref={trackRef}>
          <div className="section-heading">
            <div>
              <p className="section-label">02 · Perfumes em destaque</p>
              <ScrollTitle id="destaques-titulo">Fragrâncias reais.<br /><em>Atendimento próximo.</em></ScrollTitle>
            </div>
            {!pinned && <p>{catalogText}</p>}
          </div>

          <div className="products">
            {perfumes.map((perfume, index) => (
              <article className={`product-card ${perfume.className}`} key={perfume.name} data-rail-item>
                <div className="product-card__visual">
                  <span className="product-card__number">0{index + 1}</span>
                  <img src={perfume.image} alt={`${perfume.name}, da ${perfume.brand}`} loading={pinned ? 'eager' : 'lazy'} decoding="async" />
                  <small>{perfume.source}</small>
                </div>
                <div className="product-card__copy">
                  <p>{perfume.brand}</p>
                  <h3>{perfume.name}</h3>
                  <span>{perfume.family}</span>
                  <small>{perfume.mood}</small>
                  <a
                    href={messageLink(`Olá! Vim pelo site da PR Perfumaria e gostaria de consultar o ${perfume.name}, da ${perfume.brand}.`)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Consultar disponibilidade <ChevronRight size={17} />
                  </a>
                </div>
              </article>
            ))}
          </div>

          {pinned && (
            <div className="featured__more" data-rail-item>
              <p>{catalogText}</p>
              <a
                className="quiet-link"
                href={messageLink('Olá! Vim pelo site da PR Perfumaria e gostaria de consultar outro perfume.')}
                target="_blank"
                rel="noreferrer"
              >
                Perguntar por outro perfume
              </a>
            </div>
          )}
        </div>

        <div className="featured__foot">
          {pinned && <span className="featured__bar" aria-hidden="true"><span ref={barRef} /></span>}
          <p className="legal-note">Marcas e imagens pertencem aos seus respectivos titulares. A PR Perfumaria não declara estoque permanente; confirme a disponibilidade no atendimento.</p>
        </div>
      </div>
    </section>
  );
}

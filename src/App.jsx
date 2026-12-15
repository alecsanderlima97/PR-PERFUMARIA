import { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Instagram,
  Menu,
  MessageCircle,
  X,
} from 'lucide-react';
import ScentComposition from './components/ScentComposition';
import SprayParticles from './components/SprayParticles';
import './index.css';

const WHATSAPP = '5515996966772';
const INTRO_SPRAY_OFFSET = 1;

const perfumes = [
  {
    name: 'Invictus',
    brand: 'Rabanne',
    family: 'Amadeirado fresco',
    mood: 'Energia · frescor · presença',
    image: '/perfumes-real/invictus.avif',
    source: 'Imagem oficial Rabanne',
    className: 'product-card--silver',
  },
  {
    name: 'Good Girl',
    brand: 'Carolina Herrera',
    family: 'Floral ambarado',
    mood: 'Elegância · intensidade · contraste',
    image: '/perfumes-real/good-girl.avif',
    source: 'Imagem oficial Carolina Herrera',
    className: 'product-card--blue',
  },
  {
    name: 'Libre',
    brand: 'Yves Saint Laurent',
    family: 'Floral de lavanda',
    mood: 'Liberdade · sofisticação · calor',
    image: '/perfumes-real/libre.webp',
    source: 'Imagem oficial YSL Beauty',
    className: 'product-card--gold',
  },
];

const exhibitionFilms = [
  {
    source: '/video/exhibition/atomizer-gold.mp4',
    start: 0.35,
    end: 7.25,
    tone: 'amber',
    label: 'Filme de abertura',
    title: 'O detalhe antes da fragrância.',
  },
  {
    source: '/video/exhibition/bottle-and-roses.mp4',
    start: 0.25,
    end: 7.2,
    tone: 'rose',
    number: '01',
    label: 'O frasco',
    title: 'Presença que se revela aos poucos.',
  },
  {
    source: '/video/exhibition/rose-and-amber.mp4',
    start: 0.35,
    end: 7.15,
    tone: 'crimson',
    number: '02',
    label: 'As notas',
    title: 'Rosa, resina e contraste.',
    tilted: true,
  },
  {
    source: '/video/exhibition/golden-mist.mp4',
    start: 0.2,
    end: 7.35,
    tone: 'gold',
    number: '03',
    label: 'O rastro',
    title: 'Uma presença que fica no ar.',
    wide: true,
  },
  {
    source: '/video/exhibition/dark-bottle.mp4',
    // Começa depois da borrifada (0,9 s a 2,9 s), em que o spray sai para os dois lados.
    start: 3.2,
    end: 9.2,
    tone: 'smoke',
    number: '04',
    label: 'A assinatura',
    title: 'Intensidade no silêncio.',
    offset: true,
  },
];

const messageLink = (message) =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;

function Brand() {
  return (
    <a className="brand" href="#inicio" aria-label="PR Perfumaria — início">
      <img src="/logo_pr.jpg" alt="" decoding="async" />
      <span><strong>PR</strong><small>Perfumaria</small></span>
    </a>
  );
}

function WhatsAppCta({ children, message, light = false }) {
  return (
    <a
      className={`cta ${light ? 'cta--light' : ''}`}
      href={messageLink(message)}
      target="_blank"
      rel="noreferrer"
    >
      <MessageCircle size={18} aria-hidden="true" />
      {children}
    </a>
  );
}

function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener?.('change', update);
    return () => mediaQuery.removeEventListener?.('change', update);
  }, []);

  return reducedMotion;
}

// Blocos das seções entram pelos lados conforme a rolagem, alternando esquerda e direita.
// A classe só é aplicada via JS: sem JS ou com movimento reduzido, tudo aparece normalmente.
const REVEAL_TARGETS = [
  '#curadoria .section-label', '#curadoria h2', '#curadoria .statement__media',
  '#destaques .section-heading > *', '#destaques .product-card',
  '#experiencia .exhibition__heading-copy > *', '#experiencia .exhibition__grid > *',
  '#como-funciona .process__intro', '#como-funciona li',
  '#contato .contact__copy', '#contato .contact__products',
].join(', ');

function useScrollReveal(enabled) {
  useEffect(() => {
    if (!enabled) return undefined;
    const elements = [...document.querySelectorAll(REVEAL_TARGETS)];
    elements.forEach((el, index) => {
      el.classList.add('reveal', index % 2 ? 'reveal--right' : 'reveal--left');
    });
    // Checagem por rolagem (com requestAnimationFrame): também revela blocos que ficaram
    // para trás numa rolagem rápida, o que o IntersectionObserver pode perder.
    let pending = elements;
    let frame = 0;
    const check = () => {
      frame = 0;
      const limit = window.innerHeight * 0.88;
      pending = pending.filter((el) => {
        if (el.getBoundingClientRect().top > limit) return true;
        el.classList.add('reveal--visible');
        return false;
      });
      if (!pending.length) window.removeEventListener('scroll', onScroll);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(check); };
    window.addEventListener('scroll', onScroll, { passive: true });
    check();
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      elements.forEach((el) => el.classList.remove('reveal', 'reveal--left', 'reveal--right', 'reveal--visible'));
    };
  }, [enabled]);
}

function ExhibitionFilm({ film, priority = false, className = '', showCaption = true }) {
  const frameRef = useRef(null);
  const videoRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [shouldLoad, setShouldLoad] = useState(priority || reducedMotion);
  const [isVisible, setIsVisible] = useState(priority || reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      return undefined;
    }
    if (!frameRef.current) return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting);
      if (entry.isIntersecting) {
        setShouldLoad(true);
      }
    }, { rootMargin: '220px 0px' });

    observer.observe(frameRef.current);
    return () => observer.disconnect();
  }, [priority, reducedMotion]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion || !isVisible) {
      video?.pause();
      return undefined;
    }

    const playPromise = video.play();
    playPromise?.catch(() => {});
    return undefined;
  }, [isVisible, reducedMotion, shouldLoad]);

  const restartFilm = (video) => {
    video.currentTime = film.start;
    video.play().catch(() => {});
  };

  const filmClassName = [
    'exhibition-film',
    `exhibition-film--${film.tone}`,
    film.wide && 'exhibition-film--wide',
    film.tilted && 'exhibition-film--tilted',
    film.offset && 'exhibition-film--offset',
    className,
  ].filter(Boolean).join(' ');
  const shouldRenderVideo = shouldLoad || reducedMotion;

  const visual = (
    <div className="film__visual" ref={frameRef}>
      {shouldRenderVideo ? (
        <video
          ref={videoRef}
          autoPlay={!reducedMotion}
          muted={!film.sound}
          playsInline
          preload={priority ? 'auto' : 'metadata'}
          onLoadedMetadata={(event) => {
            event.currentTarget.currentTime = Math.min(film.start, Math.max(event.currentTarget.duration - 0.08, 0));
            if (film.sound) event.currentTarget.volume = 0.62;
          }}
          onTimeUpdate={(event) => {
            if (isVisible && event.currentTarget.currentTime >= Math.min(film.end, event.currentTarget.duration - 0.04)) restartFilm(event.currentTarget);
          }}
          onEnded={(event) => { if (isVisible) restartFilm(event.currentTarget); }}
          aria-hidden="true"
        >
          <source src={film.source} type="video/mp4" />
        </video>
      ) : (
        <span className="film__loading" aria-hidden="true" />
      )}
    </div>
  );

  if (!showCaption) {
    return <div className={filmClassName}>{visual}</div>;
  }

  return (
    <figure className={filmClassName}>
      {visual}
      <figcaption>
        <span>{film.number ? `${film.number} · ` : ''}{film.label}</span>
        <strong>{film.title}</strong>
      </figcaption>
    </figure>
  );
}

// Fundo fixo do site: o filme do frasco escuro em loop, sem o trecho da borrifada.
function RoomBackdrop() {
  const film = exhibitionFilms[4];
  const videoRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion) return undefined;
    const sync = () => {
      if (document.hidden) video.pause();
      else video.play().catch(() => {});
    };
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [reducedMotion]);

  const restart = (video) => {
    video.currentTime = film.start;
    if (!reducedMotion) video.play().catch(() => {});
  };

  return (
    <div className={`room-backdrop ${ready ? 'room-backdrop--ready' : ''}`} aria-hidden="true">
      <video
        ref={videoRef}
        muted
        playsInline
        autoPlay={!reducedMotion}
        preload="auto"
        onLoadedMetadata={(event) => {
          event.currentTarget.playbackRate = 0.6;
          event.currentTarget.currentTime = reducedMotion ? film.start + 1 : film.start;
        }}
        onPlay={(event) => { event.currentTarget.playbackRate = 0.6; }}
        onSeeked={() => setReady(true)}
        onTimeUpdate={(event) => {
          if (event.currentTarget.currentTime >= Math.min(film.end, event.currentTarget.duration - 0.04)) restart(event.currentTarget);
        }}
        onEnded={(event) => restart(event.currentTarget)}
      >
        <source src={film.source} type="video/mp4" />
      </video>
      <span className="room-backdrop__veil" />
      <SprayParticles reducedMotion={reducedMotion} />
    </div>
  );
}

function IntroExperience({ stage, onStart, onFinish }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    if (stage === 'gate') {
      video.pause();
      video.currentTime = 0;
      return undefined;
    }

    video.currentTime = INTRO_SPRAY_OFFSET;
    video.volume = 0.72;
    video.play().catch(() => {});
    return undefined;
  }, [stage]);

  const handleStart = () => {
    const video = videoRef.current;
    if (video) {
      video.currentTime = INTRO_SPRAY_OFFSET;
      video.volume = 0.72;
      video.play().catch(() => {});
    }
    onStart();
  };

  if (stage === 'site') return null;

  return (
    <section className={`intro-screen intro-screen--${stage}`} aria-label="Abertura da PR Perfumaria">
      <div className="intro-screen__video">
        <video
          ref={videoRef}
          className="intro-screen__film"
          playsInline
          preload="auto"
          onLoadedMetadata={(event) => {
            event.currentTarget.currentTime = stage === 'playing' ? INTRO_SPRAY_OFFSET : 0;
            if (stage === 'gate') event.currentTarget.pause();
            if (stage === 'playing') event.currentTarget.play().catch(() => {});
          }}
          onEnded={onFinish}
          onError={onFinish}
          aria-label="Filme de abertura da PR Perfumaria"
        >
          <source src="/video/pr-intro.mp4" type="video/mp4" />
        </video>
        <div className="intro-screen__shade" aria-hidden="true" />
        <button
          className={`intro-screen__gate ${stage === 'playing' ? 'intro-screen__gate--fading' : ''}`}
          type="button"
          onClick={stage === 'gate' ? handleStart : undefined}
          aria-label={stage === 'gate' ? 'Entrar na experiência da PR Perfumaria' : undefined}
          aria-hidden={stage === 'playing'}
        >
          <span className="intro-screen__brand"><strong>PR</strong><small>PERFUMARIA</small></span>
          {stage === 'gate' ? <span className="intro-screen__action">Entrar na experiência</span> : null}
        </button>
        {stage === 'playing' ? (
          <button className="intro-screen__skip" type="button" onClick={onFinish}>Entrar no site</button>
        ) : null}
      </div>
    </section>
  );
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [introStage, setIntroStage] = useState('gate');
  const reducedMotion = useReducedMotion();
  useScrollReveal(introStage === 'site' && !reducedMotion);
  const mainMessage = 'Olá! Vim pelo site da PR Perfumaria e quero ajuda para encontrar um perfume que combine comigo.';

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleMenuKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('keydown', handleMenuKeyDown);
    return () => document.removeEventListener('keydown', handleMenuKeyDown);
  }, [menuOpen]);

  const startIntro = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIntroStage('site');
      return;
    }
    setIntroStage('playing');
  };

  return (
    <>
    <div className={`page ${introStage === 'site' ? 'page--entered' : 'page--locked'}`} aria-hidden={introStage !== 'site'}>
      {introStage === 'site' ? <RoomBackdrop /> : null}
      <header className="header">
        <div className="header__inner">
          <Brand />
            <nav id="primary-navigation" className={`nav ${menuOpen ? 'nav--open' : ''}`} aria-label="Navegação principal">
            <a href="#curadoria" onClick={() => setMenuOpen(false)}>A curadoria</a>
            <a href="#destaques" onClick={() => setMenuOpen(false)}>Destaques</a>
            <a href="#experiencia" onClick={() => setMenuOpen(false)}>Experiência</a>
            <a href="#como-funciona" onClick={() => setMenuOpen(false)}>Como funciona</a>
            <a href="#contato" onClick={() => setMenuOpen(false)}>Contato</a>
          </nav>
          <a className="header__contact" href={messageLink(mainMessage)} target="_blank" rel="noreferrer">
            <MessageCircle size={16} /> Falar com a PR
          </a>
          <button
            className="menu"
            type="button"
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="inicio">
          <div className="fog" aria-hidden="true">
            <span className="fog__veil fog__veil--one" />
            <span className="fog__veil fog__veil--two" />
            <span className="fog__veil fog__veil--three" />
          </div>
          <div className="hero__copy">
            <h1>
              Um perfume é como você
              <em> escolhe ser lembrado.</em>
            </h1>
            <p className="hero__lead">Conte seu estilo e a PR indica o perfume certo, pelo WhatsApp.</p>
            <div className="hero__actions">
              <WhatsAppCta message={mainMessage}>Quero uma indicação</WhatsAppCta>
              <a className="quiet-link" href="#destaques">Ver destaques</a>
            </div>
          </div>
        </section>

        <section className="statement section" id="curadoria">
          <p className="section-label">01 · Uma nova forma de escolher</p>
          <div className="statement__grid">
            <h2>O catálogo pode ser enorme. <em>Sua escolha não precisa ser.</em></h2>
            <div className="statement__media">
              <ExhibitionFilm film={exhibitionFilms[2]} showCaption={false} className="exhibition-film--ambient" />
              <div className="statement__copy">
                <p>Em vez de jogar centenas de opções na tela, a PR começa entendendo você: rotina, referências, ocasião e personalidade.</p>
                <p>O site inspira. A conversa transforma essa inspiração em indicações mais certeiras.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="featured section" id="destaques">
          <div className="section-heading">
            <div>
              <p className="section-label">02 · Perfumes em destaque</p>
              <h2>Fragrâncias reais.<br /><em>Atendimento próximo.</em></h2>
            </div>
            <p>Uma pequena vitrine para despertar o interesse. O catálogo completo e a disponibilidade são consultados diretamente com a PR.</p>
          </div>

          <div className="products">
            {perfumes.map((perfume, index) => (
              <article className={`product-card ${perfume.className}`} key={perfume.name}>
                <div className="product-card__visual">
                  <span className="product-card__number">0{index + 1}</span>
                  <img src={perfume.image} alt={`${perfume.name}, da ${perfume.brand}`} loading="lazy" decoding="async" />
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
          <p className="legal-note">Marcas e imagens pertencem aos seus respectivos titulares. A PR Perfumaria não declara estoque permanente; confirme a disponibilidade no atendimento.</p>
        </section>

        <ScentComposition reducedMotion={reducedMotion}>
          <WhatsAppCta message="Olá! Vim pelo site da PR Perfumaria e quero ajuda para encontrar um perfume com as notas que eu gosto.">Montar minha combinação</WhatsAppCta>
        </ScentComposition>

        <section className="exhibition section" id="experiencia">
          <div className="exhibition__heading">
            <div className="section-heading exhibition__heading-copy">
              <div>
                <p className="section-label">04 · Exposição em movimento</p>
                <h2>Perfume também se <em>assiste.</em></h2>
              </div>
              <p>Uma seleção de filmes em alta resolução para traduzir textura, luz e presença — sem transformar a experiência em uma loja comum.</p>
            </div>
          </div>

          <div className="exhibition__grid">
            <ExhibitionFilm film={exhibitionFilms[0]} className="exhibition-film--footer" />
          </div>

        </section>

        <section className="process" id="como-funciona">
          <div className="process__inner">
            <div className="process__intro">
              <p className="section-label">05 · Como funciona</p>
              <h2>Da dúvida à indicação, <em>em uma conversa.</em></h2>
              <p>Sem cadastro, sem carrinho e sem páginas infinitas.</p>
            </div>
            <ol>
              <li><span>01</span><div><h3>Conte o que procura</h3><p>Fale da ocasião, do seu estilo ou de perfumes que já gostou.</p></div></li>
              <li><span>02</span><div><h3>Receba sugestões</h3><p>A PR apresenta possibilidades alinhadas ao seu perfil e confirma a disponibilidade.</p></div></li>
              <li><span>03</span><div><h3>Escolha com mais clareza</h3><p>Tire suas dúvidas diretamente no WhatsApp antes de decidir.</p></div></li>
            </ol>
          </div>
        </section>

        <section className="contact section" id="contato">
          <ExhibitionFilm film={exhibitionFilms[3]} showCaption={false} className="exhibition-film--contact-backdrop" />
          <div className="contact__products" aria-hidden="true">
            <img src="/perfumes-real/libre.webp" alt="" loading="lazy" decoding="async" />
            <img src="/perfumes-real/invictus.avif" alt="" loading="lazy" decoding="async" />
          </div>
          <div className="contact__copy">
            <p className="eyebrow"><span /> Sua fragrância pode começar aqui</p>
            <h2>Não sabe o nome do perfume? <em>Não tem problema.</em></h2>
            <p>Diga como quer se sentir — leve, elegante, marcante ou inesquecível — e deixe a PR ajudar na escolha.</p>
            <WhatsAppCta message={mainMessage} light>Conversar com a PR agora</WhatsAppCta>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer__top">
          <Brand />
          <p>Curadoria de perfumes com atendimento próximo e pessoal.</p>
          <div className="socials">
            <a href="https://www.instagram.com/pr__perfumaria/" target="_blank" rel="noreferrer"><Instagram size={18} /> Instagram</a>
            <a href={messageLink(mainMessage)} target="_blank" rel="noreferrer"><MessageCircle size={18} /> WhatsApp</a>
          </div>
        </div>
        <div className="footer__bottom">
          <span>© 2026 PR Perfumaria</span>
          <span>Experiência digital por <a className="footer__signature" href="https://portal.orquestracs.com" target="_blank" rel="noopener">Orquestra.cs</a></span>
        </div>
      </footer>

      <a className="floating" href={messageLink(mainMessage)} target="_blank" rel="noreferrer" aria-label="Conversar com a PR Perfumaria pelo WhatsApp">
        <MessageCircle size={25} />
      </a>
    </div>
    <IntroExperience stage={introStage} onStart={startIntro} onFinish={() => setIntroStage('site')} />
    </>
  );
}

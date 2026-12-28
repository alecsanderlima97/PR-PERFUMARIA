import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

const STORAGE_KEY = 'pr-musica';
const VOLUME = 0.4;
const STARTERS = ['scroll', 'click', 'touchend', 'keydown'];

const readOff = () => {
  try { return localStorage.getItem(STORAGE_KEY) === 'off'; } catch { return false; }
};
const saveOff = (off) => {
  try {
    if (off) localStorage.setItem(STORAGE_KEY, 'off');
    else localStorage.removeItem(STORAGE_KEY);
  } catch { /* sem armazenamento, a escolha vale só para esta visita */ }
};

// Música de fundo: começa no primeiro clique ou rolagem depois da abertura e respeita quem a desligou.
export default function AmbientMusic({ active }) {
  const audioRef = useRef(null);
  const fadeRef = useRef(0);
  const lastClickRef = useRef(-Infinity);
  const [off, setOff] = useState(readOff);
  const [playing, setPlaying] = useState(false);

  const fadeTo = useCallback((target, duration, after) => {
    clearInterval(fadeRef.current);
    const audio = audioRef.current;
    const from = audio.volume;
    const began = performance.now();
    fadeRef.current = setInterval(() => {
      const amount = Math.min((performance.now() - began) / duration, 1);
      audio.volume = from + (target - from) * amount;
      if (amount < 1) return;
      clearInterval(fadeRef.current);
      after?.();
    }, 40);
  }, []);

  const start = useCallback(() => {
    const audio = audioRef.current;
    if (audio.paused) audio.volume = 0;
    return audio.play().then(() => { setPlaying(true); fadeTo(VOLUME, 2200); });
  }, [fadeTo]);

  const stop = useCallback(() => {
    setPlaying(false);
    fadeTo(0, 350, () => audioRef.current?.pause());
  }, [fadeTo]);

  // O iPhone só libera o áudio dentro de um toque: o clique que abre o site já deixa a música autorizada.
  useEffect(() => {
    if (active) return undefined;
    let unlocked = false;
    const onClick = () => {
      lastClickRef.current = performance.now();
      if (unlocked || off) return;
      unlocked = true;
      const audio = audioRef.current;
      audio.play().catch(() => {});
      audio.pause();
    };
    window.addEventListener('click', onClick, true);
    return () => window.removeEventListener('click', onClick, true);
  }, [active, off]);

  useEffect(() => {
    if (!active || off || playing) return undefined;
    let pending = false;
    const attempt = () => {
      if (pending) return;
      pending = true;
      start().catch(() => { pending = false; });
    };
    // Quem clicou em "Entrar no site" já deu o clique.
    if (performance.now() - lastClickRef.current < 800) attempt();
    STARTERS.forEach((name) => window.addEventListener(name, attempt, { passive: true }));
    return () => STARTERS.forEach((name) => window.removeEventListener(name, attempt));
  }, [active, off, playing, start]);

  // Aba oculta (ou WhatsApp aberto): silêncio até a pessoa voltar.
  useEffect(() => {
    if (!playing) return undefined;
    const audio = audioRef.current;
    const onVisibility = () => {
      if (document.hidden) audio.pause();
      else audio.play().catch(() => setPlaying(false));
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [playing]);

  useEffect(() => () => clearInterval(fadeRef.current), []);

  const toggle = () => {
    const turnOff = playing;
    saveOff(turnOff);
    setOff(turnOff);
    if (turnOff) stop();
    else start().catch(() => {});
  };

  const Icon = playing ? Volume2 : VolumeX;

  return (
    <>
      <audio ref={audioRef} src="/audio/musica-ambiente.mp3" loop preload="none" />
      <button className="music" type="button" aria-pressed={playing} aria-label="Música de fundo" title={playing ? 'Desligar música' : 'Ligar música'} onClick={toggle}>
        <Icon size={19} aria-hidden="true" />
      </button>
    </>
  );
}

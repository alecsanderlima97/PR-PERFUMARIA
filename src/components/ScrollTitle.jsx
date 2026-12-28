import { Children, cloneElement, isValidElement, useEffect, useRef } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';

// Faixa da tela (de baixo para cima) em que o título se forma.
const START = 0.96;
const END = 0.58;

const titles = new Set();
let frame = 0;

// Lê todas as posições antes de escrever, para não forçar o navegador a recalcular a cada título.
function update() {
  frame = 0;
  const height = window.innerHeight;
  const atEnd = document.documentElement.scrollHeight - height - window.scrollY < 2;
  const shown = [...titles].map((title) => {
    const { top } = title.getBoundingClientRect();
    return atEnd ? 1 : Math.min(Math.max((height * START - top) / (height * (START - END)), 0), 1);
  });
  [...titles].forEach((title, index) => {
    const value = shown[index].toFixed(3);
    if (title.dataset.shown === value) return;
    title.dataset.shown = value;
    title.style.setProperty('--shown', value);
    title.classList.toggle('title--whole', shown[index] === 1);
  });
}

const wake = () => { if (!frame) frame = requestAnimationFrame(update); };

function follow(title) {
  if (!titles.size) {
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
  }
  titles.add(title);
  wake();
  return () => {
    titles.delete(title);
    title.classList.remove('title--whole');
    title.style.removeProperty('--shown');
    delete title.dataset.shown;
    if (titles.size) return;
    window.removeEventListener('scroll', wake);
    window.removeEventListener('resize', wake);
    cancelAnimationFrame(frame);
    frame = 0;
  };
}

function splitWords(node, start) {
  let index = start;
  const content = Children.map(node, (child) => {
    if (typeof child === 'string') {
      return child.split(/(\s+)/).map((part) => {
        if (!part.trim()) return part;
        const word = <span className="word" style={{ '--i': index }}>{part}</span>;
        index += 1;
        return word;
      });
    }
    if (isValidElement(child) && child.props.children) {
      const inner = splitWords(child.props.children, index);
      index = inner.index;
      return cloneElement(child, undefined, inner.content);
    }
    return child;
  });
  return { content, index };
}

// Título que se forma palavra por palavra com a rolagem e se desfaz ao voltar.
// Com `timed`, a sequência roda sozinha uma vez (abertura do site). Com movimento reduzido, fica pronto.
export default function ScrollTitle({ as = 'h2', timed = false, children, ...props }) {
  const Tag = as;
  const titleRef = useRef(null);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const scrubbed = !timed && !reducedMotion;
  const { content, index: words } = splitWords(children, 0);

  useEffect(() => (scrubbed ? follow(titleRef.current) : undefined), [scrubbed]);

  let mode = '';
  if (scrubbed) mode = 'title--scrub';
  else if (!reducedMotion) mode = 'title--timed';

  return <Tag {...props} ref={titleRef} className={mode} style={{ '--words': words }}>{content}</Tag>;
}

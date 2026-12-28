import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, MessageCircle } from 'lucide-react';
import ScrollTitle from './ScrollTitle';

const MAX_NOTES = 2;

const notes = [
  { name: 'Cítricos', image: 'laranja' },
  { name: 'Florais', image: 'petala-rosa' },
  { name: 'Baunilha', image: 'baunilha' },
  { name: 'Especiarias', image: 'anis' },
  { name: 'Amadeirados', image: 'cedro' },
  { name: 'Âmbar', image: 'ambar' },
];

const choices = [
  {
    key: 'moment',
    label: 'Momento',
    question: 'Para qual momento?',
    options: [
      { name: 'Dia a dia' },
      { name: 'Trabalho' },
      { name: 'Noite' },
      { name: 'Presente', hint: 'para outra pessoa' },
    ],
  },
  {
    key: 'presence',
    label: 'Presença',
    question: 'Quanta presença ele deve ter?',
    options: [
      { name: 'Leve', hint: 'só quem chega perto sente' },
      { name: 'Equilibrada', hint: 'acompanha sem dominar' },
      { name: 'Marcante', hint: 'fica no ar quando você sai' },
    ],
  },
  {
    key: 'line',
    label: 'Linha',
    question: 'Que linha você procura?',
    options: [
      { name: 'Feminina' },
      { name: 'Masculina' },
      { name: 'Compartilhável', hint: 'serve para os dois' },
      { name: 'Tanto faz' },
    ],
  },
];

const TOTAL = choices.length + 1;
const emptyAnswers = { notes: [], moment: '', presence: '', line: '' };

const buildMessage = (answers) => [
  'Olá! Montei o rótulo do meu perfume no site da PR Perfumaria e quero uma indicação.',
  '',
  `Notas: ${answers.notes.length ? answers.notes.join(' e ') : 'ainda não sei, quero ajuda'}`,
  ...choices.map((choice) => `${choice.label}: ${answers[choice.key]}`),
].join('\n');

// Quiz de quatro perguntas que vai preenchendo um rótulo. As respostas ficam só na memória da
// página e saem dela apenas na mensagem que a pessoa decide enviar pelo WhatsApp.
export default function ScentQuiz({ messageLink }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(emptyAnswers);
  const questionRef = useRef(null);
  const labelRef = useRef(null);
  const movedRef = useRef(false);
  const done = step === TOTAL;
  const choice = choices[step - 1];

  useEffect(() => {
    if (!movedRef.current) return;
    questionRef.current?.focus({ preventScroll: true });
    // No celular o rótulo fica acima da pergunta: volta até ele para a pessoa ver o que mudou.
    if (window.matchMedia('(max-width: 820px)').matches) labelRef.current?.scrollIntoView({ block: 'start' });
  }, [step]);

  const goTo = (next) => {
    movedRef.current = true;
    setStep(next);
  };

  const toggleNote = (name) => {
    setAnswers((current) => {
      if (current.notes.includes(name)) return { ...current, notes: current.notes.filter((note) => note !== name) };
      return { ...current, notes: [...current.notes, name].slice(-MAX_NOTES) };
    });
  };

  const skipNotes = () => {
    setAnswers((current) => ({ ...current, notes: [] }));
    goTo(1);
  };

  const choose = (name) => {
    setAnswers((current) => ({ ...current, [choice.key]: name }));
    goTo(step + 1);
  };

  const restart = () => {
    setAnswers(emptyAnswers);
    goTo(0);
  };

  const picked = answers.notes.map((name) => notes.find((note) => note.name === name));
  const title = answers.notes.join(' & ') || (step > 0 ? 'A descobrir' : 'Seu perfume');

  return (
    <section className="quiz" id="descubra" aria-labelledby="descubra-titulo">
      <div className="quiz__inner">
        <div className="quiz__intro">
          <p className="section-label">05 · Descubra o seu</p>
          <ScrollTitle id="descubra-titulo">Monte o rótulo <em>do seu perfume.</em></ScrollTitle>
        </div>

        <div ref={labelRef} className={`scent-label ${done ? 'scent-label--done' : ''}`} data-presence={answers.presence || undefined}>
          <div className="scent-label__paper">
            <p className="scent-label__brand">PR Perfumaria</p>
            <p className={`scent-label__title ${step === 0 && !picked.length ? 'scent-label__title--empty' : ''}`}>{title}</p>
            <dl>
              {choices.map((item) => (
                <div key={item.key}>
                  <dt>{item.label}</dt>
                  <dd className={answers[item.key] ? 'is-filled' : ''}>{answers[item.key] || <span className="sr-only">a responder</span>}</dd>
                </div>
              ))}
            </dl>
          </div>
          {picked.map((note, index) => (
            <img key={note.name} className={`scent-label__note scent-label__note--${index + 1}`} src={`/ingredientes/${note.image}.webp`} alt="" />
          ))}
        </div>

        <div className="quiz__panel">
          <div className="quiz__progress">
            <span>{done ? 'Rótulo pronto' : `Pergunta ${step + 1} de ${TOTAL}`}</span>
            <span className="quiz__track" aria-hidden="true"><span style={{ transform: `scaleX(${step / TOTAL})` }} /></span>
          </div>

          <div className="quiz__step" key={step}>
            {step === 0 && (
              <>
                <h3 ref={questionRef} tabIndex={-1}>Que notas combinam com você?</h3>
                <p className="quiz__help">Escolha até duas.</p>
                <div className="quiz__notes" role="group" aria-label="Notas">
                  {notes.map((note) => {
                    const active = answers.notes.includes(note.name);
                    return (
                      <button key={note.name} type="button" aria-pressed={active} onClick={() => toggleNote(note.name)}>
                        <img src={`/ingredientes/${note.image}.webp`} alt="" loading="lazy" decoding="async" />
                        <span>{note.name}</span>
                        {active && <Check size={16} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
                <div className="quiz__actions">
                  <button className="cta" type="button" disabled={!picked.length} onClick={() => goTo(1)}>Continuar</button>
                  <button className="quiz__text-button" type="button" onClick={skipNotes}>Ainda não sei</button>
                </div>
              </>
            )}

            {choice && !done && (
              <>
                <h3 ref={questionRef} tabIndex={-1}>{choice.question}</h3>
                <div className="quiz__options" role="group" aria-label={choice.question}>
                  {choice.options.map((option) => {
                    const active = answers[choice.key] === option.name;
                    return (
                      <button key={option.name} type="button" aria-pressed={active} onClick={() => choose(option.name)}>
                        <span>{option.name}</span>
                        {option.hint && <small>{option.hint}</small>}
                        {active && <Check size={18} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {done && (
              <>
                <h3 ref={questionRef} tabIndex={-1}>Agora a PR encontra o perfume.</h3>
                <p className="quiz__help">Seu rótulo vai pronto na mensagem. Nada fica guardado no site: as respostas só saem daqui se você enviar.</p>
                <div className="quiz__actions">
                  <a className="cta" href={messageLink(buildMessage(answers))} target="_blank" rel="noreferrer">
                    <MessageCircle size={18} aria-hidden="true" /> Enviar para a PR
                  </a>
                  <button className="quiz__text-button" type="button" onClick={restart}>Começar de novo</button>
                </div>
              </>
            )}
          </div>

          {step > 0 && (
            <button className="quiz__back" type="button" onClick={() => goTo(step - 1)}>
              <ArrowLeft size={16} aria-hidden="true" /> Voltar
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

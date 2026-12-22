// The guide in steps: a picture and a few lines each
import { useEffect, useRef, useState } from 'react';
import { Rich } from '../../ui/Rich';
import { useLang, type Lang } from '../../ui/useLang';
import { useT, useTexts } from '../texts';
import { navBack } from '../navigation';

const PICTURES = ['home', 'lobby', 'join', 'draw', 'board', 'reveal', 'result', 'watch', 'online', 'party'];
const SAME_IN_ALL = ['party']; // one picture for every language
const SWIPE = 60; // px

const pictureOf = (step: number, lang: Lang) => {
  const name = PICTURES[step];
  return `img/help/${SAME_IN_ALL.includes(name) ? name : `${name}-${lang}`}.jpg?v=1`;
};

export function HelpScreen() {
  const t = useT();
  const lang = useLang();
  const { helpSteps } = useTexts();
  const [step, setStep] = useState(0);
  const swipeFrom = useRef<number | null>(null);
  const last = helpSteps.length - 1;
  const move = (by: number) => setStep((now) => Math.max(0, Math.min(last, now + by)));

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  // Loads the pictures before and after this one
  useEffect(() => {
    for (const near of [step - 1, step + 1]) if (PICTURES[near]) new Image().src = pictureOf(near, lang);
  }, [step, lang]);

  const { t: title, b: lines } = helpSteps[step];
  return (
    <section id="help" className="screen">
      <div className="helpWrap">
        <div className="setBar">
          <h1>{t('helpTitle')}</h1>
          <div className="acts">
            <button id="helpBack" type="button" className="ghost" onClick={() => navBack()}>
              {t('back')}
            </button>
          </div>
        </div>
        <div
          className="helpCard"
          onPointerDown={(event) => {
            swipeFrom.current = event.clientX;
          }}
          onPointerUp={(event) => {
            const way = swipeFrom.current === null ? 0 : event.clientX - swipeFrom.current;
            swipeFrom.current = null;
            if (Math.abs(way) > SWIPE) move(way < 0 ? 1 : -1);
          }}
        >
          <div className="helpImg">
            <img id="helpImg" src={pictureOf(step, lang)} alt="" />
          </div>
          <div className="helpText">
            <div id="helpNum" className="helpNum">
              {t('helpStep', { n: step + 1, t: helpSteps.length })}
            </div>
            <h2 id="helpH">{title}</h2>
            <ul id="helpUl" className={lines.length > 4 ? 'long' : ''}>
              {lines.map((line, index) => (
                <li key={index}>
                  <Rich text={line} />
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="helpNav">
          <button id="helpPrev" type="button" className="big secondary" disabled={step === 0} onClick={() => move(-1)}>
            ⬅️
          </button>
          <div id="helpDots" className="helpDots">
            {helpSteps.map((_, index) => (
              <button
                key={index}
                type="button"
                className={`dot${index === step ? ' on' : ''}`}
                aria-label={String(index + 1)}
                onClick={() => setStep(index)}
              />
            ))}
          </div>
          <button id="helpNext" type="button" className="big" disabled={step === last} onClick={() => move(1)}>
            ➡️
          </button>
        </div>
      </div>
    </section>
  );
}

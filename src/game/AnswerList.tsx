// Activity: what was drawn or described in every turn, and who guessed it
import { type Lang } from '../ui/useLang';
import { type ActivityGame, type Turn } from './album/saved-games';
import { useT } from './texts';
import { VoiceClips } from './VoiceClips';

export type Answer = Turn & { wx?: Partial<Record<Lang, string>> }; // wx: the word in the other languages

type Props = {
  game: ActivityGame & { lang?: Lang };
  answers: Answer[];
  pictures?: boolean;
  me?: string; // id of the player on this device
};

// The word in the language of this device, large, and the other languages in small letters
function Word({ answer: { word, wx = {} }, gameLang }: { answer: Answer; gameLang?: Lang }) {
  const lang: Lang = I18N.lang;
  const shown = wx[lang] ? lang : gameLang;
  const others = Object.entries(wx).filter(([code, text]) => code !== shown && text);
  return (
    <>
      <b className="actAnsW">{wx[lang] || word || (gameLang && wx[gameLang]) || '?'}</b>
      {others.length > 0 && (
        <small className="actAnsO">
          {others.map(([code, text], index) => (
            <span key={code}>
              {index > 0 && ' · '}
              <i>{code.toUpperCase()}</i> {text}
            </span>
          ))}
        </small>
      )}
    </>
  );
}

export function AnswerList({ game, answers, pictures = false, me }: Props) {
  const t = useT();
  if (!answers.length) return <div className="chatEmpty">{t('actNoTurns')}</div>;
  return answers.map((answer) => {
    const { n, mode, winner, drawer, img, voice, pts, got, cheat, skip } = answer;
    return (
      <div key={n} className={`actAns${winner ? ' win' : ''}`}>
        {pictures &&
          (img ? <img src={img} alt="" /> : <div className="actAnsNo">{mode === 'voice' ? '🎤' : '🖼️'}</div>)}
        <div className="actAnsT">
          <span className="actAnsBy">
            {t(mode === 'voice' ? 'actDescribed' : 'actDrew', { name: chAvName(game, drawer) })}
          </span>
          <Word answer={answer} gameLang={game.lang} />
          {!!voice?.length && <VoiceClips prefix={`a${n}`} clips={voice} small />}
          <span className="actAnsR">
            {winner ? (
              <>
                ✅ <span className={winner === me ? 'me' : ''}>{chAvName(game, winner)}</span> +{pts || 0}
                {got?.text && ` · “${got.text}”${got.lang ? ` ${LANG_FLAG[got.lang] || ''}` : ''}`}
                {actBonusTag(answer)}
              </>
            ) : (
              t(cheat ? 'actCheatTag' : skip ? 'actSkipBtn' : 'actNobody')
            )}
          </span>
        </div>
      </div>
    );
  });
}

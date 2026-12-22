// Activity: what was drawn or described in every turn, and who guessed it
import { type Lang } from '../ui/useLang';
import { type ActivityGame, type Turn } from './album/saved-games';
import { useT } from './texts';
import { VoiceClips } from './VoiceClips';
import { WordIn } from './WordIn';
import { chAvName } from './rules/people';
import { LANG_FLAG, actBonusTag } from './rules/answers';

export type Answer = Turn & { wx?: Partial<Record<Lang, string>> }; // wx: the word in the other languages

type Props = {
  game: ActivityGame & { lang?: Lang };
  answers: Answer[];
  pictures?: boolean;
  me?: string; // id of the player on this device
};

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
          <WordIn
            words={answer.wx || {}}
            fallback={game.lang}
            word={answer.word}
            className="actAnsW"
            others="actAnsO"
          />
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

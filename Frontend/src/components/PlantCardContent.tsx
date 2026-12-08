import { useEffect, useState } from 'react';
import { unlockPlant } from '../api/floradex';
import { ApiPlant, DexStatus } from '../types/plant';
import { isSpeechSupported, speakText, stopSpeaking } from '../utils/speech';
import { AnkurAvatar } from './AnkurAvatar';

interface PlantCardContentProps {
  deviceId: string;
  plant: ApiPlant;
  dexStatus: DexStatus;
  onUnlocked: (newStatus: DexStatus) => void;
}

export function PlantCardContent({
  deviceId,
  plant,
  dexStatus,
  onUnlocked,
}: PlantCardContentProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);
  const [quizError, setQuizError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedOption(null);
    setQuizFeedback(null);
    setQuizError(null);
    stopSpeaking();
    setIsSpeaking(false);
    return () => {
      stopSpeaking();
    };
  }, [plant.id]);

  const speechText = [
    plant.commonName,
    plant.type ? `Type: ${plant.type}.` : '',
    plant.habitat ? `Habitat: ${plant.habitat}.` : '',
    plant.greeting ?? '',
    plant.fact ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const handleToggleVoice = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    speakText(speechText, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleQuizSubmit = async () => {
    if (selectedOption === null || isSubmittingQuiz) return;
    setIsSubmittingQuiz(true);
    setQuizError(null);
    setQuizFeedback(null);

    try {
      const res = await unlockPlant(deviceId, plant.id, selectedOption);
      if (res.correct) {
        setQuizFeedback({
          correct: true,
          message: `Awesome! You unlocked ${plant.commonName} (${res.level} Level)!`,
        });
        onUnlocked(res.dex_status);
      } else {
        setQuizFeedback({
          correct: false,
          message: 'Not quite! Read Ankur’s clue above and try another answer.',
        });
      }
    } catch (err: unknown) {
      setQuizError(
        err instanceof Error ? err.message : 'Could not submit your quiz answer.'
      );
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  const isUnlocked = dexStatus === 'unlocked';
  const hasQuiz =
    !isUnlocked && Boolean(plant.quizQuestion) && plant.quizOptions.length > 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Dex Voice */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold tracking-wider uppercase text-jungle-sage">
            <span>{plant.type}</span>
            {plant.habitat && (
              <>
                <span aria-hidden="true">·</span>
                <span>{plant.habitat}</span>
              </>
            )}
          </div>
          <h2 className="mt-1 font-headline text-[28px] leading-[34px] font-bold text-jungle-text">
            {plant.commonName}
          </h2>
          {plant.scientificName && (
            <p className="text-[14px] italic text-jungle-muted">
              {plant.scientificName}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isSpeechSupported() && speechText && (
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label={isSpeaking ? 'Stop Dex Voice' : 'Listen with Dex Voice'}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl font-title text-[13px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isSpeaking
                  ? 'jungle-gold-btn'
                  : 'bg-jungle-bg/70 border border-jungle-border-gold text-jungle-gold-light hover:bg-jungle-surface-soft'
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px] material-symbols-filled"
                aria-hidden="true"
              >
                {isSpeaking ? 'stop_circle' : 'volume_up'}
              </span>
              <span>{isSpeaking ? 'Stop' : 'Dex Voice'}</span>
            </button>
          )}

          <span
            title={isUnlocked ? 'Unlocked in My Dex' : 'Seen — answer quiz to unlock'}
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border ${
              isUnlocked
                ? 'bg-jungle-gold/20 border-jungle-border-gold text-jungle-gold-light'
                : 'bg-jungle-emerald/20 border-jungle-sage/40 text-jungle-sage'
            }`}
          >
            <span
              className="material-symbols-outlined text-[20px] material-symbols-filled"
              aria-hidden="true"
            >
              {isUnlocked ? 'verified' : 'visibility'}
            </span>
          </span>
        </div>
      </div>

      {/* Ankur Fact / Greeting */}
      {(plant.greeting || plant.fact || plant.hint) && (
        <div className="rounded-2xl bg-jungle-bg/65 border border-jungle-border p-4 flex items-start gap-3.5">
          <AnkurAvatar className="w-14 h-14 rounded-xl border border-jungle-border" />
          <div className="flex flex-col gap-1">
            <span className="font-label text-[11px] font-bold tracking-wider uppercase text-jungle-gold">
              Ankur says
            </span>
            {plant.greeting && (
              <p className="font-title text-[15px] font-bold text-jungle-text">
                {plant.greeting}
              </p>
            )}
            {plant.fact ? (
              <p className="text-[14px] text-jungle-muted leading-relaxed">
                {plant.fact}
              </p>
            ) : (
              plant.hint && (
                <p className="text-[14px] text-jungle-muted leading-relaxed">
                  {plant.hint}
                </p>
              )
            )}
          </div>
        </div>
      )}

      {/* Optional Sunlight & Water */}
      {(plant.sunlight || plant.water) && (
        <div className="grid grid-cols-2 gap-3">
          {plant.sunlight && (
            <div className="rounded-2xl bg-jungle-bg/60 border border-jungle-border-gold/40 p-3.5 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-jungle-gold/20 text-jungle-gold-light flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-[20px] material-symbols-filled"
                  aria-hidden="true"
                >
                  wb_sunny
                </span>
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-jungle-gold">
                  Sunlight
                </p>
                <p className="font-title text-[14px] font-bold text-jungle-text">
                  {plant.sunlight}
                </p>
              </div>
            </div>
          )}
          {plant.water && (
            <div className="rounded-2xl bg-jungle-bg/60 border border-jungle-border p-3.5 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-jungle-emerald/25 text-jungle-sage flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-[20px] material-symbols-filled"
                  aria-hidden="true"
                >
                  water_drop
                </span>
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-jungle-sage">
                  Water
                </p>
                <p className="font-title text-[14px] font-bold text-jungle-text">
                  {plant.water}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Optional Growth Stages (hidden when null) */}
      {plant.stages && plant.stages.length > 0 && (
        <div className="rounded-2xl bg-jungle-bg/65 border border-jungle-border p-4 flex flex-col gap-2.5">
          <h3 className="font-title text-[14px] font-bold uppercase tracking-wider text-jungle-sage">
            Growth Stages
          </h3>
          <ol className="flex flex-col gap-2">
            {plant.stages.map((stage, idx) => (
              <li key={`${stage.label}-${idx}`} className="flex items-start gap-2.5 text-[14px]">
                <span className="w-6 h-6 rounded-full bg-jungle-emerald/25 text-jungle-sage flex items-center justify-center shrink-0 text-[12px] font-extrabold">
                  {idx + 1}
                </span>
                <div>
                  <span className="font-bold text-jungle-text">{stage.label}</span>
                  {stage.detail && (
                    <span className="text-jungle-muted"> — {stage.detail}</span>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Kid-safe exploration reminder */}
      <div className="rounded-2xl bg-jungle-bg/60 border border-jungle-border-gold/40 p-3.5 flex items-center gap-3">
        <span className="w-8 h-8 rounded-full bg-jungle-gold/20 text-jungle-gold-light flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            shield
          </span>
        </span>
        <p className="text-[13px] font-semibold text-jungle-muted leading-snug">
          Admire plants with your eyes and explore with an adult.
        </p>
      </div>

      {/* Unlock Quiz */}
      {hasQuiz && (
        <div className="rounded-2xl border border-jungle-border-gold bg-jungle-bg/70 p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span
              className="material-symbols-outlined text-[20px] text-jungle-gold-light material-symbols-filled"
              aria-hidden="true"
            >
              quiz
            </span>
            <h3 className="font-title text-[15px] font-extrabold uppercase tracking-wider text-jungle-gold-light">
              Unlock Quiz
            </h3>
          </div>
          <p className="text-[15px] font-bold text-jungle-text">
            {plant.quizQuestion}
          </p>

          <div className="flex flex-col gap-2">
            {plant.quizOptions.map((option, idx) => {
              const isSelected = selectedOption === idx;
              return (
                <button
                  key={`${idx}-${option}`}
                  type="button"
                  disabled={isSubmittingQuiz}
                  onClick={() => setSelectedOption(idx)}
                  className={`w-full text-left min-h-[44px] px-4 py-2.5 rounded-xl border text-[14px] font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-jungle-surface-soft border-jungle-border-gold text-jungle-gold-light'
                      : 'bg-jungle-card/80 border-jungle-border text-jungle-text hover:border-jungle-sage/50'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {quizFeedback && (
            <p
              className={`rounded-xl px-3.5 py-2.5 text-[14px] font-bold border ${
                quizFeedback.correct
                  ? 'bg-jungle-emerald/20 border-jungle-sage/40 text-jungle-sage'
                  : 'bg-jungle-gold/15 border-jungle-border-gold text-jungle-gold-light'
              }`}
            >
              {quizFeedback.message}
            </p>
          )}

          {quizError && (
            <p className="rounded-xl bg-jungle-coral-bg border border-jungle-coral/40 text-jungle-text px-3.5 py-2.5 text-[14px] font-bold">
              {quizError}
            </p>
          )}

          <button
            type="button"
            disabled={selectedOption === null || isSubmittingQuiz}
            onClick={handleQuizSubmit}
            className="min-h-[44px] px-5 py-2.5 rounded-xl jungle-gold-btn font-title text-[14px] font-extrabold uppercase disabled:opacity-50 cursor-pointer self-start"
          >
            {isSubmittingQuiz ? 'Checking...' : 'Check Answer & Unlock'}
          </button>
        </div>
      )}

      {/* Optional Source Link (hidden when null) */}
      {plant.sourceUrl && (
        <div className="text-[13px] text-jungle-muted">
          <a
            href={plant.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-jungle-gold-light hover:underline"
          >
            <span>Learn more</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              open_in_new
            </span>
          </a>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, GraduationCap, RotateCcw, XCircle } from 'lucide-react';
import { buildQuiz, markQuizSeen, PlayableQuestion } from '../data/quizBank';
import { GlossaryText } from './GlossaryText';
import { SunEarthExplorer } from './SunEarthExplorer';

type ClassTab = 'diagram' | 'quiz';

/* ------------------------------------------------------------------ */
/* Quiz                                                                */
/* ------------------------------------------------------------------ */

const QUIZ_LEN = 5;

const Quiz: React.FC = () => {
  const [quiz, setQuiz] = useState<PlayableQuestion[]>(() => buildQuiz(QUIZ_LEN));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);

  // Remember what was shown so the next round brings different questions.
  useEffect(() => {
    markQuizSeen(quiz.map((q) => q.id));
  }, [quiz]);

  const done = idx >= quiz.length;
  const q = quiz[idx];

  const restart = () => {
    setQuiz(buildQuiz(QUIZ_LEN));
    setIdx(0);
    setPicked(null);
    setScore(0);
    setRound((r) => r + 1);
  };

  const answer = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.correctIndex) setScore((s) => s + 1);
  };

  if (done) {
    const msg =
      score === quiz.length
        ? 'Perfect — you could teach this class!'
        : score >= 3
        ? 'Nice work. You know your space weather.'
        : 'Good start. Try the diagram, then take a new quiz.';
    return (
      <div data-testid="quiz-result" className="mt-4 rounded-xl border border-[#5d79a8]/35 bg-[#08101f]/75 p-6 text-center">
        <GraduationCap className="mx-auto h-8 w-8 text-[#9fb6dc]" aria-hidden="true" />
        <div className="mt-2 text-3xl font-bold text-white">
          {score} <span className="text-[#8eaad4]">/ {quiz.length}</span>
        </div>
        <p className="mt-1 text-sm text-[#c4d6f0]">{msg}</p>
        <button
          type="button"
          onClick={restart}
          className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#8aa3cf]/45 bg-[#27395f]/50 px-4 py-1.5 text-xs font-semibold text-[#dbe5f6] hover:bg-[#2f4573]/60"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          New quiz with different questions
        </button>
      </div>
    );
  }

  return (
    <div data-testid="quiz" className="mt-4">
      <div className="flex items-center justify-between font-mono text-[11px] text-[#9eb6dc]">
        <span>
          Round {round} · Question {idx + 1} of {quiz.length}
        </span>
        <span>Score {score}</span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded bg-white/10" aria-hidden="true">
        <div className="h-full bg-[#8aa3cf] transition-all" style={{ width: `${(idx / quiz.length) * 100}%` }} />
      </div>

      <div className="mt-3 rounded-xl border border-[#5d79a8]/35 bg-[#08101f]/75 p-4">
        <span className="inline-block rounded border border-[#8aa3cf]/30 bg-[#27395f]/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#a9bcd9]">
          {q.topic}
        </span>
        <h3 className="mt-2 text-base font-bold leading-snug text-white">{q.question}</h3>

        <div className="mt-3 grid gap-2" role="group" aria-label="Answer choices">
          {q.options.map((opt, i) => {
            const isRight = i === q.correctIndex;
            const isPicked = picked === i;
            const state =
              picked === null
                ? 'border-[#5d79a8]/30 bg-[#0a1428]/60 hover:border-[#8aa3cf]/70 hover:bg-[#16264a]/70 text-[#e6edf8]'
                : isRight
                ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-100'
                : isPicked
                ? 'border-rose-400/70 bg-rose-500/15 text-rose-100'
                : 'border-white/10 bg-[#061430]/40 text-[#8eaad4]';
            return (
              <button
                key={i}
                type="button"
                disabled={picked !== null}
                onClick={() => answer(i)}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:cursor-default ${state}`}
              >
                <span>{opt}</span>
                {picked !== null && isRight && <CheckCircle2 className="h-4 w-4 shrink-0" aria-label="Correct answer" />}
                {picked !== null && isPicked && !isRight && <XCircle className="h-4 w-4 shrink-0" aria-label="Your answer, incorrect" />}
              </button>
            );
          })}
        </div>

        {picked !== null && (
          <div aria-live="polite" className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
            <div className={`text-xs font-bold ${picked === q.correctIndex ? 'text-emerald-300' : 'text-rose-300'}`}>
              {picked === q.correctIndex ? 'Correct!' : 'Not quite.'}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#c4d6f0]">
              <GlossaryText text={q.explain} />
            </p>
            <button
              type="button"
              onClick={() => {
                setIdx((n) => n + 1);
                setPicked(null);
              }}
              className="mt-2.5 cursor-pointer rounded-lg border border-[#8aa3cf]/45 bg-[#27395f]/50 px-3.5 py-1 text-xs font-semibold text-[#dbe5f6] hover:bg-[#2f4573]/60"
            >
              {idx + 1 === quiz.length ? 'See my score' : 'Next question →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

export const ClassroomMode: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const [tab, setTab] = useState<ClassTab>('diagram');
  const tabs: { id: ClassTab; label: string }[] = [
    { id: 'diagram', label: 'Sun–Earth diagram' },
    { id: 'quiz', label: 'Quick quiz' },
  ];
  return (
    <div data-testid="classroom-mode">
      <div role="tablist" aria-label="Classroom activities" className="mt-3 flex gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
              tab === t.id
                ? 'border-[#8aa3cf]/60 bg-[#27395f]/70 text-white'
                : 'border-transparent text-[#bdd2f0] hover:bg-white/5 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'diagram' ? <SunEarthExplorer reducedMotion={reducedMotion} /> : <Quiz />}
    </div>
  );
};

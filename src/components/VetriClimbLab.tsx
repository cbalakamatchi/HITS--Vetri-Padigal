import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  Play,
  RotateCcw,
  Sliders,
  XCircle,
} from 'lucide-react';
import { getStepIndexForPercent, STREAM_PRESETS, VICTORY_STEPS } from '../data/streams';
import {
  EntryMode,
  PredictionReport,
  QuizQuestion,
  StreamId,
  SubjectMark,
} from '../types';
import { VictoryStaircaseSvg } from './VictoryStaircaseSvg';

interface VetriClimbLabProps {
  studentName?: string;
  stream: StreamId;
  entryMode: EntryMode;
  subjects: SubjectMark[];
  wholeObtained: number;
  wholeMax: number;
  prediction: PredictionReport | null;
  onAskBuddy: (question: string) => void;
}

export const VetriClimbLab: React.FC<VetriClimbLabProps> = ({
  studentName = 'Student',
  stream,
  entryMode,
  subjects,
  wholeObtained,
  wholeMax,
  prediction,
  onAskBuddy,
}) => {
  // Per-subject What-If extra mark boosts
  const [subjectBoosts, setSubjectBoosts] = useState<Record<string, number>>({});
  const [wholeBoost, setWholeBoost] = useState<number>(25);

  // Beat-Your-Prediction Micro-Challenge state
  const lowestSubject = useMemo(() => {
    if (entryMode === 'whole' || subjects.length === 0) return 'Mathematics';
    return [...subjects].sort((a, b) => a.obtained / a.max - b.obtained / b.max)[0].name;
  }, [entryMode, subjects]);

  const [quizSubject, setQuizSubject] = useState<string>(lowestSubject);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  const simulation = useMemo(() => {
    if (entryMode === 'subject') {
      const baseTotal = subjects.reduce((acc, s) => acc + s.obtained, 0);
      const maxTotal = subjects.reduce((acc, s) => acc + s.max, 0) || 100;
      const simulatedSubjects = subjects.map((s) => {
        const boost = subjectBoosts[s.id] ?? 6;
        const simMark = Math.min(s.max, s.obtained + boost);
        return {
          ...s,
          boost: simMark - s.obtained,
          simMark,
        };
      });
      const simTotal = simulatedSubjects.reduce((acc, s) => acc + s.simMark, 0);
      const basePct = (baseTotal / maxTotal) * 100;
      const simPct = (simTotal / maxTotal) * 100;
      return {
        baseTotal,
        maxTotal,
        basePct,
        simTotal,
        simPct,
        gain: simTotal - baseTotal,
        simulatedSubjects,
      };
    } else {
      const safeMax = Math.max(1, wholeMax);
      const baseTotal = Math.min(safeMax, Math.max(0, wholeObtained));
      const simTotal = Math.min(safeMax, baseTotal + wholeBoost);
      return {
        baseTotal,
        maxTotal: safeMax,
        basePct: (baseTotal / safeMax) * 100,
        simTotal,
        simPct: (simTotal / safeMax) * 100,
        gain: simTotal - baseTotal,
        simulatedSubjects: [],
      };
    }
  }, [entryMode, subjects, subjectBoosts, wholeObtained, wholeMax, wholeBoost]);

  const activeBaselinePct = prediction ? prediction.previousPercent : simulation.basePct;
  const activeStepIdx = getStepIndexForPercent(simulation.simPct);
  const baseStepIdx = getStepIndexForPercent(activeBaselinePct);

  const pathways = useMemo(() => {
    return STREAM_PRESETS[stream].pathways.map((p) => {
      const gap = p.cutoffPercent - simulation.simPct;
      const status =
        gap <= 0 ? 'Unlocked' : gap <= 6 ? 'Within Reach' : 'Stretch Goal';
      return {
        ...p,
        gap,
        status,
      };
    });
  }, [stream, simulation.simPct]);

  const handleStartQuiz = async () => {
    setQuizError(null);
    setQuizLoading(true);
    setAnswers({});
    try {
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: quizSubject,
          stream: STREAM_PRESETS[stream].label,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuizError(data.error || 'Could not load quiz questions.');
        return;
      }
      setQuestions(data.questions || []);
    } catch {
      setQuizError('Network error loading practice challenge.');
    } finally {
      setQuizLoading(false);
    }
  };

  const correctCount = questions.reduce((acc, q) => {
    return acc + (answers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs font-mono text-amber-700 font-medium">
            Interactive What-If Simulator &amp; Challenge Lab
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Simulate Mark Boosts &amp; Unlock College Pathways
          </h2>
        </div>
        <div className="text-xs font-mono text-slate-600 tabular-nums">
          Simulated Target: <strong className="text-blue-800">{simulation.simTotal}</strong> /{' '}
          {simulation.maxTotal} ({simulation.simPct.toFixed(1)}%) ·{' '}
          {VICTORY_STEPS[activeStepIdx].name}
        </div>
      </div>

      {/* Section 1: Live What-If Sandbox + Staircase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-blue-700" />
              <h3 className="text-base font-bold text-slate-900">
                What-If Improvement Dials
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubjectBoosts({});
                setWholeBoost(25);
              }}
              className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
          <p className="text-xs text-slate-600">
            Drag any subject boost slider to test how raising individual marks climbs your Vetri
            Step and unlocks new college cutoffs.
          </p>

          {entryMode === 'subject' ? (
            <div className="space-y-3.5">
              {simulation.simulatedSubjects.map((sub) => {
                const maxExtra = Math.max(0, sub.max - sub.obtained);
                const currentExtra = sub.boost;
                return (
                  <div
                    key={sub.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">{sub.name}</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        {sub.obtained} +{' '}
                        <strong className="text-emerald-700">{currentExtra}</strong> ={' '}
                        <strong className="text-blue-800">{sub.simMark}</strong>/{sub.max}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.min(25, maxExtra)}
                      value={currentExtra}
                      disabled={maxExtra === 0}
                      onChange={(e) =>
                        setSubjectBoosts((prev) => ({
                          ...prev,
                          [sub.id]: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">Target Score Gain</span>
                <span className="font-mono font-bold text-emerald-700 tabular-nums">
                  +{simulation.gain} marks
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0, simulation.maxTotal - simulation.baseTotal)}
                value={wholeBoost}
                onChange={(e) => setWholeBoost(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
              <div className="text-xs text-slate-600 tabular-nums">
                Simulated Whole Total: <strong>{simulation.simTotal}</strong> /{' '}
                {simulation.maxTotal} ({simulation.simPct.toFixed(1)}%)
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono text-blue-800">Simulated Gain</div>
              <div className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                +{simulation.gain} Marks → {simulation.simPct.toFixed(1)}%
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskBuddy(
                  `I want to increase my score by +${simulation.gain} marks to reach ${simulation.simPct.toFixed(
                    1
                  )}%. Give me a focused 2-week strategy!`
                )
              }
              className="px-3 py-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ask Vetri Buddy
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <VictoryStaircaseSvg
            currentPercent={activeBaselinePct}
            predictedPercent={simulation.simPct}
            currentStepIndex={baseStepIdx}
            predictedStepIndex={activeStepIdx}
            studentName={studentName}
          />

          {/* Unlocked College & Career Pathways */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-blue-700" />
                <h3 className="text-base font-bold text-slate-900">
                  College &amp; Career Pathways Unlocked at {simulation.simPct.toFixed(1)}%
                </h3>
              </div>
              <span className="text-xs text-slate-500 whitespace-nowrap">
                {STREAM_PRESETS[stream].shortLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {pathways.map((path) => {
                const isUnlocked = path.status === 'Unlocked';
                const isNear = path.status === 'Within Reach';
                return (
                  <div
                    key={path.title}
                    className={`p-4 rounded-xl border space-y-2 ${
                      isUnlocked
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : isNear
                        ? 'bg-amber-50/40 border-amber-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <span
                        className={`font-semibold ${
                          isUnlocked
                            ? 'text-emerald-700'
                            : isNear
                            ? 'text-amber-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {path.status}
                      </span>
                      <span className="text-slate-500 tabular-nums">
                        Cutoff: {path.cutoffPercent}%
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900">{path.title}</div>
                    <p className="text-xs text-slate-600">{path.description}</p>
                    <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isUnlocked
                            ? 'bg-emerald-600'
                            : isNear
                            ? 'bg-amber-500'
                            : 'bg-slate-400'
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((simulation.simPct / path.cutoffPercent) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Beat-Your-Prediction 3-Question Micro-Challenge */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-700 font-medium">
              <Award className="w-4 h-4" />
              <span>Beat-Your-Prediction Challenge</span>
            </div>
            <h3 className="text-xl font-bold text-slate-900">
              Quick 3-Question Score Booster Quiz
            </h3>
            <p className="text-sm text-slate-600">
              Sharpen your lowest-scoring subject right now with three rapid concept checks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {entryMode === 'subject' && subjects.length > 0 ? (
              <select
                value={quizSubject}
                onChange={(e) => setQuizSubject(e.target.value)}
                aria-label="Choose quiz subject"
                className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name} ({s.obtained}/{s.max})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={quizSubject}
                onChange={(e) => setQuizSubject(e.target.value)}
                placeholder="Subject (e.g. Mathematics)"
                className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            )}

            <button
              type="button"
              disabled={quizLoading}
              onClick={handleStartQuiz}
              className="px-4 py-2 rounded-lg bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              {quizLoading
                ? 'Generating Quiz...'
                : questions.length > 0
                ? 'New 3 Questions'
                : 'Start 3-Question Boost'}
            </button>
          </div>
        </div>

        {quizError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
          >
            {quizError}
          </div>
        )}

        {questions.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <div className="text-sm font-medium text-slate-800">
              Ready to challenge your {quizSubject} score?
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Click <strong>Start 3-Question Boost</strong> above to get three board-aligned
              questions with instant step-by-step explanations.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {questions.map((q, qIdx) => {
                const chosen = answers[q.id];
                const hasAnswered = chosen !== undefined;
                return (
                  <div
                    key={q.id}
                    className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="text-xs font-mono text-slate-500">
                        Question 0{qIdx + 1} · {q.subject}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 leading-snug">
                        {q.question}
                      </div>

                      <div className="space-y-2">
                        {q.options.map((opt, oIdx) => {
                          const isSelected = chosen === oIdx;
                          const isCorrect = oIdx === q.correctIndex;
                          let style =
                            'bg-white border-slate-200 text-slate-800 hover:border-blue-400';
                          if (hasAnswered) {
                            if (isCorrect) {
                              style = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
                            } else if (isSelected) {
                              style = 'bg-red-50 border-red-300 text-red-800';
                            } else {
                              style = 'bg-white border-slate-200 text-slate-400';
                            }
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={hasAnswered}
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                              }
                              className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${style}`}
                            >
                              <span>{opt}</span>
                              {hasAnswered && isCorrect && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              )}
                              {hasAnswered && isSelected && !isCorrect && (
                                <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {hasAnswered && (
                      <div className="pt-3 border-t border-slate-200 text-xs text-slate-700 leading-relaxed">
                        <strong className="text-slate-900">Concept Note:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {answeredCount === questions.length && (
              <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm">
                  Challenge Complete:{' '}
                  <strong className="text-amber-300 font-mono tabular-nums">
                    {correctCount} / {questions.length}
                  </strong>{' '}
                  correct in {quizSubject}!
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAskBuddy(
                      `I scored ${correctCount}/${questions.length} in the ${quizSubject} practice challenge. Give me one key trick to master ${quizSubject} for my final exam!`
                    )
                  }
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Review with Vetri Buddy
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

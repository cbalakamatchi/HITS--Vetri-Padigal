import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Link2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  BOARD_LABELS,
  CHAPTERS_BY_BOARD_SUBJECT,
  CORE_STUDY_PACKS,
  SYLLABUS_SUBJECTS,
} from '../data/syllabusDecks';
import { BoardType, StudyPack, SyllabusSubject } from '../types';
import {
  apiUrl,
  isStaticPagesWithoutBackend,
  LIVE_AI_APP_URL,
  readApiResponse,
} from '../utils/apiResponse';

interface SyllabusGameArenaProps {
  studentName?: string;
  onAskBuddy: (question: string) => void;
}

type GameMode = 'flashcards' | 'matching' | 'quiz';

export const SyllabusGameArena: React.FC<SyllabusGameArenaProps> = ({
  studentName = 'Student',
  onAskBuddy,
}) => {
  const [board, setBoard] = useState<BoardType>('cbse');
  const [subject, setSubject] = useState<SyllabusSubject>('Physics');
  const [chapter, setChapter] = useState<string>(CHAPTERS_BY_BOARD_SUBJECT.cbse.Physics[0]);
  const [gameMode, setGameMode] = useState<GameMode>('flashcards');

  const [aiPack, setAiPack] = useState<StudyPack | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Flashcards state
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>({});

  // Matching game state
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Record<string, boolean>>({});
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(null);
  const [matchAttempts, setMatchAttempts] = useState(0);
  const [matchSeconds, setMatchSeconds] = useState(0);
  const [matchStarted, setMatchStarted] = useState(false);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Session knowledge XP earned from real completions
  const [knowledgeXp, setKnowledgeXp] = useState(0);

  const availableChapters = CHAPTERS_BY_BOARD_SUBJECT[board][subject];

  const activePack: StudyPack = useMemo(() => {
    if (aiPack && aiPack.board === board && aiPack.subject === subject) {
      return aiPack;
    }
    const core = CORE_STUDY_PACKS[subject];
    return {
      board,
      ...core,
    };
  }, [aiPack, board, subject]);

  // Deterministic shuffled order for right-hand matching column
  const shuffledRightMatches = useMemo(() => {
    const list = [...activePack.matches];
    if (list.length >= 4) {
      return [list[2], list[0], list[3], list[1]];
    }
    return list.reverse();
  }, [activePack.matches]);

  // Matching timer
  const allMatched =
    activePack.matches.length > 0 &&
    activePack.matches.every((m) => matchedIds[m.id]);

  useEffect(() => {
    if (!matchStarted || allMatched || gameMode !== 'matching') return;
    const timer = setInterval(() => {
      setMatchSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [matchStarted, allMatched, gameMode]);

  const resetGameProgress = () => {
    setCardIndex(0);
    setFlipped(false);
    setMasteredIds({});
    setSelectedLeftId(null);
    setMatchedIds({});
    setWrongPair(null);
    setMatchAttempts(0);
    setMatchSeconds(0);
    setMatchStarted(false);
    setQuizAnswers({});
  };

  const handleBoardChange = (nextBoard: BoardType) => {
    setBoard(nextBoard);
    setChapter(CHAPTERS_BY_BOARD_SUBJECT[nextBoard][subject][0]);
    setAiPack(null);
    setAiError(null);
    resetGameProgress();
  };

  const handleSubjectChange = (nextSubject: SyllabusSubject) => {
    setSubject(nextSubject);
    setChapter(CHAPTERS_BY_BOARD_SUBJECT[board][nextSubject][0]);
    setAiPack(null);
    setAiError(null);
    resetGameProgress();
  };

  const handleGenerateAiDeck = async () => {
    setAiError(null);
    if (isStaticPagesWithoutBackend()) {
      setAiError(
        'Generating custom AI chapter sets requires the Node server on your AI Studio App URL. You can continue playing all built-in CBSE & State Board Class 12 Flashcards, Matching Sprints, and Quizzes below!'
      );
      return;
    }

    setLoadingAi(true);
    try {
      const res = await fetch(apiUrl('/api/study-pack'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ board, subject, chapter }),
      });
      const parsed = await readApiResponse<StudyPack>(res);
      if (!parsed.ok || !parsed.data) {
        setAiError(parsed.errorMessage || 'Could not generate AI syllabus set.');
        return;
      }
      setAiPack(parsed.data);
      resetGameProgress();
    } catch {
      setAiError('Network error generating fresh syllabus set.');
    } finally {
      setLoadingAi(false);
    }
  };

  // Flashcard handlers
  const currentCard = activePack.flashcards[cardIndex] || activePack.flashcards[0];
  const masteredCount = activePack.flashcards.filter((c) => masteredIds[c.id]).length;

  const handleMarkFlashcard = (isMastered: boolean) => {
    if (!currentCard) return;
    const wasMastered = Boolean(masteredIds[currentCard.id]);
    if (isMastered && !wasMastered) {
      setKnowledgeXp((xp) => xp + 10);
    }
    setMasteredIds((prev) => ({ ...prev, [currentCard.id]: isMastered }));
    setFlipped(false);
    setCardIndex((prev) => (prev + 1) % activePack.flashcards.length);
  };

  // Matching handlers
  const handleSelectLeft = (id: string) => {
    if (matchedIds[id]) return;
    if (!matchStarted) setMatchStarted(true);
    setWrongPair(null);
    setSelectedLeftId(id === selectedLeftId ? null : id);
  };

  const handleSelectRight = (rightItemId: string) => {
    if (matchedIds[rightItemId] || !selectedLeftId) return;
    if (!matchStarted) setMatchStarted(true);
    setMatchAttempts((a) => a + 1);

    if (selectedLeftId === rightItemId) {
      setMatchedIds((prev) => ({ ...prev, [rightItemId]: true }));
      setSelectedLeftId(null);
      setWrongPair(null);
      setKnowledgeXp((xp) => xp + 15);
    } else {
      setWrongPair({ left: selectedLeftId, right: rightItemId });
    }
  };

  // Quiz handlers
  const handleSelectQuizOption = (questionId: string, optionIdx: number, correctIdx: number) => {
    if (quizAnswers[questionId] !== undefined) return;
    setQuizAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
    if (optionIdx === correctIdx) {
      setKnowledgeXp((xp) => xp + 20);
    }
  };

  const quizCorrectCount = activePack.quiz.reduce(
    (acc, q) => acc + (quizAnswers[q.id] === q.correctIndex ? 1 : 0),
    0
  );
  const quizAnsweredCount = Object.keys(quizAnswers).length;

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
      {/* Arena Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="space-y-1">
          <div className="text-xs font-mono text-blue-700 font-medium">
            Class 12 Syllabus Gamification Arena · {BOARD_LABELS[board]}
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
            Master Physics, Chemistry, Maths, Biology &amp; CS
          </h3>
          <p className="text-sm text-slate-600">
            Switch between CBSE &amp; State Board chapters and practice with Flashcards, Matching
            Sprints, and Board Quizzes.
          </p>
        </div>

        {/* Live Session Knowledge Points */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-right">
            <div className="text-[11px] font-mono text-slate-500">Session Knowledge XP</div>
            <div className="text-xl font-bold font-mono text-amber-700 tabular-nums">
              {knowledgeXp} XP
            </div>
          </div>
        </div>
      </div>

      {/* Controls: Board + 5 Subjects + Chapter + Generate AI Set */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Board Toggle */}
          <div className="inline-flex p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => handleBoardChange('cbse')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                board === 'cbse'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              CBSE Class 12
            </button>
            <button
              type="button"
              onClick={() => handleBoardChange('stateboard')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                board === 'stateboard'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              State Board 12th
            </button>
          </div>

          {/* 5 Syllabus Subjects */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {SYLLABUS_SUBJECTS.map((sub) => {
              const active = subject === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => handleSubjectChange(sub)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-blue-800 text-white border-blue-800'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chapter Picker + AI Deck Generator */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2.5">
            <label
              htmlFor="arena-chapter"
              className="text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0"
            >
              Chapter Focus:
            </label>
            <select
              id="arena-chapter"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              className="flex-1 px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {availableChapters.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={loadingAi}
            onClick={handleGenerateAiDeck}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {loadingAi ? 'Building Chapter Set...' : 'Generate Chapter AI Set'}
          </button>
        </div>

        {aiError && (
          <div
            role="alert"
            className={`p-3 rounded-lg border text-xs space-y-1.5 ${
              isStaticPagesWithoutBackend()
                ? 'bg-amber-50 border-amber-200 text-slate-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <div>{aiError}</div>
            {isStaticPagesWithoutBackend() && (
              <a
                href={LIVE_AI_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block font-semibold text-blue-800 underline hover:text-blue-950"
              >
                Open Live AI Studio App &rarr;
              </a>
            )}
          </div>
        )}
      </div>

      {/* Game Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setGameMode('flashcards')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              gameMode === 'flashcards'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Flashcards
          </button>
          <button
            type="button"
            onClick={() => setGameMode('matching')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              gameMode === 'matching'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            Matching Sprint
          </button>
          <button
            type="button"
            onClick={() => setGameMode('quiz')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              gameMode === 'quiz'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Board Quiz
          </button>
        </div>

        <div className="text-xs font-mono text-slate-500">
          Active Deck: {activePack.source === 'ai' ? activePack.chapter : activePack.chapter}
        </div>
      </div>

      {/* GAME MODE 1: FLASHCARDS */}
      {gameMode === 'flashcards' && currentCard && (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
            <span>
              Card {cardIndex + 1} of {activePack.flashcards.length}
            </span>
            <span className="font-semibold text-emerald-700">
              {masteredCount} / {activePack.flashcards.length} Mastered
            </span>
          </div>

          {/* Interactive Flip Surface */}
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className={`w-full text-left rounded-2xl border p-6 sm:p-8 min-h-[220px] flex flex-col justify-between transition-colors cursor-pointer ${
              flipped
                ? 'bg-slate-900 text-white border-slate-800'
                : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-blue-400'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-mono">
              <span className={flipped ? 'text-amber-300' : 'text-blue-700'}>
                {flipped ? 'Board Explanation' : `${subject} · ${BOARD_LABELS[board]}`}
              </span>
              <span className={flipped ? 'text-slate-400' : 'text-slate-500'}>
                Click card to flip
              </span>
            </div>

            <div className="py-4">
              {!flipped ? (
                <h4 className="text-xl sm:text-2xl font-bold text-slate-900">
                  {currentCard.front}
                </h4>
              ) : (
                <div className="space-y-3">
                  <p className="text-base sm:text-lg leading-relaxed text-slate-100">
                    {currentCard.back}
                  </p>
                  <div className="text-xs font-mono text-amber-300">
                    Formula / Hook: {currentCard.hint}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className={flipped ? 'text-slate-400' : 'text-slate-500'}>
                {masteredIds[currentCard.id] ? 'Status: Mastered' : 'Status: Practicing'}
              </span>
              <span className={flipped ? 'text-amber-300' : 'text-blue-700 font-semibold'}>
                {flipped ? 'Tap to view term' : 'Tap to reveal answer'}
              </span>
            </div>
          </button>

          {/* Flashcard Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFlipped(false);
                  setCardIndex(
                    (prev) =>
                      (prev - 1 + activePack.flashcards.length) %
                      activePack.flashcards.length
                  );
                }}
                className="px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <button
                type="button"
                onClick={() => {
                  setFlipped(false);
                  setCardIndex((prev) => (prev + 1) % activePack.flashcards.length);
                }}
                className="px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleMarkFlashcard(false)}
                className="px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-300 hover:bg-amber-100 text-xs font-semibold text-amber-900 cursor-pointer whitespace-nowrap"
              >
                Review Again
              </button>
              <button
                type="button"
                onClick={() => handleMarkFlashcard(true)}
                className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Got It (+10 XP)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME MODE 2: MATCHING SPRINT */}
      {gameMode === 'matching' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-slate-600">
              Select a concept on the left, then tap its matching unit or definition on the right.
            </div>
            <div className="flex items-center gap-4 font-mono tabular-nums">
              <span className="text-slate-700">Time: {matchSeconds}s</span>
              <span className="text-slate-700">Attempts: {matchAttempts}</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedLeftId(null);
                  setMatchedIds({});
                  setWrongPair(null);
                  setMatchAttempts(0);
                  setMatchSeconds(0);
                  setMatchStarted(false);
                }}
                className="text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer font-sans font-semibold"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left Column */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-500">
                Concept / Formula / Term
              </div>
              {activePack.matches.map((item) => {
                const isMatched = Boolean(matchedIds[item.id]);
                const isSelected = selectedLeftId === item.id;
                const isWrong = wrongPair?.left === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleSelectLeft(item.id)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${
                      isMatched
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : isWrong
                        ? 'bg-red-50 border-red-300 text-red-800'
                        : isSelected
                        ? 'bg-blue-800 border-blue-800 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900 hover:border-blue-400'
                    }`}
                  >
                    <span>{item.left}</span>
                    {isMatched && (
                      <span className="text-xs font-mono text-emerald-700">Matched</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Right Column */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-500">
                Matching Unit / Definition / Output
              </div>
              {shuffledRightMatches.map((item) => {
                const isMatched = Boolean(matchedIds[item.id]);
                const isWrong = wrongPair?.right === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isMatched || !selectedLeftId}
                    onClick={() => handleSelectRight(item.id)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${
                      isMatched
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : isWrong
                        ? 'bg-red-50 border-red-300 text-red-800'
                        : selectedLeftId
                        ? 'bg-white border-slate-300 text-slate-900 hover:border-amber-500'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <span>{item.right}</span>
                    {isMatched && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {wrongPair && (
            <div className="text-xs text-red-700 font-medium">
              Not quite a match — pick a different pair!
            </div>
          )}

          {allMatched && (
            <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm">
                All 4 {subject} pairs matched in{' '}
                <strong className="text-amber-300 font-mono tabular-nums">
                  {matchSeconds}s
                </strong>{' '}
                ({matchAttempts} attempts)!
              </div>
              <button
                type="button"
                onClick={handleGenerateAiDeck}
                disabled={loadingAi}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Play Next AI Chapter Set
              </button>
            </div>
          )}
        </div>
      )}

      {/* GAME MODE 3: BOARD QUIZ */}
      {gameMode === 'quiz' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {activePack.quiz.map((q, qIdx) => {
              const chosen = quizAnswers[q.id];
              const hasAnswered = chosen !== undefined;
              return (
                <div
                  key={q.id}
                  className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="text-xs font-mono text-slate-500">
                      Q0{qIdx + 1} · {subject} ({board === 'cbse' ? 'CBSE' : 'State Board'})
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
                            style =
                              'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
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
                              handleSelectQuizOption(q.id, oIdx, q.correctIndex)
                            }
                            className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${style}`}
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
                    <div className="pt-3 border-t border-slate-200 space-y-2">
                      <p className="text-xs text-slate-700 leading-relaxed">
                        <strong className="text-slate-900">Solution:</strong> {q.explanation}
                      </p>
                      {chosen !== q.correctIndex && (
                        <button
                          type="button"
                          onClick={() =>
                            onAskBuddy(
                              `Explain this Class 12 ${subject} (${BOARD_LABELS[board]}) question simply: "${q.question}"`
                            )
                          }
                          className="text-xs font-semibold text-blue-800 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3" />
                          Ask Vetri Buddy to explain
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {quizAnsweredCount === activePack.quiz.length && (
            <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm">
                Great effort, {studentName.split(' ')[0]}! Score:{' '}
                <strong className="text-amber-300 font-mono tabular-nums">
                  {quizCorrectCount} / {activePack.quiz.length}
                </strong>{' '}
                in {subject} ({BOARD_LABELS[board]}).
              </div>
              <button
                type="button"
                onClick={handleGenerateAiDeck}
                disabled={loadingAi}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Try Fresh Chapter Questions
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

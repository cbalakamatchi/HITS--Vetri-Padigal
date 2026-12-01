import React, { useMemo, useState } from 'react';
import {
  RotateCcw,
  Sliders,
} from 'lucide-react';
import { getStepIndexForPercent, VICTORY_STEPS } from '../data/streams';
import { AvatarId, EntryMode, PredictionReport, StreamId, SubjectMark } from '../types';
import { HitsCourseRecommender } from './HitsCourseRecommender';
import { SyllabusGameArena } from './SyllabusGameArena';
import { VictoryStaircaseSvg } from './VictoryStaircaseSvg';

interface VetriClimbLabProps {
  studentName?: string;
  avatarId: AvatarId;
  stream: StreamId;
  entryMode: EntryMode;
  subjects: SubjectMark[];
  wholeObtained: number;
  wholeMax: number;
  prediction: PredictionReport | null;
  selectedCourseId?: string | null;
  onSelectCourse?: (courseId: string, courseTitle: string) => void;
  onAskBuddy: (question: string) => void;
}

export const VetriClimbLab: React.FC<VetriClimbLabProps> = ({
  studentName = 'Student',
  avatarId,
  stream,
  entryMode,
  subjects,
  wholeObtained,
  wholeMax,
  prediction,
  selectedCourseId,
  onSelectCourse,
  onAskBuddy,
}) => {
  // Per-subject What-If extra mark boosts
  const [subjectBoosts, setSubjectBoosts] = useState<Record<string, number>>({});
  const [wholeBoost, setWholeBoost] = useState<number>(25);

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
            avatarId={avatarId}
            totalMax={simulation.maxTotal}
          />

          {/* Eligible Hindustan Institute of Technology and Science (HITS) Courses */}
          <HitsCourseRecommender
            stream={stream}
            predictedPercent={simulation.simPct}
            subjects={subjects}
            selectedCourseId={selectedCourseId}
            onSelectCourse={onSelectCourse}
            onAskBuddy={onAskBuddy}
          />
        </div>
      </div>

      {/* Section 2: CBSE 12th & State Board 12th Gamification Arena */}
      <SyllabusGameArena studentName={studentName} onAskBuddy={onAskBuddy} />
    </div>
  );
};

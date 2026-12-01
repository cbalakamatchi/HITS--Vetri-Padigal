import React, { useState } from 'react';
import { VICTORY_STEPS } from '../data/streams';

interface VictoryStaircaseSvgProps {
  currentPercent: number;
  predictedPercent: number;
  currentStepIndex: number;
  predictedStepIndex: number;
  studentName?: string;
}

export const VictoryStaircaseSvg: React.FC<VictoryStaircaseSvgProps> = ({
  currentPercent,
  predictedPercent,
  currentStepIndex,
  predictedStepIndex,
  studentName = 'You',
}) => {
  const [selectedStep, setSelectedStep] = useState<number>(predictedStepIndex);

  const stepCoords = [
    { x: 32, y: 210, w: 108, h: 52 },
    { x: 146, y: 172, w: 108, h: 90 },
    { x: 260, y: 134, w: 108, h: 128 },
    { x: 374, y: 96, w: 108, h: 166 },
    { x: 488, y: 58, w: 108, h: 204 },
  ];

  const currPos = stepCoords[Math.min(4, Math.max(0, currentStepIndex))];
  const predPos = stepCoords[Math.min(4, Math.max(0, predictedStepIndex))];

  const currCenterX = currPos.x + currPos.w / 2;
  const currTopY = currPos.y - 18;
  const predCenterX = predPos.x + predPos.w / 2;
  const predTopY = predPos.y - 18;

  const arcMidX = (currCenterX + predCenterX) / 2;
  const arcMidY = Math.min(currTopY, predTopY) - 42;

  const activeInfo = VICTORY_STEPS[selectedStep] || VICTORY_STEPS[predictedStepIndex];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            Vetri Padigal Climb Visualizer
          </h3>
          <p className="text-sm text-slate-600">
            Click any step to inspect milestone cutoffs and college readiness rewards.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-700 inline-block" />
            Now: {currentPercent.toFixed(1)}%
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
            Predicted: {predictedPercent.toFixed(1)}%
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 628 292"
          className="w-full min-w-[520px] h-auto select-none"
          role="img"
          aria-label="Interactive 5-step ascending victory staircase showing current and predicted score steps"
        >
          {/* Subtle coordinate baseline */}
          <line x1="20" y1="264" x2="608" y2="264" stroke="#E2E8F0" strokeWidth="1.5" />

          {/* Steps */}
          {VICTORY_STEPS.map((step, idx) => {
            const box = stepCoords[idx];
            const isPredicted = idx === predictedStepIndex;
            const isCurrent = idx === currentStepIndex;
            const isSelected = idx === selectedStep;
            const isReached = idx <= predictedStepIndex;

            const fill = isPredicted
              ? '#DBEAFE'
              : isReached
              ? '#EFF6FF'
              : '#F8FAFC';
            const stroke = isSelected
              ? '#1E3A8A'
              : isPredicted
              ? '#2563EB'
              : '#CBD5E1';

            return (
              <g
                key={step.index}
                onClick={() => setSelectedStep(idx)}
                className="cursor-pointer"
              >
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={box.h}
                  rx="6"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2.2 : 1.2}
                />
                {/* Top highlight bar on predicted step */}
                {isPredicted && (
                  <rect
                    x={box.x + 1}
                    y={box.y + 1}
                    width={box.w - 2}
                    height="5"
                    rx="3"
                    fill="#D97706"
                  />
                )}
                <text
                  x={box.x + 10}
                  y={box.y + 22}
                  fill="#0F172A"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  STEP 0{idx + 1}
                </text>
                <text
                  x={box.x + 10}
                  y={box.y + 37}
                  fill="#1E293B"
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {step.name.split(' ')[0]}
                </text>
                <text
                  x={box.x + 10}
                  y={box.y + 50}
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {step.milestone}
                </text>

                {/* Status marker tag at bottom inside tall steps */}
                {(isCurrent || isPredicted) && (
                  <text
                    x={box.x + 10}
                    y={254}
                    fill={isPredicted ? '#1D4ED8' : '#334155'}
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {isCurrent && isPredicted
                      ? 'Current & Goal'
                      : isPredicted
                      ? 'Predicted Target'
                      : 'Starting Point'}
                  </text>
                )}
              </g>
            );
          })}

          {/* Trajectory Arc from Current Step to Predicted Step */}
          {currentStepIndex !== predictedStepIndex && (
            <path
              d={`M ${currCenterX} ${currTopY} Q ${arcMidX} ${arcMidY} ${predCenterX} ${predTopY}`}
              fill="none"
              stroke="#D97706"
              strokeWidth="2.5"
              strokeDasharray="5 4"
            />
          )}

          {/* Current Position Marker */}
          <g transform={`translate(${currCenterX}, ${currTopY})`}>
            <circle cx="0" cy="0" r="11" fill="#0F172A" />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {Math.round(currentPercent)}
            </text>
          </g>

          {/* Predicted Target Marker */}
          <g transform={`translate(${predCenterX}, ${predTopY})`}>
            <circle
              cx="0"
              cy="0"
              r="14"
              fill="#D97706"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {Math.round(predictedPercent)}
            </text>
            <text
              x="0"
              y="-20"
              textAnchor="middle"
              fill="#1E3A8A"
              fontSize="10.5"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {studentName.split(' ')[0]}’s Target
            </text>
          </g>
        </svg>
      </div>

      {/* Selected Step Detail Callout */}
      <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-slate-500">
            Step 0{activeInfo.index + 1} · {activeInfo.milestone}
          </div>
          <div className="text-base font-semibold text-slate-900">
            {activeInfo.name} — {activeInfo.reward}
          </div>
        </div>
        <div className="text-xs font-medium text-blue-700 whitespace-nowrap shrink-0 tabular-nums">
          {predictedPercent >= activeInfo.minPercent
            ? 'Milestone Reached'
            : `+${(activeInfo.minPercent - predictedPercent).toFixed(1)}% needed to unlock`}
        </div>
      </div>
    </div>
  );
};

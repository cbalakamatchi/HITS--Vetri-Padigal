import React, { useState } from 'react';
import { getAvatarById } from '../data/avatars';
import { VICTORY_STEPS } from '../data/streams';
import { AvatarId } from '../types';

interface VictoryStaircaseSvgProps {
  currentPercent: number;
  predictedPercent: number;
  currentStepIndex: number;
  predictedStepIndex: number;
  studentName?: string;
  avatarId?: AvatarId;
  totalMax?: number;
}

export const VictoryStaircaseSvg: React.FC<VictoryStaircaseSvgProps> = ({
  currentPercent,
  predictedPercent,
  currentStepIndex,
  predictedStepIndex,
  studentName = 'You',
  avatarId = 'captain_achiever',
  totalMax = 600,
}) => {
  const [selectedStep, setSelectedStep] = useState<number>(predictedStepIndex);
  const avatar = getAvatarById(avatarId);

  const stepCoords = [
    { x: 32, y: 224, w: 108, h: 52 },
    { x: 146, y: 186, w: 108, h: 90 },
    { x: 260, y: 148, w: 108, h: 128 },
    { x: 374, y: 110, w: 108, h: 166 },
    { x: 488, y: 72, w: 108, h: 204 },
  ];

  const currPos = stepCoords[Math.min(4, Math.max(0, currentStepIndex))];
  const predPos = stepCoords[Math.min(4, Math.max(0, predictedStepIndex))];

  const currCenterX = currPos.x + currPos.w / 2;
  const currTopY = currPos.y - 26;
  const predCenterX = predPos.x + predPos.w / 2;
  const predTopY = predPos.y - 28;

  const arcMidX = (currCenterX + predCenterX) / 2;
  const arcMidY = Math.min(currTopY, predTopY) - 44;

  const activeInfo = VICTORY_STEPS[selectedStep] || VICTORY_STEPS[predictedStepIndex];
  const percentGapToSelected = Math.max(0, activeInfo.minPercent - currentPercent);
  const marksNeededToSelected = Math.ceil((percentGapToSelected / 100) * totalMax);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <img
            src={avatar.imagePath}
            alt={avatar.role}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
          />
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              {studentName.split(' ')[0]}’s Interactive Vetri Climb
            </h3>
            <p className="text-xs text-slate-600">
              Click any step below to preview how many marks lift {avatar.name} to that level.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-800 inline-block" />
            Current: {currentPercent.toFixed(1)}%
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
            Predicted: {predictedPercent.toFixed(1)}%
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 628 310"
          className="w-full min-w-[520px] h-auto select-none"
          role="img"
          aria-label="Interactive 5-step ascending victory staircase with character climber"
        >
          <defs>
            <clipPath id="vp-avatar-curr-clip">
              <circle cx="0" cy="0" r="18" />
            </clipPath>
            <clipPath id="vp-avatar-pred-clip">
              <circle cx="0" cy="0" r="20" />
            </clipPath>
          </defs>

          {/* Baseline */}
          <line x1="20" y1="278" x2="608" y2="278" stroke="#E2E8F0" strokeWidth="1.5" />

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
                className="cursor-pointer transition-opacity hover:opacity-95"
              >
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={box.h}
                  rx="7"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2.4 : 1.2}
                />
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

                {(isCurrent || isPredicted) && (
                  <text
                    x={box.x + 10}
                    y={268}
                    fill={isPredicted ? '#1D4ED8' : '#334155'}
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {isCurrent && isPredicted
                      ? 'Current & Goal'
                      : isPredicted
                      ? 'Predicted Step'
                      : 'Start Step'}
                  </text>
                )}
              </g>
            );
          })}

          {/* Trajectory Arc */}
          {currentStepIndex !== predictedStepIndex && (
            <path
              d={`M ${currCenterX} ${currTopY} Q ${arcMidX} ${arcMidY} ${predCenterX} ${predTopY}`}
              fill="none"
              stroke="#D97706"
              strokeWidth="2.5"
              strokeDasharray="5 4"
            />
          )}

          {/* Current Position Marker (when different from Predicted) */}
          {currentStepIndex !== predictedStepIndex && (
            <g transform={`translate(${currCenterX}, ${currTopY})`}>
              <circle cx="0" cy="0" r="19" fill="#0F172A" opacity="0.25" />
              <image
                href={avatar.imagePath}
                x="-18"
                y="-18"
                width="36"
                height="36"
                clipPath="url(#vp-avatar-curr-clip)"
                preserveAspectRatio="xMidYMid slice"
                opacity="0.7"
              />
              <circle cx="0" cy="0" r="18" fill="none" stroke="#334155" strokeWidth="2" />
              <text
                x="0"
                y="31"
                textAnchor="middle"
                fill="#334155"
                fontSize="9.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {Math.round(currentPercent)}% Now
              </text>
            </g>
          )}

          {/* Predicted Target Character Climber */}
          <g
            transform={`translate(${predCenterX}, ${predTopY})`}
            style={{ transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            <circle cx="0" cy="0" r="23" fill="#D97706" />
            <image
              href={avatar.imagePath}
              x="-20"
              y="-20"
              width="40"
              height="40"
              clipPath="url(#vp-avatar-pred-clip)"
              preserveAspectRatio="xMidYMid slice"
            />
            <circle cx="0" cy="0" r="20" fill="none" stroke="#FFFFFF" strokeWidth="2" />
            <rect
              x="-28"
              y="-43"
              width="56"
              height="17"
              rx="4"
              fill="#1E3A8A"
            />
            <text
              x="0"
              y="-31.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {predictedPercent.toFixed(1)}%
            </text>
          </g>
        </svg>
      </div>

      {/* Interactive Step Detail Strip */}
      <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-slate-500">
            Inspecting Step 0{activeInfo.index + 1} · {activeInfo.milestone}
          </div>
          <div className="text-sm sm:text-base font-semibold text-slate-900">
            {activeInfo.name} — {activeInfo.reward}
          </div>
        </div>
        <div className="text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums">
          {predictedPercent >= activeInfo.minPercent ? (
            <span className="text-emerald-700">
              Unlocked in Predicted Trajectory
            </span>
          ) : (
            <span className="text-amber-700">
              +{marksNeededToSelected} marks (+{percentGapToSelected.toFixed(1)}%) from current
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

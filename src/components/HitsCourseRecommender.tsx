import React, { useMemo, useState } from 'react';
import { Bookmark, Check, GraduationCap, MessageSquare } from 'lucide-react';
import { evaluateHitsCourses, HitsDegreeGroup } from '../data/hitsCourses';
import { StreamId, SubjectMark } from '../types';

interface HitsCourseRecommenderProps {
  stream: StreamId;
  predictedPercent: number;
  subjects: SubjectMark[];
  selectedCourseId?: string | null;
  onSelectCourse?: (courseId: string, courseTitle: string) => void;
  onAskBuddy?: (question: string) => void;
}

const DEGREE_FILTERS: Array<'All' | HitsDegreeGroup> = [
  'All',
  'B.Tech',
  'B.Sc.',
  'BCA',
  'B.Com',
  'BBA',
  'B.Arch',
];

export const HitsCourseRecommender: React.FC<HitsCourseRecommenderProps> = ({
  stream,
  predictedPercent,
  subjects,
  selectedCourseId,
  onSelectCourse,
  onAskBuddy,
}) => {
  const [degreeFilter, setDegreeFilter] = useState<'All' | HitsDegreeGroup>('All');

  const evaluatedCourses = useMemo(
    () => evaluateHitsCourses(stream, predictedPercent, subjects),
    [stream, predictedPercent, subjects]
  );

  const filteredCourses = useMemo(() => {
    if (degreeFilter === 'All') return evaluatedCourses;
    return evaluatedCourses.filter((c) => c.degree === degreeFilter);
  }, [evaluatedCourses, degreeFilter]);

  const strongCount = evaluatedCourses.filter((c) => c.status === 'Strong Match').length;
  const eligibleCount = evaluatedCourses.filter((c) => c.status === 'Eligible').length;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-800 font-medium">
            <GraduationCap className="w-4 h-4" />
            <span>Hindustan Institute of Technology and Science (HITS) · Department of Computer Applications</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
            Eligible HITS Courses for Your {predictedPercent.toFixed(1)}% Prediction
          </h3>
          <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
            {strongCount} strong matches · {eligibleCount} eligible programmes (including BCA General, DBMS, Cyber Security, AI &amp; Data Engineering, AI with Cloud Services)
          </p>
        </div>
      </div>

      {/* Department of Computer Applications Showcase Banner */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 text-white space-y-2">
        <div className="text-xs font-mono text-amber-300 font-medium tracking-wide">
          DEPARTMENT OF COMPUTER APPLICATIONS (BCA SPECIALIZATIONS)
        </div>
        <div className="text-sm font-semibold text-slate-100">
          Explore Industry-Tailored BCA Tracks at HITS:
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            'BCA - General',
            'BCA - Database Management Systems',
            'BCA - Cyber Security',
            'BCA - Artificial Intelligence and Data Engineering',
            'BCA - Artificial Intelligence with Cloud Services',
          ].map((bcaTitle) => (
            <span
              key={bcaTitle}
              className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 text-[11px] font-medium text-slate-200"
            >
              {bcaTitle}
            </span>
          ))}
        </div>
      </div>

      {/* Degree Group Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {DEGREE_FILTERS.map((deg) => {
          const active = degreeFilter === deg;
          return (
            <button
              key={deg}
              type="button"
              onClick={() => setDegreeFilter(deg)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400'
              }`}
            >
              {deg}
            </button>
          );
        })}
      </div>

      {/* Course Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCourses.map((course) => {
          const isSelected = selectedCourseId === course.id;
          const isStrong = course.status === 'Strong Match';
          const isEligible = course.status === 'Eligible';

          const statusStyle = isStrong
            ? 'text-emerald-700'
            : isEligible
            ? 'text-blue-700'
            : 'text-amber-700';

          const cardBorder = isSelected
            ? 'border-blue-700 bg-blue-50/40'
            : isStrong
            ? 'border-emerald-200 bg-emerald-50/20'
            : 'border-slate-200 bg-slate-50/60';

          return (
            <div
              key={course.id}
              className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 transition-colors ${cardBorder}`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className={`font-semibold ${statusStyle}`}>{course.status}</span>
                  <span className="text-slate-500">
                    {course.duration} · {course.entranceExam}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-slate-900 leading-snug">
                  {course.title}
                </h4>
                <div className="text-xs text-slate-500">{course.department}</div>
                <p className="text-xs text-slate-600 leading-relaxed pt-1">
                  {course.highlights}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-600 truncate">
                  {course.eligibilityNote}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {onSelectCourse && (
                    <button
                      type="button"
                      onClick={() => onSelectCourse(course.id, course.title)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-blue-800 text-white'
                          : 'bg-white border border-slate-300 text-slate-800 hover:border-blue-500'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3 h-3" />
                          Selected
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3 h-3" />
                          Select
                        </>
                      )}
                    </button>
                  )}
                  {onAskBuddy && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskBuddy(
                          `Tell me about ${course.title} at Hindustan Institute of Technology and Science (HITS) and how my ${predictedPercent.toFixed(
                            1
                          )}% predicted score fits its admission & career scope.`
                        )
                      }
                      aria-label={`Ask Vetri Buddy about ${course.title}`}
                      className="p-1.5 rounded-lg bg-white border border-slate-300 hover:border-blue-500 text-slate-700 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

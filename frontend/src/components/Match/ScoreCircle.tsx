import React from 'react';

export interface ScoreCircleProps {
  score: number;
  size?: number;
  strokeWidth?: number;
}

export const ScoreCircle: React.FC<ScoreCircleProps> = ({
  score,
  size = 140,
  strokeWidth = 10,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (clampedScore / 100) * circumference;

  let colorClasses = {
    stroke: 'stroke-emerald-600',
    text: 'text-emerald-800',
    bg: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    label: 'High Match',
  };

  if (clampedScore < 50) {
    colorClasses = {
      stroke: 'stroke-rose-500',
      text: 'text-rose-600',
      bg: 'bg-rose-50 text-rose-700 border-rose-200/80',
      label: 'Low Match',
    };
  } else if (clampedScore < 75) {
    colorClasses = {
      stroke: 'stroke-amber-500',
      text: 'text-amber-600',
      bg: 'bg-amber-50 text-amber-700 border-amber-200/80',
      label: 'Moderate Match',
    };
  } else if (clampedScore < 85) {
    colorClasses = {
      stroke: 'stroke-teal-600',
      text: 'text-teal-700',
      bg: 'bg-teal-50 text-teal-800 border-teal-200/80',
      label: 'Good Match',
    };
  }

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100"
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className={`${colorClasses.stroke} transition-all duration-1000 ease-out`}
            fill="transparent"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`text-4xl font-extrabold tracking-tight ${colorClasses.text}`}>
            {clampedScore}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            / 100
          </span>
        </div>
      </div>

      <span className={`mt-3 px-3.5 py-1 rounded-2xl text-xs font-bold border shadow-2xs ${colorClasses.bg}`}>
        {colorClasses.label}
      </span>
    </div>
  );
};

export default ScoreCircle;

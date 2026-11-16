import React, { useState, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { ChevronRight, Sparkles, Layers } from 'lucide-react';
import type { ScreeningItemResponse } from '../../types';
import { useLanguageStore } from '../../store';

export interface ScreeningAnalyticsCardProps {
  items: ScreeningItemResponse[];
  scoreStats: { avg: number; max: number; min: number };
  shortlistedCount?: number;
  totalApplicants?: number;
  onViewMore?: () => void;
}

type TabType = 'distribution' | 'brackets' | 'skills' | 'timeline' | 'decisions';

interface ChartDataPoint {
  xLabel: string;
  value: number;
  fullLabel: string;
  metricName: string;
  unit?: string;
  badge?: string;
  subtext?: string;
}

export const ScreeningAnalyticsCard: React.FC<ScreeningAnalyticsCardProps> = ({
  items = [],
  scoreStats,
  onViewMore,
}) => {
  const { t } = useLanguageStore();
  const [activeTab, setActiveTab] = useState<TabType>('distribution');

  // Tab 1: Smooth Score Distribution Curve (0% - 100% across 10 buckets)
  const distributionData = useMemo<ChartDataPoint[]>(() => {
    const buckets = [
      { min: 0, max: 10, label: '0-10%', name: '0-10% Range' },
      { min: 10, max: 20, label: '10-20%', name: '10-20% Range' },
      { min: 20, max: 30, label: '20-30%', name: '20-30% Range' },
      { min: 30, max: 40, label: '30-40%', name: '30-40% Range' },
      { min: 40, max: 50, label: '40-50%', name: '40-50% Range' },
      { min: 50, max: 60, label: '50-60%', name: '50-60% Range' },
      { min: 60, max: 70, label: '60-70%', name: '60-70% Range' },
      { min: 70, max: 80, label: '70-80%', name: '70-80% Range' },
      { min: 80, max: 90, label: '80-90%', name: '80-90% Range' },
      { min: 90, max: 100, label: '90-100%', name: '90-100% Top Tier' },
    ];

    const counts = new Array(buckets.length).fill(0);

    items.forEach((item) => {
      if (item.score !== undefined && item.score !== null) {
        const s = item.score;
        const idx = Math.min(Math.floor(s / 10), 9);
        counts[idx]++;
      }
    });

    const total = items.length || 1;

    return buckets.map((b, i) => {
      const pct = Math.round((counts[i] / total) * 100);
      let badge = 'Low';
      if (i >= 9) badge = 'Top Tier';
      else if (i >= 8) badge = 'Very Good';
      else if (i >= 7) badge = 'Good Fit';
      else if (i >= 5) badge = 'Fair';

      return {
        xLabel: b.label,
        value: counts[i],
        fullLabel: b.name,
        metricName: 'Applicants',
        unit: 'candidates',
        badge,
        subtext: `${pct}% of total applicant pool`,
      };
    });
  }, [items]);

  // Tab 2: Calibrated Brackets (Low, Fair, Good, Very Good, Top Tier)
  const bracketsData = useMemo<ChartDataPoint[]>(() => {
    const buckets = [
      { range: 'Low (<50)', label: '<50%', count: 0, tier: 'Below Threshold' },
      { range: 'Fair (50-69)', label: '50-69%', count: 0, tier: 'Moderate Fit' },
      { range: 'Good (70-79)', label: '70-79%', count: 0, tier: 'Competitive' },
      { range: 'Very Good (80-89)', label: '80-89%', count: 0, tier: 'High Match' },
      { range: 'Top Tier (90+)', label: '90%+', count: 0, tier: 'Top 5% Elite' },
    ];

    items.forEach((item) => {
      if (item.score !== undefined && item.score !== null) {
        const s = item.score;
        if (s < 50) buckets[0].count++;
        else if (s < 70) buckets[1].count++;
        else if (s < 80) buckets[2].count++;
        else if (s < 90) buckets[3].count++;
        else buckets[4].count++;
      }
    });

    const total = items.length || 1;

    return buckets.map((b) => ({
      xLabel: b.label,
      value: b.count,
      fullLabel: b.range,
      metricName: 'Applicants',
      unit: 'candidates',
      badge: b.tier,
      subtext: `${Math.round((b.count / total) * 100)}% of candidates`,
    }));
  }, [items]);

  // Tab 3: Skill Component Breakdown (Average score across 4 pillars)
  const skillsData = useMemo<ChartDataPoint[]>(() => {
    const withBreakdown = items.filter((i) => i.breakdown?.scoreBreakdown);

    // Trung bình chỉ tính trên các CV có thành phần đó; null = "không áp dụng", không tính như 0 điểm
    const averageOf = (key: 'skill' | 'semantic' | 'experience' | 'education') => {
      const values = withBreakdown
        .map((i) => i.breakdown?.scoreBreakdown?.[key])
        .filter((v): v is number => v != null);
      return values.length ? values.reduce((acc, v) => acc + v, 0) / values.length : 0;
    };
    const avgSkill = averageOf('skill');
    const avgSemantic = averageOf('semantic');
    const avgExp = averageOf('experience');
    const avgEdu = averageOf('education');

    return [
      {
        xLabel: t.analytics.hardSkills,
        value: Math.round(avgSkill * 10) / 10,
        fullLabel: 'Technical Skills Alignment',
        metricName: 'Average Score',
        unit: '/ 100',
        badge: 'Weight: 45%',
        subtext: 'Core stack & required tech alignment',
      },
      {
        xLabel: t.analytics.domain,
        value: Math.round(avgSemantic * 10) / 10,
        fullLabel: 'Semantic Relevance',
        metricName: 'Average Score',
        unit: '/ 100',
        badge: 'Weight: 25%',
        subtext: 'Contextual similarity & domain depth',
      },
      {
        xLabel: t.analytics.experience,
        value: Math.round(avgExp * 10) / 10,
        fullLabel: 'Experience & History',
        metricName: 'Average Score',
        unit: '/ 100',
        badge: 'Weight: 20%',
        subtext: 'Seniority & past project experience',
      },
      {
        xLabel: t.analytics.softSkills,
        value: Math.round(avgEdu * 10) / 10,
        fullLabel: 'Education Level',
        metricName: 'Average Score',
        unit: '/ 100',
        badge: 'Weight: 10%',
        subtext: 'Degrees & academic background',
      },
    ];
  }, [items, t]);

  // Tab 4: Daily Submission Timeline Velocity
  const timelineData = useMemo<ChartDataPoint[]>(() => {
    const dateMap = new Map<string, { count: number; totalScore: number }>();

    items.forEach((item) => {
      const d = item.createdAt ? new Date(item.createdAt) : new Date();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${month}/${day}`;
      const entry = dateMap.get(key) || { count: 0, totalScore: 0 };
      entry.count++;
      entry.totalScore += item.score || 0;
      dateMap.set(key, entry);
    });

    if (dateMap.size === 0) {
      const today = new Date();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      dateMap.set(`${month}/${day}`, { count: items.length, totalScore: scoreStats.avg * items.length });
    }

    return Array.from(dateMap.entries()).map(([k, v]) => ({
      xLabel: k,
      value: v.count,
      fullLabel: `Date: ${k}`,
      metricName: 'Upload Volume',
      unit: 'resumes',
      badge: 'Batch Stream',
      subtext: `Avg Match: ${v.count > 0 ? Math.round(v.totalScore / v.count) : 0}%`,
    }));
  }, [items, scoreStats.avg]);

  // Tab 5: Decision Breakdown
  const decisionsData = useMemo<ChartDataPoint[]>(() => {
    const shortlisted = items.filter((i) => i.decision === 'SHORTLISTED').length;
    const rejected = items.filter((i) => i.decision === 'REJECTED').length;
    const pending = items.filter((i) => !i.decision || i.decision === 'PENDING').length;
    const total = items.length || 1;

    return [
      {
        xLabel: 'Shortlisted',
        value: shortlisted,
        fullLabel: 'Shortlisted Applicants',
        metricName: 'Count',
        unit: 'candidates',
        badge: `${Math.round((shortlisted / total) * 100)}% Pass`,
        subtext: 'Passed initial screening to interview',
      },
      {
        xLabel: 'Pending',
        value: pending,
        fullLabel: 'Pending Evaluation',
        metricName: 'Count',
        unit: 'candidates',
        badge: `${Math.round((pending / total) * 100)}% In Review`,
        subtext: 'Awaiting recruiter review or scoring',
      },
      {
        xLabel: 'Rejected',
        value: rejected,
        fullLabel: 'Rejected Applicants',
        metricName: 'Count',
        unit: 'candidates',
        badge: `${Math.round((rejected / total) * 100)}% Filtered`,
        subtext: 'Did not meet baseline qualifications',
      },
    ];
  }, [items]);

  // Determine current active data
  const currentChartData = useMemo(() => {
    switch (activeTab) {
      case 'brackets':
        return bracketsData;
      case 'skills':
        return skillsData;
      case 'timeline':
        return timelineData;
      case 'decisions':
        return decisionsData;
      case 'distribution':
      default:
        return distributionData;
    }
  }, [activeTab, distributionData, bracketsData, skillsData, timelineData, decisionsData]);

  // Custom Cursor matching the template image:
  // Red/green dashed vertical line + light vertical translucent highlight column band!
  const CustomCursor: React.FC<any> = (props) => {
    const { points, height, top = 10 } = props;
    if (!points || points.length === 0) return null;
    const { x } = points[0];
    const bandWidth = 48;

    return (
      <g>
        {/* Soft highlight vertical band behind active column */}
        <rect
          x={x - bandWidth / 2}
          y={top}
          width={bandWidth}
          height={height}
          fill="rgba(16, 185, 129, 0.10)"
          rx={6}
        />
        {/* Dashed vertical indicator line */}
        <line
          x1={x}
          y1={top}
          x2={x}
          y2={top + height}
          stroke="#16a34a"
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />
      </g>
    );
  };

  // Custom Tooltip matching the template image:
  // Floating white card with date / label at top, row with metric name & bold green value!
  const renderCustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;
    const data: ChartDataPoint = payload[0].payload;

    return (
      <div className="bg-white px-4 py-3 rounded-2xl border border-emerald-100/90 shadow-[0_10px_30px_rgba(20,60,35,0.12)] text-xs min-w-[170px] pointer-events-none transition-all animate-in fade-in zoom-in-95 duration-100">
        <div className="text-[11px] font-bold text-slate-800 pb-1.5 mb-2 border-b border-slate-100 flex items-center justify-between gap-2">
          <span className="truncate">{data.fullLabel || label}</span>
          {data.badge && (
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
              {data.badge}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="text-slate-500 font-medium flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a] shadow-2xs" />
            {data.metricName}
          </span>
          <span className="font-extrabold text-slate-900 text-sm">
            {data.value}
            {data.unit ? <span className="text-[11px] text-slate-500 font-normal ml-1">{data.unit}</span> : ''}
          </span>
        </div>

        {data.subtext && (
          <p className="text-[10px] text-slate-400 font-medium mt-1.5 pt-1 border-t border-slate-50">
            {data.subtext}
          </p>
        )}
      </div>
    );
  };

  const tabs = [
    { id: 'distribution' as TabType, label: t.analytics.scoreCurve },
    { id: 'brackets' as TabType, label: t.analytics.scoreBrackets },
    { id: 'skills' as TabType, label: t.analytics.skillBreakdown },
    { id: 'timeline' as TabType, label: t.analytics.timelineTrend },
    { id: 'decisions' as TabType, label: t.analytics.decisionRates },
  ];

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-5 md:p-6 shadow-2xs space-y-4">
      {/* Top Header Row with Tabs (matching image.png template) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
        {/* Navigation Tabs with Active Underline Indicator */}
        <div className="flex items-center gap-4 md:gap-6 overflow-x-auto text-xs font-semibold scrollbar-none">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative pb-2.5 transition-all cursor-pointer whitespace-nowrap text-xs ${
                  isActive
                    ? 'text-slate-900 font-bold'
                    : 'text-slate-400 hover:text-slate-700 font-medium'
                }`}
              >
                <span>{tab.label}</span>
                {/* Active Indicator Underline (in Screenly green as requested) */}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#16a34a] rounded-full shadow-[0_1px_4px_rgba(22,163,74,0.4)]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Right Action: Quick Metrics & View Details Link */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
              <Sparkles className="w-3.5 h-3.5 text-[#16a34a]" />
              {t.analytics.avg}: <strong className="text-slate-900">{scoreStats.avg}%</strong>
            </span>
            <span>•</span>
            <span className="font-semibold text-slate-700">
              {t.analytics.top}: <strong className="text-[#16a34a]">{scoreStats.max}%</strong>
            </span>
          </div>

          {onViewMore && (
            <button
              type="button"
              onClick={onViewMore}
              className="text-xs font-medium text-slate-400 hover:text-[#16a34a] flex items-center gap-0.5 transition-colors cursor-pointer"
            >
              <span>{t.analytics.viewDetails}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Chart Area */}
      {items.length === 0 ? (
        <div className="h-56 flex flex-col items-center justify-center text-xs text-slate-400 space-y-2">
          <Layers className="w-8 h-8 text-slate-300 stroke-[1.5]" />
          <p>{t.analytics.noData}</p>
        </div>
      ) : (
        <div className="h-60 sm:h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={currentChartData}
              margin={{ top: 15, right: 20, left: -20, bottom: 0 }}
            >
              <defs>
                {/* Screenly Emerald Green Gradient (matching "và màu xanh nhé") */}
                <linearGradient id="analyticsGreenGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22c55e" stopOpacity={0.45} />
                  <stop offset="50%" stopColor="#10b981" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              {/* Dotted horizontal grid lines matching image.png */}
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />

              <XAxis
                dataKey="xLabel"
                tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
                dy={8}
              />

              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
                dx={-4}
              />

              {/* Signature Interactive Tooltip with vertical dashed line and highlight column */}
              <Tooltip
                cursor={<CustomCursor />}
                content={renderCustomTooltip}
              />

              {/* Smooth Monotone Spline Curve in Vibrant Green */}
              <Area
                type="monotone"
                dataKey="value"
                stroke="#16a34a"
                strokeWidth={3}
                fill="url(#analyticsGreenGradient)"
                activeDot={{
                  r: 6,
                  fill: '#ffffff',
                  stroke: '#16a34a',
                  strokeWidth: 3.5,
                  filter: 'drop-shadow(0 2px 6px rgba(22, 163, 74, 0.45))',
                }}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default ScreeningAnalyticsCard;

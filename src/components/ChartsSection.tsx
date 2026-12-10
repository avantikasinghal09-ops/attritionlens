import { useState } from 'react';
import { AttritionAnalytics, FilterState } from '../types/hr';

interface ChartsSectionProps {
  analytics: AttritionAnalytics;
  filters: FilterState;
  onSelectDepartment: (dept: string) => void;
  onSelectLocation: (loc: string) => void;
  onSelectJobLevel: (lvl: string) => void;
}

const DONUT_COLORS = [
  '#1d4ed8', // deep blue
  '#dc2626', // crimson
  '#d97706', // amber
  '#0f766e', // teal
  '#475569', // slate
  '#6366f1', // indigo
  '#9333ea', // violet
];

export function ChartsSection({
  analytics,
  filters,
  onSelectDepartment,
  onSelectLocation,
  onSelectJobLevel,
}: ChartsSectionProps) {
  const [donutMode, setDonutMode] = useState<'reasons' | 'type'>('reasons');
  const [hoveredTenure, setHoveredTenure] = useState<string | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  const maxDeptRate = Math.max(
    40,
    ...analytics.byDepartment.map((d) => Math.ceil(d.attritionRate / 10) * 10)
  );

  const maxTenureRate = Math.max(
    40,
    ...analytics.byTenureBand.map((t) => Math.ceil(t.attritionRate / 10) * 10)
  );

  // Donut geometry
  const donutData = donutMode === 'reasons' ? analytics.byExitReason : analytics.byExitType;
  const donutTotal = donutData.reduce((sum, item) => sum + item.count, 0);
  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const donutSegments = donutData.map((item, idx) => {
    const fraction = donutTotal > 0 ? item.count / donutTotal : 0;
    const dashLength = fraction * circumference;
    const segment = {
      ...item,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
      dashArray: `${dashLength} ${circumference - dashLength}`,
      dashOffset: -cumulativeOffset,
    };
    cumulativeOffset += dashLength;
    return segment;
  });

  // Tenure SVG Chart geometry
  const chartW = 520;
  const chartH = 220;
  const padL = 38;
  const padR = 18;
  const padT = 22;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const bands = analytics.byTenureBand;
  const stepX = bands.length > 0 ? innerW / bands.length : innerW;
  const barW = Math.min(44, stepX * 0.52);

  const linePoints = bands
    .map((b, i) => {
      const cx = padL + stepX * i + stepX / 2;
      const cy = padT + innerH - (b.attritionRate / maxTenureRate) * innerH;
      return `${cx},${cy}`;
    })
    .join(' ');

  const hoveredBandObj = bands.find((b) => b.label === hoveredTenure) ?? null;

  return (
    <section aria-label="Core attrition charts" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Chart 1: Bar Chart of Attrition by Department */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Attrition Rate & Exit Volume by Department
              </h2>
              <span className="text-xs text-slate-500">Click any bar to filter department</span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Dashed line marks selection average ({analytics.attritionRate.toFixed(1)}%). Bars show exits out of department headcount.
            </p>
          </div>

          {analytics.byDepartment.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No department records in current selection.
            </div>
          ) : (
            <div className="mt-5 relative space-y-3">
              {/* Baseline marker */}
              <div className="hidden sm:block text-[11px] font-mono text-slate-500 text-right tabular-nums">
                Scale: 0% to {maxDeptRate}%
              </div>
              {analytics.byDepartment.map((dept) => {
                const widthPct = Math.min(100, (dept.attritionRate / maxDeptRate) * 100);
                const avgPosPct = Math.min(100, (analytics.attritionRate / maxDeptRate) * 100);
                const isActive = filters.department === dept.label;
                const isAboveAvg = dept.attritionRate > analytics.attritionRate + 2;

                return (
                  <button
                    key={dept.label}
                    type="button"
                    onClick={() =>
                      onSelectDepartment(isActive ? 'All' : dept.label)
                    }
                    className={`w-full text-left group rounded-lg p-2 -mx-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                      isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                      <span className="font-medium text-slate-900 truncate">
                        {dept.label}
                        {dept.headcount > 0 && dept.headcount < 30 && (
                          <span className="ml-1.5 font-normal text-slate-500">· small sample</span>
                        )}
                      </span>
                      <span className="font-mono tabular-nums text-slate-700 shrink-0">
                        <strong className={isAboveAvg ? 'text-red-700' : 'text-slate-900'}>
                          {dept.attritionRate.toFixed(1)}%
                        </strong>
                        <span className="text-slate-400 mx-1.5">/</span>
                        <span className="text-slate-500">
                          {dept.exits} of {dept.headcount}
                        </span>
                      </span>
                    </div>
                    <div className="relative h-3 w-full bg-slate-100 rounded-sm overflow-visible">
                      <div
                        className={`h-full rounded-sm transition-all duration-200 ${
                          isAboveAvg
                            ? 'bg-red-600 group-hover:bg-red-700'
                            : 'bg-blue-700 group-hover:bg-blue-800'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                      {analytics.headcount > 0 && (
                        <div
                          aria-hidden="true"
                          className="absolute -top-1 -bottom-1 w-px border-l border-dashed border-slate-700"
                          style={{ left: `${avgPosPct}%` }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Chart 3: Donut Chart of Exit Reasons / Exit Type */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                {donutMode === 'reasons' ? 'Exit Reasons Breakdown' : 'Exit Type Split'}
              </h2>
              <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setDonutMode('reasons')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    donutMode === 'reasons'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Reasons
                </button>
                <button
                  type="button"
                  onClick={() => setDonutMode('type')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    donutMode === 'type'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Exit Type
                </button>
              </div>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Distribution across all {analytics.exits.toLocaleString()} exits in the active selection.
            </p>
          </div>

          {donutTotal === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No exits in current selection to break down.
            </div>
          ) : (
            <div className="mt-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-6">
              <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
                <svg
                  viewBox="0 0 180 180"
                  className="w-44 h-44 -rotate-90"
                  role="img"
                  aria-label="Exit breakdown donut chart"
                >
                  <circle
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth={strokeWidth}
                  />
                  {donutSegments.map((seg) => {
                    const isHovered = hoveredSlice === seg.reason;
                    return (
                      <circle
                        key={seg.reason}
                        cx="90"
                        cy="90"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        className="transition-all duration-150 cursor-pointer"
                        opacity={hoveredSlice && !isHovered ? 0.45 : 1}
                        onMouseEnter={() => setHoveredSlice(seg.reason)}
                        onMouseLeave={() => setHoveredSlice(null)}
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
                  <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {hoveredSlice
                      ? donutSegments.find((s) => s.reason === hoveredSlice)?.count ?? donutTotal
                      : donutTotal}
                  </span>
                  <span className="text-[11px] text-slate-500 leading-tight max-w-[90px] truncate">
                    {hoveredSlice ? hoveredSlice : 'Total exits'}
                  </span>
                </div>
              </div>

              <div className="w-full space-y-2">
                {donutSegments.map((seg) => {
                  const isHovered = hoveredSlice === seg.reason;
                  return (
                    <div
                      key={seg.reason}
                      onMouseEnter={() => setHoveredSlice(seg.reason)}
                      onMouseLeave={() => setHoveredSlice(null)}
                      className={`flex items-center justify-between gap-2 text-xs py-1 px-1.5 rounded transition-colors ${
                        isHovered ? 'bg-slate-100' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: seg.color }}
                          aria-hidden="true"
                        />
                        <span className="text-slate-800 truncate">{seg.reason}</span>
                      </div>
                      <span className="font-mono tabular-nums text-slate-700 shrink-0">
                        {seg.count}{' '}
                        <span className="text-slate-400">({seg.shareOfExits.toFixed(1)}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Tenure Band Column + Line Chart AND Location/Level Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Chart 2: Tenure Band Column + Trend Line */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Attrition Rate Across Tenure Bands
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Tracks early-tenure risk alongside long-tenured exit rates across five tenure cohorts.
              </p>
            </div>
            {hoveredBandObj && (
              <div className="text-xs font-mono tabular-nums text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1">
                {hoveredBandObj.label}: {hoveredBandObj.attritionRate.toFixed(1)}% ({hoveredBandObj.exits}/{hoveredBandObj.headcount})
                {hoveredBandObj.headcount > 0 && hoveredBandObj.headcount < 30 && (
                  <span className="ml-1.5 font-sans text-slate-500">· small sample</span>
                )}
              </div>
            )}
          </div>

          <div className="mt-4 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full min-w-[380px] h-auto"
              role="img"
              aria-label="Attrition rate across tenure bands column and trend line chart"
            >
              {/* Horizontal gridlines */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + innerH - t * innerH;
                const val = Math.round(t * maxTenureRate);
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray={t === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 6}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {val}%
                    </text>
                  </g>
                );
              })}

              {/* Columns */}
              {bands.map((b, i) => {
                const cx = padL + stepX * i + stepX / 2;
                const barHeight = (b.attritionRate / maxTenureRate) * innerH;
                const y = padT + innerH - barHeight;
                const isPeak =
                  b.headcount > 0 &&
                  b.attritionRate === Math.max(...bands.map((x) => x.attritionRate));
                const isHovered = hoveredTenure === b.label;

                return (
                  <g
                    key={b.label}
                    onMouseEnter={() => setHoveredTenure(b.label)}
                    onMouseLeave={() => setHoveredTenure(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={cx - barW / 2}
                      y={y}
                      width={barW}
                      height={Math.max(barHeight, 0)}
                      rx={3}
                      fill={isPeak ? '#dc2626' : '#cbd5e1'}
                      opacity={isHovered ? 0.95 : 0.85}
                    />
                    <text
                      x={cx}
                      y={Math.max(12, y - 6)}
                      textAnchor="middle"
                      className={`text-[11px] font-mono font-semibold ${
                        isPeak ? 'fill-red-700' : 'fill-slate-800'
                      }`}
                    >
                      {b.headcount > 0 ? `${b.attritionRate.toFixed(1)}%` : '—'}
                    </text>
                    <text
                      x={cx}
                      y={chartH - 16}
                      textAnchor="middle"
                      className="fill-slate-700 text-[11px] font-medium"
                    >
                      {b.label}
                    </text>
                    <text
                      x={cx}
                      y={chartH - 3}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {b.exits}/{b.headcount}
                    </text>
                  </g>
                );
              })}

              {/* Trend Line overlay */}
              {bands.some((b) => b.headcount > 0) && (
                <>
                  <polyline
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth={2}
                    points={linePoints}
                  />
                  {bands.map((b, i) => {
                    const cx = padL + stepX * i + stepX / 2;
                    const cy = padT + innerH - (b.attritionRate / maxTenureRate) * innerH;
                    return (
                      <circle
                        key={`dot-${b.label}`}
                        cx={cx}
                        cy={cy}
                        r={3.5}
                        fill="#ffffff"
                        stroke="#0f172a"
                        strokeWidth={2}
                      />
                    );
                  })}
                </>
              )}
            </svg>
          </div>
          {bands.some((b) => b.headcount > 0 && b.headcount < 30) && (
            <div className="mt-2 text-[11px] text-slate-500">
              Small sample (&lt; 30 people) in:{' '}
              {bands
                .filter((b) => b.headcount > 0 && b.headcount < 30)
                .map((b) => `${b.label} (${b.headcount})`)
                .join(', ')}
            </div>
          )}
        </div>

        {/* Location & Job Level Geographic / Hierarchy Summary */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Where & Which Levels Are Leaving
              </h2>
              <span className="text-xs text-slate-500">Click row to filter</span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Attrition rates across locations and job levels in the active selection.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-2">By Location</h3>
              <div className="divide-y divide-slate-100">
                {analytics.byLocation.map((loc) => {
                  const active = filters.location === loc.label;
                  return (
                    <button
                      key={loc.label}
                      type="button"
                      onClick={() => onSelectLocation(active ? 'All' : loc.label)}
                      className={`w-full flex items-center justify-between py-2 px-2 -mx-2 rounded text-xs transition-colors ${
                        active ? 'bg-blue-50 text-blue-900 font-medium' : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <span>
                        {loc.label}
                        {loc.headcount > 0 && loc.headcount < 30 && (
                          <span className="ml-1.5 text-slate-500">· small sample</span>
                        )}
                      </span>
                      <span className="font-mono tabular-nums">
                        <span className={loc.attritionRate > analytics.attritionRate + 2 ? 'text-red-700 font-semibold' : ''}>
                          {loc.attritionRate.toFixed(1)}%
                        </span>
                        <span className="text-slate-400 ml-2">
                          ({loc.exits}/{loc.headcount})
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200">
              <h3 className="text-xs font-semibold text-slate-500 mb-2">By Job Level</h3>
              <div className="divide-y divide-slate-100">
                {analytics.byJobLevel.map((lvl) => {
                  const active = filters.jobLevel === lvl.label;
                  return (
                    <button
                      key={lvl.label}
                      type="button"
                      onClick={() => onSelectJobLevel(active ? 'All' : lvl.label)}
                      className={`w-full flex items-center justify-between py-2 px-2 -mx-2 rounded text-xs transition-colors ${
                        active ? 'bg-blue-50 text-blue-900 font-medium' : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <span>
                        {lvl.label}
                        {lvl.headcount > 0 && lvl.headcount < 30 && (
                          <span className="ml-1.5 text-slate-500">· small sample</span>
                        )}
                      </span>
                      <span className="font-mono tabular-nums">
                        <span className={lvl.attritionRate > analytics.attritionRate + 2 ? 'text-red-700 font-semibold' : ''}>
                          {lvl.attritionRate.toFixed(1)}%
                        </span>
                        <span className="text-slate-400 ml-2">
                          ({lvl.exits}/{lvl.headcount})
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

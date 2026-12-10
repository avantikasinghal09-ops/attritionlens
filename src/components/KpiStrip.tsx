import { AttritionAnalytics } from '../types/hr';

interface KpiStripProps {
  analytics: AttritionAnalytics;
  totalDatasetCount: number;
}

export function KpiStrip({ analytics, totalDatasetCount }: KpiStripProps) {
  const shareOfOrg =
    totalDatasetCount > 0 ? ((analytics.headcount / totalDatasetCount) * 100).toFixed(1) : '0.0';

  const delta = analytics.rateDeltaVsOrgPp;
  const isFiltered = analytics.headcount !== totalDatasetCount;

  let rateStatusLabel = 'Org baseline';
  let rateStatusColor = 'text-slate-700';
  if (analytics.headcount === 0) {
    rateStatusLabel = 'No records';
    rateStatusColor = 'text-slate-500';
  } else if (analytics.attritionRate >= analytics.orgBaselineRate + 3) {
    rateStatusLabel = 'Elevated vs org';
    rateStatusColor = 'text-red-700';
  } else if (analytics.attritionRate <= analytics.orgBaselineRate - 3) {
    rateStatusLabel = 'Below org baseline';
    rateStatusColor = 'text-emerald-700';
  } else if (isFiltered) {
    rateStatusLabel = 'Near org baseline';
    rateStatusColor = 'text-amber-700';
  }

  const avgTenureDisplay =
    analytics.avgTenureLeavers !== null ? `${analytics.avgTenureLeavers.toFixed(2)} yrs` : '—';
  const isSmallCount = (n: number) => n > 0 && n < 30;
  const stayerTenureNote =
    analytics.avgTenureStayers !== null
      ? `vs ${analytics.avgTenureStayers.toFixed(2)} yrs among stayers${isSmallCount(analytics.exits) || isSmallCount(analytics.stayers) ? ' · small sample' : ''}`
      : 'No stayers in selection';

  return (
    <section aria-label="Key attrition metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div className="text-xs font-medium text-slate-500">Headcount in selection</div>
        <div className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {analytics.headcount.toLocaleString()}
        </div>
        <div className="mt-2 text-xs text-slate-600 tabular-nums">
          {isFiltered
            ? `${shareOfOrg}% of ${totalDatasetCount.toLocaleString()} total employees`
            : `${analytics.stayers.toLocaleString()} active · ${analytics.exits.toLocaleString()} exited`}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div className="text-xs font-medium text-slate-500">Total exits</div>
        <div className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {analytics.exits.toLocaleString()}
        </div>
        <div className="mt-2 text-xs text-slate-600 tabular-nums">
          {analytics.exits > 0 ? (
            <>
              <span>{analytics.voluntaryExits} Voluntary</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-300">
                ·
              </span>
              <span>{analytics.involuntaryExits} Involuntary</span>
            </>
          ) : (
            '0 exits recorded in selection'
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">Attrition rate</span>
          <span className={`text-xs font-semibold ${rateStatusColor}`}>{rateStatusLabel}</span>
        </div>
        <div className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {analytics.attritionRate.toFixed(1)}%
        </div>
        <div className="mt-2 text-xs text-slate-600 tabular-nums">
          {isFiltered
            ? `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} pp vs ${analytics.orgBaselineRate.toFixed(1)}% org average${isSmallCount(analytics.headcount) ? ' · small sample' : ''}`
            : 'Exits ÷ total headcount × 100'}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div className="text-xs font-medium text-slate-500">Avg tenure of leavers</div>
        <div className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {avgTenureDisplay}
        </div>
        <div className="mt-2 text-xs text-slate-600 tabular-nums">
          {analytics.exits > 0 ? stayerTenureNote : 'No leaver tenure in selection'}
        </div>
      </div>
    </section>
  );
}

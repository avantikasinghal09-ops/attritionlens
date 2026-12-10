import { AttritionAnalytics } from '../types/hr';

interface DriversAnalysisProps {
  analytics: AttritionAnalytics;
}

export function DriversAnalysis({ analytics }: DriversAnalysisProps) {
  const ot = analytics.overtimeAssociation;
  const promo = analytics.promoGapAssociation;
  const hp = analytics.highPerformers;

  const otMax = Math.max(50, ot.groupA.rate, ot.groupB.rate);
  const satMax = Math.max(50, ...analytics.jobSatisfactionBands.map((b) => b.rate));
  const mgrMax = Math.max(50, ...analytics.managerRatingBands.map((b) => b.rate));
  const promoMax = Math.max(50, promo.groupA.rate, promo.groupB.rate);

  const isSmallCount = (n: number) => n > 0 && n < 30;
  const isSmallPair = (a: number, b: number) => isSmallCount(a) || isSmallCount(b);
  const hpStayers = hp.headcount - hp.exits;

  return (
    <section id="drivers" aria-label="Workforce factor associations and high-performer analysis" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Exit Drivers & Workforce Associations
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Observed associations across workload, satisfaction, manager ratings, pay, tenure, promotion lag, and high performers (ratings 4–5). Correlations reflect group patterns, not individual predictions.
          </p>
        </div>
      </div>

      {/* Row 1: Overtime, Job Satisfaction, Manager Rating */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Overtime */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">Overtime Association</h3>
              <span className="font-mono text-xs font-semibold text-red-700 tabular-nums">
                {ot.diffPp >= 0 ? '+' : ''}
                {ot.diffPp.toFixed(1)} pp gap
                {isSmallPair(ot.groupA.headcount, ot.groupB.headcount) && (
                  <span className="ml-1.5 font-sans font-normal text-slate-500">· small sample</span>
                )}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Attrition rate comparing employees working overtime vs non-overtime.
            </p>
          </div>
          <div className="mt-5 space-y-4">
            {[ot.groupA, ot.groupB].map((grp, idx) => (
              <div key={grp.name}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-800">
                    {grp.name}
                    {isSmallCount(grp.headcount) && (
                      <span className="ml-1.5 font-normal text-slate-500">· small sample</span>
                    )}
                  </span>
                  <span className="font-mono tabular-nums text-slate-700">
                    <strong>{grp.rate.toFixed(1)}%</strong> ({grp.exits}/{grp.headcount})
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className={`h-full rounded-sm ${idx === 0 ? 'bg-red-600' : 'bg-slate-500'}`}
                    style={{ width: `${Math.min(100, (grp.rate / otMax) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Job Satisfaction */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Job Satisfaction (1–5 Scale)</h3>
            <p className="mt-1 text-xs text-slate-600">
              Attrition rate across Low (1–2), Moderate (3), and High (4–5) satisfaction bands.
            </p>
          </div>
          <div className="mt-5 space-y-3.5">
            {analytics.jobSatisfactionBands.map((band, idx) => (
              <div key={band.band}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-800">
                    {band.band}
                    {isSmallCount(band.headcount) && (
                      <span className="ml-1.5 font-normal text-slate-500">· small sample</span>
                    )}
                  </span>
                  <span className="font-mono tabular-nums text-slate-700">
                    <strong>{band.headcount > 0 ? `${band.rate.toFixed(1)}%` : '—'}</strong>{' '}
                    <span className="text-slate-400">
                      ({band.exits}/{band.headcount})
                    </span>
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className={`h-full rounded-sm ${
                      idx === 0 ? 'bg-red-600' : idx === 1 ? 'bg-amber-600' : 'bg-emerald-600'
                    }`}
                    style={{ width: `${Math.min(100, (band.rate / satMax) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Manager Rating */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Manager Rating (1–5 Scale)</h3>
            <p className="mt-1 text-xs text-slate-600">
              Attrition rate grouped by direct manager effectiveness rating bands.
            </p>
          </div>
          <div className="mt-5 space-y-3.5">
            {analytics.managerRatingBands.map((band, idx) => (
              <div key={band.band}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-800">
                    {band.band}
                    {isSmallCount(band.headcount) && (
                      <span className="ml-1.5 font-normal text-slate-500">· small sample</span>
                    )}
                  </span>
                  <span className="font-mono tabular-nums text-slate-700">
                    <strong>{band.headcount > 0 ? `${band.rate.toFixed(1)}%` : '—'}</strong>{' '}
                    <span className="text-slate-400">
                      ({band.exits}/{band.headcount})
                    </span>
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className={`h-full rounded-sm ${
                      idx === 0 ? 'bg-red-600' : idx === 1 ? 'bg-amber-600' : 'bg-blue-700'
                    }`}
                    style={{ width: `${Math.min(100, (band.rate / mgrMax) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Pay (Annual_CTC_Lakh) by Level + Tenure & Years Since Promotion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Pay Comparison */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              Pay Comparison: Annual CTC (Lakh) by Job Level
            </h3>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Overall: Leavers{' '}
              {analytics.overallAvgCtcLeavers !== null
                ? `${analytics.overallAvgCtcLeavers.toFixed(2)} L`
                : '—'}{' '}
              vs Stayers{' '}
              {analytics.overallAvgCtcStayers !== null
                ? `${analytics.overallAvgCtcStayers.toFixed(2)} L`
                : '—'}
              {isSmallPair(analytics.exits, analytics.stayers) && (
                <span className="ml-1.5 font-sans text-slate-500">· small sample</span>
              )}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Comparing average Annual_CTC_Lakh within each job level prevents seniority mix from masking pay gaps.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3 font-medium">Job Level</th>
                  <th className="py-2.5 px-3 font-medium text-right">Leavers Avg CTC</th>
                  <th className="py-2.5 px-3 font-medium text-right">Stayers Avg CTC</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Gap (Stayer − Leaver)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {analytics.payByLevel.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center font-sans text-slate-500">
                      No pay records in current selection.
                    </td>
                  </tr>
                ) : (
                  analytics.payByLevel.map((row) => {
                    const rowSmallSample = isSmallPair(row.leaverCount, row.stayerCount);
                    return (
                      <tr key={row.jobLevel} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3 font-sans font-medium text-slate-900">
                          <span>{row.jobLevel}</span>
                          <span className="ml-2 text-[11px] font-mono text-slate-400">
                            ({row.leaverCount}L / {row.stayerCount}S)
                          </span>
                          {rowSmallSample && (
                            <span className="ml-2 text-[11px] font-sans font-normal text-slate-500">
                              · small sample
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-800">
                          {row.avgLeaverCtc !== null ? `${row.avgLeaverCtc.toFixed(2)} L` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-800">
                          {row.avgStayerCtc !== null ? `${row.avgStayerCtc.toFixed(2)} L` : '—'}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-semibold">
                          {row.gapLakh !== null ? (
                            <span className={row.gapLakh > 0.2 ? 'text-red-700' : 'text-slate-700'}>
                              {row.gapLakh >= 0 ? '+' : ''}
                              {row.gapLakh.toFixed(2)} L
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tenure & Years Since Promotion */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Tenure & Years Since Promotion
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Comparing time in company and promotion lag between exited and retained employees.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <div>
              <div className="text-[11px] text-slate-500">
                Avg Tenure (Leavers)
                {isSmallPair(analytics.exits, analytics.stayers) && (
                  <span className="ml-1 text-slate-500">· small sample</span>
                )}
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {analytics.avgTenureLeavers !== null
                  ? `${analytics.avgTenureLeavers.toFixed(2)} yrs`
                  : '—'}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                Stayers:{' '}
                {analytics.avgTenureStayers !== null
                  ? `${analytics.avgTenureStayers.toFixed(2)} yrs`
                  : '—'}
              </div>
            </div>

            <div className="border-l border-slate-100 pl-4">
              <div className="text-[11px] text-slate-500">
                Avg Yrs Since Promo
                {isSmallPair(analytics.exits, analytics.stayers) && (
                  <span className="ml-1 text-slate-500">· small sample</span>
                )}
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {analytics.avgYearsSincePromoLeavers !== null
                  ? `${analytics.avgYearsSincePromoLeavers.toFixed(2)} yrs`
                  : '—'}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                Stayers:{' '}
                {analytics.avgYearsSincePromoStayers !== null
                  ? `${analytics.avgYearsSincePromoStayers.toFixed(2)} yrs`
                  : '—'}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-3">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-medium text-slate-800">Promotion Lag Cohort Rate</span>
              <span className="font-mono text-slate-600 tabular-nums">
                {promo.diffPp >= 0 ? '+' : ''}
                {promo.diffPp.toFixed(1)} pp diff
                {isSmallPair(promo.groupA.headcount, promo.groupB.headcount) && (
                  <span className="ml-1.5 font-sans text-slate-500">· small sample</span>
                )}
              </span>
            </div>
            {[promo.groupA, promo.groupB].map((grp, idx) => (
              <div key={grp.name}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-700">
                    {grp.name}
                    {isSmallCount(grp.headcount) && (
                      <span className="ml-1.5 text-slate-500">· small sample</span>
                    )}
                  </span>
                  <span className="font-mono tabular-nums text-slate-800">
                    <strong>{grp.headcount > 0 ? `${grp.rate.toFixed(1)}%` : '—'}</strong> ({grp.exits}/{grp.headcount})
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className={`h-full rounded-sm ${idx === 0 ? 'bg-amber-600' : 'bg-blue-700'}`}
                    style={{ width: `${Math.min(100, (grp.rate / promoMax) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: High Performers (Performance Rating 4-5) Spotlight */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="text-xs font-semibold text-blue-700">
              High Performers Spotlight · Performance Rating 4–5
            </div>
            <h3 className="text-lg font-semibold text-slate-900">
              {hp.exits.toLocaleString()} High Performers Exited ({hp.attritionRate.toFixed(1)}% Attrition)
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              High performers (ratings 4–5) total{' '}
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {hp.headcount.toLocaleString()}
              </span>{' '}
              employees in this selection and account for{' '}
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {hp.shareOfAllExits.toFixed(1)}%
              </span>{' '}
              of all exits, compared with{' '}
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {hp.otherAttritionRate.toFixed(1)}%
              </span>{' '}
              attrition among ratings 1–3 ({hp.otherExits}/{hp.otherHeadcount})
              {isSmallPair(hp.headcount, hp.otherHeadcount) && (
                <span className="text-slate-500"> · small sample</span>
              )}
              .
            </p>
            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-slate-500">
                  High-Perf Overtime Exit Rate
                  {isSmallPair(hp.overtimeCount, hp.nonOvertimeCount) && (
                    <span className="ml-1 text-slate-500">· small sample</span>
                  )}
                </div>
                <div className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
                  {hp.overtimeExitRate !== null ? `${hp.overtimeExitRate.toFixed(1)}%` : '—'}
                  <span className="text-slate-500 font-normal ml-1.5">
                    vs {hp.nonOvertimeExitRate !== null ? `${hp.nonOvertimeExitRate.toFixed(1)}%` : '—'} no OT
                  </span>
                </div>
              </div>
              <div className="border-l border-slate-100 pl-4">
                <div className="text-slate-500">
                  High-Perf Yrs Since Promo
                  {isSmallPair(hp.exits, hpStayers) && (
                    <span className="ml-1 text-slate-500">· small sample</span>
                  )}
                </div>
                <div className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
                  {hp.avgYearsSincePromotionLeavers !== null
                    ? `${hp.avgYearsSincePromotionLeavers.toFixed(2)} yrs`
                    : '—'}
                  <span className="text-slate-500 font-normal ml-1.5">
                    vs{' '}
                    {hp.avgYearsSincePromotionStayers !== null
                      ? `${hp.avgYearsSincePromotionStayers.toFixed(2)}`
                      : '—'}{' '}
                    stayers
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 lg:border-l lg:border-slate-200 lg:pl-6">
            <h4 className="text-sm font-semibold text-slate-900">
              Why High Performers (Rating 4–5) Are Leaving
            </h4>
            <p className="mt-1 text-xs text-slate-600">
              Recorded exit reasons across the {hp.exits} exited high performers in this selection.
            </p>
            {hp.topReasons.length === 0 ? (
              <div className="py-8 text-sm text-slate-500">
                No high-performer exits recorded in the current selection.
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {hp.topReasons.map((item) => {
                  const maxReasonShare = Math.max(40, ...hp.topReasons.map((r) => r.shareOfExits));
                  return (
                    <div key={item.reason}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-slate-800">{item.reason}</span>
                        <span className="font-mono tabular-nums text-slate-700">
                          {item.count} exits ({item.shareOfExits.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-blue-700 rounded-sm"
                          style={{ width: `${Math.min(100, (item.shareOfExits / maxReasonShare) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

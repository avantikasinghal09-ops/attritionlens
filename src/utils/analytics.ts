import {
  AttritionAnalytics,
  BinaryAssociationStat,
  EmployeeRecord,
  FilterState,
  GroupAttritionStat,
  HighPerformerAnalysis,
  HrActionItem,
  PayComparisonByLevel,
  RatingBandStat,
  ReasonStat,
  StoryContent,
} from '../types/hr';

function mean(nums: number[]): number | null {
  if (!nums.length) return null;
  return nums.reduce((acc, v) => acc + v, 0) / nums.length;
}

function isSmallPair(a: number, b: number): boolean {
  return (a > 0 && a < 30) || (b > 0 && b < 30);
}

function calcRate(exits: number, total: number): number {
  if (total === 0) return 0;
  return (exits / total) * 100;
}

function formatPct(val: number): string {
  return `${val.toFixed(1)}%`;
}

function summarizeGroups(
  records: EmployeeRecord[],
  keyFn: (r: EmployeeRecord) => string,
  sortMode: 'rateDesc' | 'labelAsc' | 'fixedOrder',
  fixedOrder?: string[]
): GroupAttritionStat[] {
  const map = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const key = keyFn(r) || 'Unspecified';
    const list = map.get(key);
    if (list) list.push(r);
    else map.set(key, [r]);
  }

  if (fixedOrder) {
    for (const label of fixedOrder) {
      if (!map.has(label)) map.set(label, []);
    }
  }

  const stats: GroupAttritionStat[] = Array.from(map.entries()).map(([label, rows]) => {
    const leavers = rows.filter((r) => r.Attrition === 'Yes');
    const voluntaryExits = leavers.filter((r) => r.Exit_Type.toLowerCase() === 'voluntary').length;
    const involuntaryExits = leavers.filter((r) => r.Exit_Type.toLowerCase() === 'involuntary').length;
    return {
      label,
      headcount: rows.length,
      exits: leavers.length,
      voluntaryExits,
      involuntaryExits,
      attritionRate: calcRate(leavers.length, rows.length),
      avgTenureLeavers: mean(leavers.map((r) => r.Tenure_Years)),
    };
  });

  if (sortMode === 'rateDesc') {
    stats.sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);
  } else if (sortMode === 'labelAsc') {
    stats.sort((a, b) => a.label.localeCompare(b.label));
  } else if (sortMode === 'fixedOrder' && fixedOrder) {
    stats.sort((a, b) => fixedOrder.indexOf(a.label) - fixedOrder.indexOf(b.label));
  }

  return stats;
}

const TENURE_BANDS = ['< 1 yr', '1–2 yrs', '2–3 yrs', '3–5 yrs', '5+ yrs'];

function getTenureBand(years: number): string {
  if (years < 1) return '< 1 yr';
  if (years < 2) return '1–2 yrs';
  if (years < 3) return '2–3 yrs';
  if (years < 5) return '3–5 yrs';
  return '5+ yrs';
}

function summarizeReasons(
  exits: EmployeeRecord[],
  fieldFn: (r: EmployeeRecord) => string
): ReasonStat[] {
  if (!exits.length) return [];
  const counts = new Map<string, number>();
  for (const r of exits) {
    const val = fieldFn(r).trim() || 'Unspecified';
    counts.set(val, (counts.get(val) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      shareOfExits: (count / exits.length) * 100,
    }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));
}

function summarizeRatingBands(
  records: EmployeeRecord[],
  valFn: (r: EmployeeRecord) => number
): RatingBandStat[] {
  const bands: { label: string; pred: (v: number) => boolean }[] = [
    { label: 'Low (1–2)', pred: (v) => v <= 2 },
    { label: 'Moderate (3)', pred: (v) => v === 3 },
    { label: 'High (4–5)', pred: (v) => v >= 4 },
  ];
  return bands.map((b) => {
    const sub = records.filter((r) => b.pred(valFn(r)));
    const exits = sub.filter((r) => r.Attrition === 'Yes').length;
    return {
      band: b.label,
      headcount: sub.length,
      exits,
      rate: calcRate(exits, sub.length),
    };
  });
}

function summarizePayByLevel(records: EmployeeRecord[]): PayComparisonByLevel[] {
  const levels = Array.from(new Set(records.map((r) => r.Job_Level))).sort((a, b) =>
    a.localeCompare(b)
  );
  return levels.map((jobLevel) => {
    const sub = records.filter((r) => r.Job_Level === jobLevel);
    const leavers = sub.filter((r) => r.Attrition === 'Yes');
    const stayers = sub.filter((r) => r.Attrition === 'No');
    const avgLeaverCtc = mean(leavers.map((r) => r.Annual_CTC_Lakh));
    const avgStayerCtc = mean(stayers.map((r) => r.Annual_CTC_Lakh));
    const gapLakh =
      avgLeaverCtc !== null && avgStayerCtc !== null ? avgStayerCtc - avgLeaverCtc : null;
    return {
      jobLevel,
      leaverCount: leavers.length,
      stayerCount: stayers.length,
      avgLeaverCtc,
      avgStayerCtc,
      gapLakh,
    };
  });
}

function describeSelection(filters: FilterState): string {
  const active: string[] = [];
  if (filters.department !== 'All') active.push(filters.department);
  if (filters.jobLevel !== 'All') active.push(filters.jobLevel);
  if (filters.location !== 'All') active.push(filters.location);
  return active.length ? active.join(' · ') : 'All Departments, Job Levels & Locations';
}

function buildStory(
  filters: FilterState,
  analytics: Omit<AttritionAnalytics, 'story' | 'actions'>
): StoryContent {
  const scopeLabel = describeSelection(filters);
  const isFiltered =
    filters.department !== 'All' || filters.jobLevel !== 'All' || filters.location !== 'All';

  if (analytics.headcount === 0) {
    return {
      headline: `No employee records match the current filter (${scopeLabel}).`,
      context:
        'The selected combination of Department, Job Level, and Location contains 0 employees in the active dataset.',
      insight:
        'No attrition patterns or associations can be calculated on an empty slice.',
      recommendedAction:
        'Reset one or more filters to inspect a populated workforce segment.',
    };
  }

  if (analytics.exits === 0) {
    return {
      headline: `Zero exits recorded in ${scopeLabel} across ${analytics.headcount} employees (0.0% attrition).`,
      context: `Within ${scopeLabel}, all ${analytics.headcount} employees are currently retained compared with the ${formatPct(analytics.orgBaselineRate)} overall organization baseline.`,
      insight:
        'No exit events occurred in this selection, so exit-reason and leaver-tenure comparisons are not applicable here.',
      recommendedAction:
        'Use this segment as an internal retention reference and check adjacent teams or levels with higher exit volume.',
    };
  }

  // Determine strongest headline points strictly from filtered data
  const topDept = analytics.byDepartment.find((d) => d.headcount > 0);
  const highestVolDept = [...analytics.byDepartment].sort((a, b) => b.exits - a.exits)[0];
  const topTenureBand = [...analytics.byTenureBand]
    .filter((t) => t.headcount > 0)
    .sort((a, b) => b.attritionRate - a.attritionRate)[0];
  const topReason = analytics.byExitReason[0];
  const secondReason = analytics.byExitReason[1];

  const otGap = analytics.overtimeAssociation.diffPp;
  const otYes = analytics.overtimeAssociation.groupA;
  const otNo = analytics.overtimeAssociation.groupB;

  const satLow = analytics.jobSatisfactionBands[0];
  const satHigh = analytics.jobSatisfactionBands[2];
  const mgrLow = analytics.managerRatingBands[0];
  const mgrHigh = analytics.managerRatingBands[2];

  const hp = analytics.highPerformers;

  let headline = '';
  if (filters.department === 'All' && topDept && highestVolDept && topDept.label !== highestVolDept.label) {
    headline = `${topDept.label} leads in attrition rate (${formatPct(topDept.attritionRate)}) and ${highestVolDept.label} leads in exit volume (${highestVolDept.exits} exits), with ${topReason ? `${topReason.reason} (${topReason.count} exits)` : 'voluntary exits'} and overtime (${formatPct(otYes.rate)} vs ${formatPct(otNo.rate)}) emerging as the sharpest signals.`;
  } else if (topReason && otGap >= 5 && otYes.headcount > 0 && otNo.headcount > 0) {
    headline = `${scopeLabel} records ${formatPct(analytics.attritionRate)} attrition (${analytics.exits} exits), led by ${topReason.reason} (${formatPct(topReason.shareOfExits)} of exits) and an overtime gap of ${otGap.toFixed(1)} pp (${formatPct(otYes.rate)} vs ${formatPct(otNo.rate)}).`;
  } else if (topReason) {
    headline = `${scopeLabel} shows ${formatPct(analytics.attritionRate)} attrition (${analytics.exits} of ${analytics.headcount} employees), with ${topReason.reason} accounting for ${topReason.count} exits (${formatPct(topReason.shareOfExits)}).`;
  } else {
    headline = `${scopeLabel} shows ${formatPct(analytics.attritionRate)} attrition (${analytics.exits} of ${analytics.headcount} employees).`;
  }

  const deltaText = isFiltered
    ? ` (${analytics.rateDeltaVsOrgPp >= 0 ? '+' : ''}${analytics.rateDeltaVsOrgPp.toFixed(1)} pp vs the ${formatPct(analytics.orgBaselineRate)} overall dataset baseline${analytics.headcount < 30 ? ', small sample' : ''})`
    : '';
  const tenureSmallNote = isSmallPair(analytics.exits, analytics.stayers) ? ' (small sample)' : '';
  const tenureText =
    analytics.avgTenureLeavers !== null
      ? `Leavers averaged ${analytics.avgTenureLeavers.toFixed(2)} years of tenure${analytics.avgTenureStayers !== null ? ` versus ${analytics.avgTenureStayers.toFixed(2)} years among stayers${tenureSmallNote}` : ''}.`
      : '';
  const topTenureSmallNote =
    topTenureBand && topTenureBand.headcount < 30 ? ', small sample' : '';

  const context = `In ${scopeLabel}, ${analytics.exits} of ${analytics.headcount} employees exited — a ${formatPct(analytics.attritionRate)} attrition rate${deltaText}. Voluntary exits make up ${formatPct(analytics.voluntaryShareOfExits)} (${analytics.voluntaryExits} voluntary vs ${analytics.involuntaryExits} involuntary). ${tenureText}${topTenureBand ? ` Across tenure bands, ${topTenureBand.label} records the highest exit rate at ${formatPct(topTenureBand.attritionRate)} (${topTenureBand.exits}/${topTenureBand.headcount}${topTenureSmallNote}).` : ''}`;

  const insightParts: string[] = [];
  if (topReason) {
    const secondTxt = secondReason
      ? ` and ${secondReason.reason} (${secondReason.count} exits, ${formatPct(secondReason.shareOfExits)})`
      : '';
    insightParts.push(
      `Exit records are led by ${topReason.reason} (${topReason.count} exits, ${formatPct(topReason.shareOfExits)})${secondTxt}.`
    );
  }
  if (otYes.headcount > 0 && otNo.headcount > 0) {
    const otSmall = isSmallPair(otYes.headcount, otNo.headcount) ? '; small sample' : '';
    insightParts.push(
      `Overtime is associated with attrition (${formatPct(otYes.rate)} among overtime staff vs ${formatPct(otNo.rate)} without overtime${otSmall}).`
    );
  }
  if (satLow.headcount > 0 && satHigh.headcount > 0) {
    const satSmall = isSmallPair(satLow.headcount, satHigh.headcount) ? ', small sample' : '';
    const mgrSmall = isSmallPair(mgrLow.headcount, mgrHigh.headcount) ? ', small sample' : '';
    insightParts.push(
      `Low job satisfaction (ratings 1–2: ${formatPct(satLow.rate)} vs ${formatPct(satHigh.rate)} for ratings 4–5${satSmall}) and low manager ratings (1–2: ${formatPct(mgrLow.rate)} vs ${formatPct(mgrHigh.rate)} for ratings 4–5${mgrSmall}) also align with higher exit rates.`
    );
  }

  const levelsWithGap = analytics.payByLevel.filter(
    (p) => p.gapLakh !== null && p.leaverCount > 0 && p.stayerCount > 0
  );
  if (levelsWithGap.length > 0) {
    const largestPayGap = [...levelsWithGap].sort(
      (a, b) => (b.gapLakh ?? 0) - (a.gapLakh ?? 0)
    )[0];
    if (largestPayGap && largestPayGap.gapLakh !== null) {
      const direction = largestPayGap.gapLakh >= 0 ? 'lower' : 'higher';
      const paySmall = isSmallPair(largestPayGap.leaverCount, largestPayGap.stayerCount)
        ? '; small sample'
        : '';
      insightParts.push(
        `Within ${largestPayGap.jobLevel}, leavers earned an average CTC of ${largestPayGap.avgLeaverCtc?.toFixed(2)} L compared with ${largestPayGap.avgStayerCtc?.toFixed(2)} L for stayers (${Math.abs(largestPayGap.gapLakh).toFixed(2)} L ${direction}${paySmall}).`
      );
    }
  }

  if (hp.headcount > 0) {
    const hpTopReason = hp.topReasons[0];
    const hpSmall = hp.headcount < 30 ? ', small sample' : '';
    insightParts.push(
      `Notably, high performers (rating 4–5) exited at ${formatPct(hp.attritionRate)} (${hp.exits}/${hp.headcount}${hpSmall}, representing ${formatPct(hp.shareOfAllExits)} of all exits)${hpTopReason ? `, most frequently citing ${hpTopReason.reason} (${hpTopReason.count} exits)` : ''}.`
    );
  }

  const insight = insightParts.join(' ');

  // Recommended action summary matching top drivers
  const recParts: string[] = [];
  if (otGap >= 5 && otYes.headcount > 0) {
    recParts.push(
      `Prioritize workload rebalancing in overtime-heavy teams where attrition sits at ${formatPct(otYes.rate)}`
    );
  }
  if (topReason?.reason === 'Better pay' || (levelsWithGap[0]?.gapLakh ?? 0) > 0.25) {
    recParts.push(
      `conduct a targeted compensation-band parity review within levels showing the widest leaver-vs-stayer CTC gap`
    );
  }
  if (
    topReason?.reason === 'Manager relationship' ||
    (mgrLow.headcount > 0 && mgrLow.rate - mgrHigh.rate >= 5)
  ) {
    recParts.push(
      `deploy structured manager coaching and skip-level check-ins for teams with manager ratings 1–2 (${formatPct(mgrLow.rate)} attrition)`
    );
  }
  if (
    topTenureBand?.label === '< 1 yr' ||
    (analytics.promoGapAssociation.diffPp >= 2 && analytics.promoGapAssociation.groupA.headcount > 0)
  ) {
    recParts.push(
      `tighten 90-day onboarding and transparent progression checkpoints for employees approaching 3+ years without promotion`
    );
  }

  const recommendedAction = recParts.length
    ? `First, ${recParts.slice(0, 3).join('; ')}. Track progress directly against the three measurable HR actions below.`
    : `Focus retention reviews on ${topDept ? topDept.label : scopeLabel} and address the top cited exit reasons (${topReason ? topReason.reason : 'voluntary drivers'}) through structured stay interviews and quarterly tracking.`;

  return {
    headline,
    context,
    insight,
    recommendedAction,
  };
}

function buildHrActions(
  filters: FilterState,
  analytics: Omit<AttritionAnalytics, 'story' | 'actions'>
): HrActionItem[] {
  const scope = describeSelection(filters);
  if (analytics.headcount === 0 || analytics.exits === 0) {
    return [
      {
        id: 'stay-interviews',
        priority: 1,
        title: 'Run Proactive Stay Interviews to Preserve Baseline Retention',
        owner: 'HR Business Partners',
        timeframe: 'Next 60 days',
        dataBasis: `${analytics.exits} exits across ${analytics.headcount} employees in ${scope} (${formatPct(analytics.attritionRate)} attrition).`,
        intervention:
          'Conduct quarterly stay check-ins across teams to capture early workload, manager support, and career progression feedback before risks surface.',
        successIndicator: `Maintain attrition at or below ${formatPct(Math.max(analytics.attritionRate, 5))} and achieve 90%+ stay-interview completion across active teams.`,
      },
      {
        id: 'pay-benchmark',
        priority: 2,
        title: 'Maintain Annual Job-Level Pay Band Hygiene',
        owner: 'Total Rewards & Finance',
        timeframe: 'Next 90 days',
        dataBasis: `Current selection has ${analytics.headcount} employees with ${analytics.overallAvgCtcStayers !== null ? `${analytics.overallAvgCtcStayers.toFixed(2)} L` : 'N/A'} average CTC.`,
        intervention:
          'Audit internal compa-ratios by job level against market medians so high performers remain positioned competitively without waiting for counteroffers.',
        successIndicator: 'Keep high-performer (rating 4–5) attrition below 10% over the next two quarters.',
      },
      {
        id: 'career-paths',
        priority: 3,
        title: 'Publish Clear Level Progression & Mobility Criteria',
        owner: 'Talent Management & Dept Heads',
        timeframe: 'Next 90 days',
        dataBasis: `${analytics.promoGapAssociation.groupA.headcount} employees in this slice have gone 3+ years since their last promotion.`,
        intervention:
          'Establish transparent role-growth milestones and internal job rotation opportunities for tenured employees.',
        successIndicator: 'Reduce the share of workforce at 3+ years without role movement or skill progression by 25% in 6 months.',
      },
    ];
  }

  const otYes = analytics.overtimeAssociation.groupA;
  const otNo = analytics.overtimeAssociation.groupB;
  const otGap = analytics.overtimeAssociation.diffPp;

  const mgrLow = analytics.managerRatingBands[0];
  const mgrHigh = analytics.managerRatingBands[2];
  const mgrGap = mgrLow.rate - mgrHigh.rate;

  const wlbExits =
    analytics.byExitReason.find((r) => r.reason === 'Work-life balance')?.count ?? 0;
  const payExits =
    analytics.byExitReason.find((r) => r.reason === 'Better pay')?.count ?? 0;
  const mgrExits =
    analytics.byExitReason.find((r) => r.reason === 'Manager relationship')?.count ?? 0;
  const growthExits =
    analytics.byExitReason.find((r) => r.reason === 'Career growth')?.count ?? 0;

  const topDept = analytics.byDepartment.find((d) => d.headcount > 0);
  const earlyTenure = analytics.byTenureBand.find((t) => t.label === '< 1 yr');
  const hp = analytics.highPerformers;

  const levelsWithGap = analytics.payByLevel.filter(
    (p) => p.gapLakh !== null && p.leaverCount > 0 && p.stayerCount > 0
  );
  const maxPayGapLevel = [...levelsWithGap].sort(
    (a, b) => (b.gapLakh ?? 0) - (a.gapLakh ?? 0)
  )[0];

  interface ScoredCandidate {
    score: number;
    item: Omit<HrActionItem, 'priority'>;
  }

  const candidates: ScoredCandidate[] = [
    {
      score: otGap * 1.5 + (wlbExits / Math.max(analytics.exits, 1)) * 40,
      item: {
        id: 'overtime-rebalance',
        title: 'Rebalance Overtime Workload & Shift Capacity in High-Exit Cohorts',
        owner: 'Department Heads & Workforce Planning',
        timeframe: 'Next 60 days',
        dataBasis: `Overtime employees exit at ${formatPct(otYes.rate)} (${otYes.exits}/${otYes.headcount}) vs ${formatPct(otNo.rate)} (${otNo.exits}/${otNo.headcount}) without overtime (+${otGap.toFixed(1)} pp${isSmallPair(otYes.headcount, otNo.headcount) ? ', small sample' : ''}), and ${wlbExits} exits cite Work-life balance.`,
        intervention: `Cap recurring overtime schedules in ${topDept ? topDept.label : scope}, redistribute queue/territory loads, and review staffing buffers in teams with highest overtime concentration.`,
        successIndicator: `Narrow the overtime attrition rate from ${formatPct(otYes.rate)} toward the ${formatPct(otNo.rate)} non-overtime benchmark (≥ 6 pp reduction over 2 quarters) and cut Work-life balance exits from ${wlbExits} by 30%+.`,
      },
    },
    {
      score:
        (payExits / Math.max(analytics.exits, 1)) * 55 +
        Math.max(0, maxPayGapLevel?.gapLakh ?? 0) * 12,
      item: {
        id: 'pay-parity',
        title: 'Targeted Compensation-Band Parity & High-Performer Retention Review',
        owner: 'Total Rewards & HR Leadership',
        timeframe: 'Next 90 days',
        dataBasis: `${payExits} exits (${formatPct(calcRate(payExits, analytics.exits))}) cite Better pay${maxPayGapLevel && maxPayGapLevel.gapLakh !== null ? `, and within ${maxPayGapLevel.jobLevel} leavers averaged ${maxPayGapLevel.avgLeaverCtc?.toFixed(2)} L vs ${maxPayGapLevel.avgStayerCtc?.toFixed(2)} L for stayers${isSmallPair(maxPayGapLevel.leaverCount, maxPayGapLevel.stayerCount) ? ' (small sample)' : ''}` : ''}. High performers (4–5) show ${formatPct(hp.attritionRate)} attrition (${hp.exits}/${hp.headcount}${hp.headcount < 30 ? ', small sample' : ''}).`,
        intervention:
          'Audit below-median CTC positioning within each job level (starting with high performers rated 4–5) and apply structured market-adjustment corrections during the next compensation cycle.',
        successIndicator: `Reduce Better pay exits from ${payExits} (${formatPct(calcRate(payExits, analytics.exits))} of exits) by at least 25% and lower high-performer attrition from ${formatPct(hp.attritionRate)} toward < 18% over 6 months.`,
      },
    },
    {
      score:
        mgrGap * 1.4 + (mgrExits / Math.max(analytics.exits, 1)) * 50,
      item: {
        id: 'manager-effectiveness',
        title: 'Manager Coaching & Skip-Level Feedback in Low-Rated Reporting Lines',
        owner: 'L&D & HR Business Partners',
        timeframe: 'Next 60–90 days',
        dataBasis: `Employees with Manager Rating 1–2 exit at ${formatPct(mgrLow.rate)} (${mgrLow.exits}/${mgrLow.headcount}) vs ${formatPct(mgrHigh.rate)} (${mgrHigh.exits}/${mgrHigh.headcount}) for ratings 4–5${isSmallPair(mgrLow.headcount, mgrHigh.headcount) ? ' (small sample)' : ''}, while ${mgrExits} exits cite Manager relationship.`,
        intervention:
          'Launch mandatory people-management coaching, structured 1-on-1 cadences, and confidential skip-level pulse check-ins in teams showing low manager-rating clusters.',
        successIndicator: `Reduce Manager relationship exits from ${mgrExits} by 35% and increase the share of teams with Manager Rating ≥ 4 from ${formatPct(calcRate(mgrHigh.headcount, analytics.headcount))} by +10 pp within two review cycles.`,
      },
    },
    {
      score:
        (earlyTenure && earlyTenure.headcount > 0
          ? Math.max(0, earlyTenure.attritionRate - analytics.attritionRate) * 1.6
          : 0) +
        (growthExits / Math.max(analytics.exits, 1)) * 45 +
        Math.max(0, analytics.promoGapAssociation.diffPp) * 1.2,
      item: {
        id: 'onboarding-and-growth',
        title: 'Strengthen 90-Day Onboarding & Transparent Progression Checkpoints',
        owner: 'Talent Acquisition, Onboarding & Dept Managers',
        timeframe: 'Next 90 days',
        dataBasis: `${earlyTenure && earlyTenure.headcount > 0 ? `< 1 yr tenure records ${formatPct(earlyTenure.attritionRate)} attrition (${earlyTenure.exits}/${earlyTenure.headcount}${earlyTenure.headcount < 30 ? ', small sample' : ''}), ` : ''}${growthExits} exits cite Career growth, and staff at 3+ years since promotion show ${formatPct(analytics.promoGapAssociation.groupA.rate)} attrition (${analytics.promoGapAssociation.groupA.exits}/${analytics.promoGapAssociation.groupA.headcount}${analytics.promoGapAssociation.groupA.headcount < 30 ? ', small sample' : ''}).`,
        intervention:
          'Standardize structured 30-60-90 day onboarding milestones for new joiners and establish semi-annual career-pathing & internal mobility reviews for employees > 2 years in role.',
        successIndicator: `${earlyTenure && earlyTenure.headcount > 0 ? `Lower < 1 yr attrition from ${formatPct(earlyTenure.attritionRate)} toward the ${formatPct(analytics.attritionRate)} overall average and ` : ''}cut Career growth exits from ${growthExits} by 25% over two quarters.`,
      },
    },
  ];

  candidates.sort((a, b) => b.score - a.score);

  return candidates.slice(0, 3).map((c, idx) => ({
    ...c.item,
    priority: idx + 1,
  }));
}

export function computeAnalytics(
  allRecords: EmployeeRecord[],
  filters: FilterState
): AttritionAnalytics {
  const filtered = allRecords.filter((r) => {
    if (filters.department !== 'All' && r.Department !== filters.department) return false;
    if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) return false;
    if (filters.location !== 'All' && r.Location !== filters.location) return false;
    return true;
  });

  const orgExits = allRecords.filter((r) => r.Attrition === 'Yes').length;
  const orgBaselineRate = calcRate(orgExits, allRecords.length);

  const headcount = filtered.length;
  const exitRows = filtered.filter((r) => r.Attrition === 'Yes');
  const stayerRows = filtered.filter((r) => r.Attrition === 'No');
  const exits = exitRows.length;
  const stayers = stayerRows.length;
  const attritionRate = calcRate(exits, headcount);
  const rateDeltaVsOrgPp = attritionRate - orgBaselineRate;

  const voluntaryExits = exitRows.filter(
    (r) => r.Exit_Type.trim().toLowerCase() === 'voluntary'
  ).length;
  const involuntaryExits = exitRows.filter(
    (r) => r.Exit_Type.trim().toLowerCase() === 'involuntary'
  ).length;
  const voluntaryShareOfExits = exits > 0 ? (voluntaryExits / exits) * 100 : 0;

  const avgTenureLeavers = mean(exitRows.map((r) => r.Tenure_Years));
  const avgTenureStayers = mean(stayerRows.map((r) => r.Tenure_Years));
  const avgYearsSincePromoLeavers = mean(exitRows.map((r) => r.Years_Since_Promotion));
  const avgYearsSincePromoStayers = mean(stayerRows.map((r) => r.Years_Since_Promotion));

  const byDepartment = summarizeGroups(filtered, (r) => r.Department, 'rateDesc');
  const byJobLevel = summarizeGroups(filtered, (r) => r.Job_Level, 'labelAsc');
  const byLocation = summarizeGroups(filtered, (r) => r.Location, 'rateDesc');
  const byTenureBand = summarizeGroups(
    filtered,
    (r) => getTenureBand(r.Tenure_Years),
    'fixedOrder',
    TENURE_BANDS
  );

  const byExitReason = summarizeReasons(exitRows, (r) => r.Exit_Reason);
  const byExitType = summarizeReasons(exitRows, (r) => r.Exit_Type);

  const otYes = filtered.filter((r) => r.Overtime === 'Yes');
  const otNo = filtered.filter((r) => r.Overtime === 'No');
  const otYesExits = otYes.filter((r) => r.Attrition === 'Yes').length;
  const otNoExits = otNo.filter((r) => r.Attrition === 'Yes').length;
  const otYesRate = calcRate(otYesExits, otYes.length);
  const otNoRate = calcRate(otNoExits, otNo.length);

  const overtimeAssociation: BinaryAssociationStat = {
    label: 'Overtime',
    groupA: { name: 'Overtime: Yes', headcount: otYes.length, exits: otYesExits, rate: otYesRate },
    groupB: { name: 'Overtime: No', headcount: otNo.length, exits: otNoExits, rate: otNoRate },
    diffPp: otYesRate - otNoRate,
  };

  const promoGe3 = filtered.filter((r) => r.Years_Since_Promotion >= 3);
  const promoLt3 = filtered.filter((r) => r.Years_Since_Promotion < 3);
  const promoGe3Exits = promoGe3.filter((r) => r.Attrition === 'Yes').length;
  const promoLt3Exits = promoLt3.filter((r) => r.Attrition === 'Yes').length;
  const promoGe3Rate = calcRate(promoGe3Exits, promoGe3.length);
  const promoLt3Rate = calcRate(promoLt3Exits, promoLt3.length);

  const promoGapAssociation: BinaryAssociationStat = {
    label: 'Years Since Promotion',
    groupA: {
      name: '3+ Years Since Promo',
      headcount: promoGe3.length,
      exits: promoGe3Exits,
      rate: promoGe3Rate,
    },
    groupB: {
      name: '< 3 Years Since Promo',
      headcount: promoLt3.length,
      exits: promoLt3Exits,
      rate: promoLt3Rate,
    },
    diffPp: promoGe3Rate - promoLt3Rate,
  };

  const jobSatisfactionBands = summarizeRatingBands(filtered, (r) => r.Job_Satisfaction);
  const managerRatingBands = summarizeRatingBands(filtered, (r) => r.Manager_Rating);
  const payByLevel = summarizePayByLevel(filtered);

  const overallAvgCtcLeavers = mean(exitRows.map((r) => r.Annual_CTC_Lakh));
  const overallAvgCtcStayers = mean(stayerRows.map((r) => r.Annual_CTC_Lakh));

  const hpRows = filtered.filter((r) => r.Performance_Rating >= 4);
  const otherRows = filtered.filter((r) => r.Performance_Rating < 4);
  const hpExits = hpRows.filter((r) => r.Attrition === 'Yes');
  const hpStayers = hpRows.filter((r) => r.Attrition === 'No');
  const otherExits = otherRows.filter((r) => r.Attrition === 'Yes');

  const hpOtYes = hpRows.filter((r) => r.Overtime === 'Yes');
  const hpOtNo = hpRows.filter((r) => r.Overtime === 'No');

  const highPerformers: HighPerformerAnalysis = {
    headcount: hpRows.length,
    exits: hpExits.length,
    attritionRate: calcRate(hpExits.length, hpRows.length),
    shareOfAllExits: exits > 0 ? (hpExits.length / exits) * 100 : 0,
    otherHeadcount: otherRows.length,
    otherExits: otherExits.length,
    otherAttritionRate: calcRate(otherExits.length, otherRows.length),
    topReasons: summarizeReasons(hpExits, (r) => r.Exit_Reason),
    overtimeCount: hpOtYes.length,
    nonOvertimeCount: hpOtNo.length,
    overtimeExitRate: hpOtYes.length
      ? calcRate(hpOtYes.filter((r) => r.Attrition === 'Yes').length, hpOtYes.length)
      : null,
    nonOvertimeExitRate: hpOtNo.length
      ? calcRate(hpOtNo.filter((r) => r.Attrition === 'Yes').length, hpOtNo.length)
      : null,
    avgYearsSincePromotionLeavers: mean(hpExits.map((r) => r.Years_Since_Promotion)),
    avgYearsSincePromotionStayers: mean(hpStayers.map((r) => r.Years_Since_Promotion)),
  };

  const baseAnalytics: Omit<AttritionAnalytics, 'story' | 'actions'> = {
    headcount,
    exits,
    stayers,
    attritionRate,
    orgBaselineRate,
    rateDeltaVsOrgPp,
    voluntaryExits,
    involuntaryExits,
    voluntaryShareOfExits,
    avgTenureLeavers,
    avgTenureStayers,
    avgYearsSincePromoLeavers,
    avgYearsSincePromoStayers,
    byDepartment,
    byJobLevel,
    byLocation,
    byTenureBand,
    byExitReason,
    byExitType,
    overtimeAssociation,
    promoGapAssociation,
    jobSatisfactionBands,
    managerRatingBands,
    payByLevel,
    overallAvgCtcLeavers,
    overallAvgCtcStayers,
    highPerformers,
  };

  return {
    ...baseAnalytics,
    story: buildStory(filters, baseAnalytics),
    actions: buildHrActions(filters, baseAnalytics),
  };
}

import { jsPDF } from 'jspdf';
import { AttritionAnalytics, FilterState } from '../types/hr';

export function downloadStoryPdf(
  analytics: AttritionAnalytics,
  filters: FilterState,
  datasetLabel: string
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const writeWrapped = (
    text: string,
    fontSize: number,
    fontStyle: 'normal' | 'bold' = 'normal',
    color: [number, number, number] = [15, 23, 42],
    lineHeightFactor = 1.4
  ) => {
    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    const step = fontSize * lineHeightFactor;
    ensureSpace(lines.length * step + 4);
    for (const line of lines) {
      doc.text(line, margin, y);
      y += step;
    }
  };

  const drawDivider = () => {
    ensureSpace(14);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  // Header
  writeWrapped('AttritionLens: HR Attrition Story Desk', 18, 'bold', [15, 23, 42], 1.25);
  y += 2;
  const filterSummary = `Selection: Department=${filters.department} | Job Level=${filters.jobLevel} | Location=${filters.location}`;
  writeWrapped(`${filterSummary}  |  Dataset: ${datasetLabel}`, 9.5, 'normal', [71, 85, 105]);
  y += 8;
  drawDivider();

  // KPI Summary
  writeWrapped('Executive KPI Summary', 12, 'bold', [15, 23, 42]);
  y += 4;
  const avgTenureStr =
    analytics.avgTenureLeavers !== null ? `${analytics.avgTenureLeavers.toFixed(2)} yrs` : 'N/A';
  const kpiLine = `Headcount: ${analytics.headcount.toLocaleString()}   |   Exits: ${analytics.exits.toLocaleString()} (${analytics.voluntaryExits} Vol / ${analytics.involuntaryExits} Invol)   |   Attrition Rate: ${analytics.attritionRate.toFixed(1)}%   |   Avg Tenure of Leavers: ${avgTenureStr}`;
  writeWrapped(kpiLine, 10, 'bold', [29, 78, 216]);
  y += 8;
  drawDivider();

  // Story Sections
  writeWrapped('Headline Finding', 12, 'bold', [15, 23, 42]);
  y += 2;
  writeWrapped(analytics.story.headline, 10.5, 'bold', [30, 41, 59]);
  y += 8;

  writeWrapped('Context', 11, 'bold', [15, 23, 42]);
  y += 2;
  writeWrapped(analytics.story.context, 9.8, 'normal', [51, 65, 85]);
  y += 8;

  writeWrapped('Insight (Observed Associations)', 11, 'bold', [15, 23, 42]);
  y += 2;
  writeWrapped(analytics.story.insight, 9.8, 'normal', [51, 65, 85]);
  y += 8;

  writeWrapped('Recommended Action', 11, 'bold', [15, 23, 42]);
  y += 2;
  writeWrapped(analytics.story.recommendedAction, 9.8, 'normal', [51, 65, 85]);
  y += 10;
  drawDivider();

  // Driver Associations & High Performers
  writeWrapped('Key Workforce Associations & High-Performer Snapshot', 12, 'bold', [15, 23, 42]);
  y += 4;

  const ot = analytics.overtimeAssociation;
  const satLow = analytics.jobSatisfactionBands[0];
  const satHigh = analytics.jobSatisfactionBands[2];
  const mgrLow = analytics.managerRatingBands[0];
  const mgrHigh = analytics.managerRatingBands[2];
  const promo = analytics.promoGapAssociation;
  const hp = analytics.highPerformers;

  const smallNote = (a: number, b: number) =>
    (a > 0 && a < 30) || (b > 0 && b < 30) ? ' (small sample)' : '';

  const bullets = [
    `Overtime: ${ot.groupA.rate.toFixed(1)}% (${ot.groupA.exits}/${ot.groupA.headcount}) with overtime vs ${ot.groupB.rate.toFixed(1)}% (${ot.groupB.exits}/${ot.groupB.headcount}) without overtime${smallNote(ot.groupA.headcount, ot.groupB.headcount)}.`,
    `Job Satisfaction: ${satLow.rate.toFixed(1)}% (${satLow.exits}/${satLow.headcount}) at ratings 1-2 vs ${satHigh.rate.toFixed(1)}% (${satHigh.exits}/${satHigh.headcount}) at ratings 4-5${smallNote(satLow.headcount, satHigh.headcount)}.`,
    `Manager Rating: ${mgrLow.rate.toFixed(1)}% (${mgrLow.exits}/${mgrLow.headcount}) at ratings 1-2 vs ${mgrHigh.rate.toFixed(1)}% (${mgrHigh.exits}/${mgrHigh.headcount}) at ratings 4-5${smallNote(mgrLow.headcount, mgrHigh.headcount)}.`,
    `Years Since Promotion: ${promo.groupA.rate.toFixed(1)}% (${promo.groupA.exits}/${promo.groupA.headcount}) at 3+ years vs ${promo.groupB.rate.toFixed(1)}% (${promo.groupB.exits}/${promo.groupB.headcount}) under 3 years${smallNote(promo.groupA.headcount, promo.groupB.headcount)}.`,
    `High Performers (Rating 4-5): ${hp.attritionRate.toFixed(1)}% attrition (${hp.exits}/${hp.headcount}; ${hp.shareOfAllExits.toFixed(1)}% of all exits${hp.headcount > 0 && hp.headcount < 30 ? ', small sample' : ''})${hp.topReasons[0] ? `; top reason: ${hp.topReasons[0].reason} (${hp.topReasons[0].count} exits)` : ''}.`,
  ];
  for (const b of bullets) {
    writeWrapped(`- ${b}`, 9.5, 'normal', [51, 65, 85]);
    y += 2;
  }

  y += 6;
  drawDivider();

  // Three HR Actions
  writeWrapped('Three Prioritized HR Actions & Measurable Success Indicators', 12, 'bold', [15, 23, 42]);
  y += 6;
  for (const action of analytics.actions) {
    ensureSpace(85);
    writeWrapped(`0${action.priority}. ${action.title}`, 10.5, 'bold', [15, 23, 42]);
    writeWrapped(`Owner: ${action.owner}  |  Timeframe: ${action.timeframe}`, 9, 'normal', [100, 116, 139]);
    writeWrapped(`Data Basis: ${action.dataBasis}`, 9.3, 'normal', [51, 65, 85]);
    writeWrapped(`Action: ${action.intervention}`, 9.3, 'normal', [51, 65, 85]);
    writeWrapped(`Success Indicator: ${action.successIndicator}`, 9.3, 'bold', [22, 101, 52]);
    y += 8;
  }

  const slug = [filters.department, filters.jobLevel, filters.location]
    .filter((v) => v !== 'All')
    .join('_')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');

  doc.save(`attritionlens_story_${slug || 'all_employees'}.pdf`);
}

import { FileDown } from 'lucide-react';
import { AttritionAnalytics, FilterState } from '../types/hr';

interface StoryPanelProps {
  analytics: AttritionAnalytics;
  filters: FilterState;
  onDownloadPdf: () => void;
}

export function StoryPanel({ analytics, filters, onDownloadPdf }: StoryPanelProps) {
  const scopeItems = [
    filters.department === 'All' ? 'All Departments' : filters.department,
    filters.jobLevel === 'All' ? 'All Job Levels' : filters.jobLevel,
    filters.location === 'All' ? 'All Locations' : filters.location,
  ];

  return (
    <section id="story" aria-label="Executive attrition story" className="bg-white border border-slate-200 rounded-xl p-6 md:p-8">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-1.5 max-w-3xl">
          <div className="text-xs font-medium text-slate-500">
            Executive Story Brief
            <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
            <span>{scopeItems.join(' · ')}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight leading-snug [text-wrap:balance]">
            {analytics.story.headline}
          </h2>
        </div>

        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={analytics.headcount === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
        >
          <FileDown className="w-4 h-4" aria-hidden="true" />
          Download Story (PDF)
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">01. Context</h3>
          <p className="text-sm text-slate-600 leading-relaxed tabular-nums">
            {analytics.story.context}
          </p>
        </div>

        <div className="space-y-2 md:border-l md:border-slate-200 md:pl-6">
          <h3 className="text-sm font-semibold text-slate-900">02. Insight (Associations)</h3>
          <p className="text-sm text-slate-600 leading-relaxed tabular-nums">
            {analytics.story.insight}
          </p>
        </div>

        <div className="space-y-2 md:border-l md:border-slate-200 md:pl-6">
          <h3 className="text-sm font-semibold text-slate-900">03. Recommended Action</h3>
          <p className="text-sm text-slate-600 leading-relaxed tabular-nums">
            {analytics.story.recommendedAction}
          </p>
        </div>
      </div>
    </section>
  );
}

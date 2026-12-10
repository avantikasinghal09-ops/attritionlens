import { HrActionItem } from '../types/hr';

interface ActionsPanelProps {
  actions: HrActionItem[];
}

export function ActionsPanel({ actions }: ActionsPanelProps) {
  return (
    <section id="actions" aria-label="Prioritized HR actions" className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
          Three HR Actions & Measurable Success Indicators
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Ranked dynamically from the strongest attrition associations in the active selection, with baselines and targets anchored to the dataset.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {actions.map((action) => (
          <article
            key={action.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-mono font-semibold text-blue-700">
                  Priority 0{action.priority}
                </span>
                <span className="truncate">{action.timeframe}</span>
              </div>

              <h3 className="text-base font-semibold text-slate-900 leading-snug">
                {action.title}
              </h3>

              <div className="text-xs text-slate-500">
                Owner: <span className="text-slate-700 font-medium">{action.owner}</span>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2.5 text-xs leading-relaxed">
                <div>
                  <span className="font-semibold text-slate-800">Data basis: </span>
                  <span className="text-slate-600 tabular-nums">{action.dataBasis}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-800">Action: </span>
                  <span className="text-slate-600">{action.intervention}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 text-xs leading-relaxed">
              <div className="font-semibold text-emerald-800 mb-1">
                Measurable Success Indicator
              </div>
              <div className="text-slate-700 tabular-nums">{action.successIndicator}</div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

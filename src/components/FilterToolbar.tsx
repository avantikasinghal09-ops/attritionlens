import { Download, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { FilterState } from '../types/hr';

interface FilterToolbarProps {
  filters: FilterState;
  departments: string[];
  jobLevels: string[];
  locations: string[];
  onFilterChange: (next: FilterState) => void;
  onResetFilters: () => void;
  onDownloadCsv: () => void;
  onDownloadExcel: () => void;
  onDownloadPdf: () => void;
  filteredCount: number;
  totalCount: number;
  isCustomDataset: boolean;
  datasetName: string;
  onResetDataset: () => void;
}

export function FilterToolbar({
  filters,
  departments,
  jobLevels,
  locations,
  onFilterChange,
  onResetFilters,
  onDownloadCsv,
  onDownloadExcel,
  onDownloadPdf,
  filteredCount,
  totalCount,
  isCustomDataset,
  datasetName,
  onResetDataset,
}: FilterToolbarProps) {
  const hasFilters =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <div>
            <label htmlFor="filter-department" className="block text-xs font-medium text-slate-600 mb-1">
              Department
            </label>
            <select
              id="filter-department"
              value={filters.department}
              onChange={(e) => onFilterChange({ ...filters, department: e.target.value })}
              className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-level" className="block text-xs font-medium text-slate-600 mb-1">
              Job Level
            </label>
            <select
              id="filter-level"
              value={filters.jobLevel}
              onChange={(e) => onFilterChange({ ...filters, jobLevel: e.target.value })}
              className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            >
              <option value="All">All Job Levels</option>
              {jobLevels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-location" className="block text-xs font-medium text-slate-600 mb-1">
              Location
            </label>
            <select
              id="filter-location"
              value={filters.location}
              onChange={(e) => onFilterChange({ ...filters, location: e.target.value })}
              className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            >
              <option value="All">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Clear filters
            </button>
          )}

          <button
            type="button"
            onClick={onDownloadCsv}
            disabled={filteredCount === 0}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onDownloadExcel}
            disabled={filteredCount === 0}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            Export Excel
          </button>

          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={filteredCount === 0}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Story PDF
          </button>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="tabular-nums">
          <span>Source: {datasetName}</span>
          <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
          <span>
            Showing {filteredCount.toLocaleString()} of {totalCount.toLocaleString()} employees
          </span>
        </div>
        {isCustomDataset && (
          <button
            type="button"
            onClick={onResetDataset}
            className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
          >
            Restore default Employee_Data
          </button>
        )}
      </div>
    </div>
  );
}

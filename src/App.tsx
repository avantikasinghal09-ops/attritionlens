import { useEffect, useMemo, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { ActionsPanel } from './components/ActionsPanel';
import { ChartsSection } from './components/ChartsSection';
import { DriversAnalysis } from './components/DriversAnalysis';
import { FilterToolbar } from './components/FilterToolbar';
import { KpiStrip } from './components/KpiStrip';
import { StoryPanel } from './components/StoryPanel';
import { EmployeeRecord, FilterState } from './types/hr';
import { computeAnalytics } from './utils/analytics';
import {
  downloadFilteredCsv,
  downloadFilteredExcel,
  parseCsvText,
  parseUploadedFile,
} from './utils/datasetParser';
import { downloadStoryPdf } from './utils/pdfExport';

const DEFAULT_DATASET_URL = '/assets/aistudio/HR_Attrition_Employee_Data_2847eac5.csv';
const DEFAULT_DATASET_LABEL = 'HR_Attrition_Dataset.xlsx (Employee_Data)';

export default function App() {
  const [records, setRecords] = useState<EmployeeRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [datasetLabel, setDatasetLabel] = useState<string>(DEFAULT_DATASET_LABEL);
  const [isCustomDataset, setIsCustomDataset] = useState<boolean>(false);

  const [filters, setFilters] = useState<FilterState>({
    department: 'All',
    jobLevel: 'All',
    location: 'All',
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadDefaultDataset = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch(DEFAULT_DATASET_URL);
      if (!response.ok) {
        throw new Error('Could not load the embedded Employee_Data source file.');
      }
      const csvText = await response.text();
      const parsed = parseCsvText(csvText);
      setRecords(parsed);
      setDatasetLabel(DEFAULT_DATASET_LABEL);
      setIsCustomDataset(false);
      setFilters({ department: 'All', jobLevel: 'All', location: 'All' });
      setUploadNotice(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to load the default attrition dataset.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDefaultDataset();
  }, []);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setUploadNotice(null);
    try {
      const { records: uploadedRecords, sheetUsed } = await parseUploadedFile(file);
      setRecords(uploadedRecords);
      setDatasetLabel(`${file.name} (${sheetUsed})`);
      setIsCustomDataset(true);
      setFilters({ department: 'All', jobLevel: 'All', location: 'All' });
      setUploadNotice(
        `Loaded ${uploadedRecords.length.toLocaleString()} employee records from ${file.name} (sheet: ${sheetUsed}).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to parse the uploaded Excel or CSV file.'
      );
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const departments = useMemo(
    () => Array.from(new Set(records.map((r) => r.Department))).sort((a, b) => a.localeCompare(b)),
    [records]
  );

  const jobLevels = useMemo(
    () => Array.from(new Set(records.map((r) => r.Job_Level))).sort((a, b) => a.localeCompare(b)),
    [records]
  );

  const locations = useMemo(
    () => Array.from(new Set(records.map((r) => r.Location))).sort((a, b) => a.localeCompare(b)),
    [records]
  );

  const filteredRecords = useMemo(
    () =>
      records.filter((r) => {
        if (filters.department !== 'All' && r.Department !== filters.department) return false;
        if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) return false;
        if (filters.location !== 'All' && r.Location !== filters.location) return false;
        return true;
      }),
    [records, filters]
  );

  const analytics = useMemo(() => computeAnalytics(records, filters), [records, filters]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Hidden file input for Excel / CSV upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="sr-only"
        aria-label="Upload HR Excel or CSV dataset"
        onChange={(e) => void handleFileSelected(e.target.files?.[0])}
      />

      {/* Top Bar: 3-zone contract */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AttritionLens
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#overview"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#drivers"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Exit Drivers
            </a>
            <a
              href="#story"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Executive Story
            </a>
            <a
              href="#actions"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              HR Actions
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Upload Excel / CSV
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Desk Header */}
        <section id="overview" className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                AttritionLens: HR Attrition Story Desk
              </h1>
              <p className="mt-1.5 text-sm sm:text-base text-slate-600 max-w-3xl">
                Diagnostic breakdown of who is leaving, from where, why exits concentrate in specific teams, and which three HR actions to execute first.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-start justify-between gap-4 text-sm text-red-900"
            >
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                aria-label="Dismiss error"
                className="text-red-700 hover:text-red-900 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {uploadNotice && (
            <div
              role="status"
              className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-start justify-between gap-4 text-sm text-emerald-900"
            >
              <span>{uploadNotice}</span>
              <button
                type="button"
                onClick={() => setUploadNotice(null)}
                aria-label="Dismiss notice"
                className="text-emerald-700 hover:text-emerald-900 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <FilterToolbar
            filters={filters}
            departments={departments}
            jobLevels={jobLevels}
            locations={locations}
            onFilterChange={setFilters}
            onResetFilters={() =>
              setFilters({ department: 'All', jobLevel: 'All', location: 'All' })
            }
            onDownloadCsv={() => downloadFilteredCsv(filteredRecords, filters)}
            onDownloadExcel={() => downloadFilteredExcel(filteredRecords, filters)}
            onDownloadPdf={() => downloadStoryPdf(analytics, filters, datasetLabel)}
            filteredCount={filteredRecords.length}
            totalCount={records.length}
            isCustomDataset={isCustomDataset}
            datasetName={datasetLabel}
            onResetDataset={() => void loadDefaultDataset()}
          />
        </section>

        {loading ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading workforce analytics">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-xl p-5 h-28 animate-pulse"
                />
              ))}
            </div>
            <div className="bg-white border border-slate-200 rounded-xl h-72 animate-pulse" />
          </div>
        ) : (
          <>
            <KpiStrip analytics={analytics} totalDatasetCount={records.length} />

            <StoryPanel
              analytics={analytics}
              filters={filters}
              onDownloadPdf={() => downloadStoryPdf(analytics, filters, datasetLabel)}
            />

            <ChartsSection
              analytics={analytics}
              filters={filters}
              onSelectDepartment={(dept) => setFilters((f) => ({ ...f, department: dept }))}
              onSelectLocation={(loc) => setFilters((f) => ({ ...f, location: loc }))}
              onSelectJobLevel={(lvl) => setFilters((f) => ({ ...f, jobLevel: lvl }))}
            />

            <DriversAnalysis analytics={analytics} />

            <ActionsPanel actions={analytics.actions} />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>AttritionLens: HR Attrition Story Desk</span>
          <span>
            All metrics, associations, and actions are computed strictly from the active Employee_Data file.
          </span>
        </div>
      </footer>
    </div>
  );
}

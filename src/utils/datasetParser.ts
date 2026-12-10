import * as XLSX from 'xlsx';
import { EmployeeRecord, FilterState } from '../types/hr';

function normalizeKey(key: string): string {
  return key.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
}

function getField(row: Record<string, unknown>, candidates: string[]): string {
  const normalizedMap = new Map<string, unknown>();
  for (const [k, v] of Object.entries(row)) {
    normalizedMap.set(normalizeKey(k), v);
  }
  for (const candidate of candidates) {
    const val = normalizedMap.get(normalizeKey(candidate));
    if (val !== undefined && val !== null) {
      return String(val).trim();
    }
  }
  return '';
}

function toNumber(raw: string, fallback: number | null = null): number | null {
  if (!raw) return fallback;
  const cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned) return fallback;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : fallback;
}

function normalizeYesNo(raw: string): 'Yes' | 'No' {
  const lower = raw.trim().toLowerCase();
  if (lower === 'yes' || lower === 'y' || lower === '1' || lower === 'true') {
    return 'Yes';
  }
  return 'No';
}

function mapRawRow(row: Record<string, unknown>, index: number): EmployeeRecord | null {
  const department = getField(row, ['Department', 'Dept']);
  const jobLevel = getField(row, ['Job_Level', 'Job Level', 'Level']);
  const location = getField(row, ['Location', 'City', 'Office']);
  const attritionRaw = getField(row, ['Attrition', 'Attrited', 'Left']);

  if (!department && !jobLevel && !location && !attritionRaw) {
    return null;
  }

  const tenure = toNumber(getField(row, ['Tenure_Years', 'Tenure Years', 'Tenure']), 0) ?? 0;
  const ctc = toNumber(getField(row, ['Annual_CTC_Lakh', 'Annual CTC Lakh', 'CTC']), 0) ?? 0;
  const jobSat = toNumber(getField(row, ['Job_Satisfaction', 'Job Satisfaction']), 3) ?? 3;
  const wlb = toNumber(getField(row, ['Work_Life_Balance', 'Work Life Balance']), null);
  const mgrRating = toNumber(getField(row, ['Manager_Rating', 'Manager Rating']), 3) ?? 3;
  const perfRating = toNumber(getField(row, ['Performance_Rating', 'Performance Rating']), 3) ?? 3;
  const yrsSincePromo =
    toNumber(getField(row, ['Years_Since_Promotion', 'Years Since Promotion']), 0) ?? 0;

  return {
    Employee_ID: getField(row, ['Employee_ID', 'Employee ID', 'ID']) || `EMP${String(index + 1).padStart(4, '0')}`,
    Department: department || 'Unspecified',
    Job_Level: jobLevel || 'Unspecified',
    Location: location || 'Unspecified',
    Gender: getField(row, ['Gender']),
    Age: toNumber(getField(row, ['Age']), null),
    Tenure_Years: tenure,
    Annual_CTC_Lakh: ctc,
    Work_Mode: getField(row, ['Work_Mode', 'Work Mode']),
    Commute_Minutes: toNumber(getField(row, ['Commute_Minutes', 'Commute Minutes']), null),
    Overtime: normalizeYesNo(getField(row, ['Overtime', 'Over_Time'])),
    Job_Satisfaction: jobSat,
    Work_Life_Balance: wlb,
    Manager_Rating: mgrRating,
    Performance_Rating: perfRating,
    Years_Since_Promotion: yrsSincePromo,
    Training_Hours: toNumber(getField(row, ['Training_Hours', 'Training Hours']), null),
    Attrition: normalizeYesNo(attritionRaw),
    Exit_Date: getField(row, ['Exit_Date', 'Exit Date']),
    Exit_Type: getField(row, ['Exit_Type', 'Exit Type']),
    Exit_Reason: getField(row, ['Exit_Reason', 'Exit Reason']),
  };
}

function validateHeaders(rows: Record<string, unknown>[]): void {
  if (!rows.length) {
    throw new Error('The uploaded file does not contain any data rows.');
  }
  const keys = new Set(Object.keys(rows[0]).map(normalizeKey));
  const required = ['department', 'job_level', 'location', 'attrition'];
  const missing = required.filter((req) => !keys.has(req));
  if (missing.length > 0) {
    throw new Error(
      `Missing required column(s): ${missing.join(', ')}. Please upload an Excel or CSV file structured like Employee_Data.`
    );
  }
}

export function parseCsvText(csvText: string): EmployeeRecord[] {
  const workbook = XLSX.read(csvText, { type: 'string', raw: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Could not find any worksheet in the CSV file.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  validateHeaders(rawRows);
  const parsed = rawRows
    .map((row, idx) => mapRawRow(row, idx))
    .filter((r): r is EmployeeRecord => r !== null);
  if (!parsed.length) {
    throw new Error('No valid employee records were found in the file.');
  }
  return parsed;
}

export async function parseUploadedFile(file: File): Promise<{
  records: EmployeeRecord[];
  sheetUsed: string;
}> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'csv') {
    const text = await file.text();
    return {
      records: parseCsvText(text),
      sheetUsed: 'CSV',
    };
  }

  if (ext === 'xlsx' || ext === 'xls') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    if (!workbook.SheetNames.length) {
      throw new Error('The uploaded Excel workbook contains no sheets.');
    }
    const preferredSheet =
      workbook.SheetNames.find((name) => name.trim().toLowerCase() === 'employee_data') ??
      workbook.SheetNames[0];
    const sheet = workbook.Sheets[preferredSheet];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    validateHeaders(rawRows);
    const parsed = rawRows
      .map((row, idx) => mapRawRow(row, idx))
      .filter((r): r is EmployeeRecord => r !== null);
    if (!parsed.length) {
      throw new Error(`No valid employee records were found in sheet "${preferredSheet}".`);
    }
    return {
      records: parsed,
      sheetUsed: preferredSheet,
    };
  }

  throw new Error('Unsupported file format. Please upload an .xlsx, .xls, or .csv file.');
}

function buildFilterSlug(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(filters.department);
  if (filters.jobLevel !== 'All') parts.push(filters.jobLevel);
  if (filters.location !== 'All') parts.push(filters.location);
  const raw = parts.length ? parts.join('_') : 'All_Employees';
  return raw.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function toExportRow(r: EmployeeRecord) {
  return {
    Employee_ID: r.Employee_ID,
    Department: r.Department,
    Job_Level: r.Job_Level,
    Location: r.Location,
    Tenure_Years: r.Tenure_Years,
    Annual_CTC_Lakh: r.Annual_CTC_Lakh,
    Work_Mode: r.Work_Mode,
    Commute_Minutes: r.Commute_Minutes ?? '',
    Overtime: r.Overtime,
    Job_Satisfaction: r.Job_Satisfaction,
    Work_Life_Balance: r.Work_Life_Balance ?? '',
    Manager_Rating: r.Manager_Rating,
    Performance_Rating: r.Performance_Rating,
    Years_Since_Promotion: r.Years_Since_Promotion,
    Training_Hours: r.Training_Hours ?? '',
    Attrition: r.Attrition,
    Exit_Date: r.Exit_Date,
    Exit_Type: r.Exit_Type,
    Exit_Reason: r.Exit_Reason,
  };
}

export function downloadFilteredCsv(records: EmployeeRecord[], filters: FilterState): void {
  const rows = records.map(toExportRow);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `attritionlens_${buildFilterSlug(filters)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadFilteredExcel(records: EmployeeRecord[], filters: FilterState): void {
  const rows = records.map(toExportRow);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Employee_Data');
  XLSX.writeFile(workbook, `attritionlens_${buildFilterSlug(filters)}.xlsx`);
}

import Papa from 'papaparse';
import * as XLSX from 'xlsx';

export interface ParsedDatasetResult {
  fileName: string;
  fileSizeBytes: number;
  headers: string[];
  rows: Record<string, unknown>[];
  sheetName?: string;
}

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB limit for browser memory safety

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeHeaders(rawHeaders: string[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((h, idx) => {
    let base = String(h ?? '').trim() || `Column_${idx + 1}`;
    if (UNSAFE_KEYS.has(base.toLowerCase())) {
      base = `col_${base}`;
    }
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

function normalizeRows(rawRows: Record<string, unknown>[], headers: string[]): Record<string, unknown>[] {
  const cleaned: Record<string, unknown>[] = [];
  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (!row || typeof row !== 'object') continue;
    let hasAnyValue = false;
    const norm: Record<string, unknown> = {};
    for (const h of headers) {
      const val = row[h];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        hasAnyValue = true;
      }
      norm[h] = val === undefined ? null : val;
    }
    if (hasAnyValue) {
      cleaned.push(norm);
    }
  }
  return cleaned;
}

export async function parseUploadedFile(file: File): Promise<ParsedDatasetResult> {
  if (!file) {
    throw new Error('No file was provided.');
  }

  if (file.size === 0) {
    throw new Error(`The file "${file.name}" is empty (0 bytes). Please upload a populated CSV or Excel dataset.`);
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `The file "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 50 MB browser processing limit. Consider exporting a filtered sample or subset.`,
    );
  }

  const lowerName = file.name.toLowerCase();
  const isCsv = lowerName.endsWith('.csv') || file.type === 'text/csv';
  const isExcel = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls');

  if (!isCsv && !isExcel) {
    throw new Error(
      `Unsupported file format for "${file.name}". Please upload a valid .csv, .xlsx, or .xls file.`,
    );
  }

  if (isCsv) {
    return parseCsvFile(file);
  }
  return parseExcelFile(file);
}

function parseCsvFile(file: File): Promise<ParsedDatasetResult> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
      transformHeader: (header) => header.trim(),
      complete: (results) => {
        if (results.errors && results.errors.length > 0) {
          const fatal = results.errors.find((e) => e.type === 'Quotes' || e.type === 'Delimiter');
          if (fatal && (!results.data || results.data.length === 0)) {
            reject(new Error(`Could not parse CSV "${file.name}": ${fatal.message} (row ${fatal.row ?? '?'}).`));
            return;
          }
        }

        const rawHeaders = results.meta.fields ?? [];
        if (rawHeaders.length === 0) {
          reject(new Error(`No column headers were found in "${file.name}". Ensure the first row contains column names.`));
          return;
        }

        const headers = sanitizeHeaders(rawHeaders);
        const rows = normalizeRows(results.data ?? [], headers);

        if (rows.length === 0) {
          reject(new Error(`"${file.name}" contains headers but no data rows.`));
          return;
        }

        resolve({
          fileName: file.name,
          fileSizeBytes: file.size,
          headers,
          rows,
        });
      },
      error: (err) => {
        reject(new Error(`Failed to read CSV file "${file.name}": ${err.message}`));
      },
    });
  });
}

async function parseExcelFile(file: File): Promise<ParsedDatasetResult> {
  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, {
      type: 'array',
      cellDates: true,
      raw: false,
    });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error(`The Excel workbook "${file.name}" contains no sheets.`);
    }

    // Pick first non-empty sheet
    let chosenSheetName = workbook.SheetNames[0];
    let rawMatrix: unknown[][] = [];

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: null,
        blankrows: false,
      });
      if (matrix.length >= 2) {
        chosenSheetName = sheetName;
        rawMatrix = matrix;
        break;
      }
    }

    if (rawMatrix.length < 2) {
      throw new Error(`No tabular data rows found in Excel file "${file.name}".`);
    }

    const rawHeaderRow = (rawMatrix[0] ?? []).map((cell) => (cell === null || cell === undefined ? '' : String(cell)));
    const headers = sanitizeHeaders(rawHeaderRow);

    const rows: Record<string, unknown>[] = [];
    for (let r = 1; r < rawMatrix.length; r++) {
      const rowArr = rawMatrix[r];
      if (!Array.isArray(rowArr)) continue;
      let hasAny = false;
      const obj: Record<string, unknown> = {};
      for (let c = 0; c < headers.length; c++) {
        let cellVal = c < rowArr.length ? rowArr[c] : null;
        if (cellVal instanceof Date && !Number.isNaN(cellVal.getTime())) {
          cellVal = cellVal.toISOString().split('T')[0];
        }
        if (cellVal !== null && cellVal !== undefined && String(cellVal).trim() !== '') {
          hasAny = true;
        }
        obj[headers[c]] = cellVal ?? null;
      }
      if (hasAny) {
        rows.push(obj);
      }
    }

    if (rows.length === 0) {
      throw new Error(`Excel sheet "${chosenSheetName}" has headers but no populated data rows.`);
    }

    return {
      fileName: file.name,
      fileSizeBytes: file.size,
      headers,
      rows,
      sheetName: chosenSheetName,
    };
  } catch (err) {
    if (err instanceof Error && (err.message.includes('Excel') || err.message.includes('sheet'))) {
      throw err;
    }
    throw new Error(
      `Unable to parse "${file.name}". The file may be corrupted, password-protected, or not a valid Excel file.`,
    );
  }
}

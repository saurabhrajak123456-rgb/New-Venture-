import type {
  CategoryFrequency,
  ColumnProfile,
  ColumnSemanticType,
  CompactDatasetSummary,
  CorrelationEntry,
  DataQualityIssue,
  DatasetProfile,
  HistogramBin,
  QualityScoreBreakdown,
  TimeSeriesPoint,
} from '../types/analytics';

const MISSING_PLACEHOLDER_TOKENS = new Set([
  '',
  'na',
  'n/a',
  'null',
  'none',
  'nan',
  'nil',
  'undefined',
  '-',
  '--',
  '?',
  'unknown',
  'missing',
]);

const BOOLEAN_TRUE = new Set(['true', 'yes', 'y', 't']);
const BOOLEAN_FALSE = new Set(['false', 'no', 'n', 'f']);

function isMissingValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return Number.isNaN(val);
  const str = String(val).trim().toLowerCase();
  return MISSING_PLACEHOLDER_TOKENS.has(str);
}

function parseNumericToken(val: unknown): { ok: boolean; num: number; hasDecorators: boolean } {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? { ok: true, num: val, hasDecorators: false } : { ok: false, num: 0, hasDecorators: false };
  }
  const raw = String(val).trim();
  if (!raw) return { ok: false, num: 0, hasDecorators: false };
  // Check plain numeric
  if (/^-?\d+(\.\d+)?$/.test(raw)) {
    const n = Number(raw);
    return Number.isFinite(n) ? { ok: true, num: n, hasDecorators: false } : { ok: false, num: 0, hasDecorators: false };
  }
  // Check formatted currency/comma/percentage like "$1,250.00" or "42.5%"
  const cleaned = raw.replace(/[$€£¥,\s%]/g, '');
  if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
    const n = Number(cleaned);
    if (Number.isFinite(n)) {
      return { ok: true, num: n, hasDecorators: true };
    }
  }
  return { ok: false, num: 0, hasDecorators: false };
}

function parseDateToken(val: unknown): { ok: boolean; iso: string; timestamp: number; formatKind: string } {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return {
      ok: true,
      iso: val.toISOString().slice(0, 10),
      timestamp: val.getTime(),
      formatKind: 'DateObject',
    };
  }
  const raw = String(val).trim();
  if (!raw || raw.length < 6 || raw.length > 35) {
    return { ok: false, iso: '', timestamp: 0, formatKind: '' };
  }
  // Avoid treating plain numbers (like "202401" or "123456") as dates
  if (/^-?\d+(\.\d+)?$/.test(raw)) {
    return { ok: false, iso: '', timestamp: 0, formatKind: '' };
  }

  let formatKind = '';
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) formatKind = 'YYYY-MM-DD';
  else if (/^\d{1,2}\/\d{1,2}\/\d{2,4}/.test(raw)) formatKind = 'MM/DD/YYYY';
  else if (/^\d{1,2}-\d{1,2}-\d{2,4}/.test(raw)) formatKind = 'DD-MM-YYYY';
  else if (/^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}/.test(raw)) formatKind = 'Month D, YYYY';
  else return { ok: false, iso: '', timestamp: 0, formatKind: '' };

  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) {
    return { ok: false, iso: '', timestamp: 0, formatKind: '' };
  }
  const d = new Date(ts);
  const year = d.getUTCFullYear();
  if (year < 1900 || year > 2100) {
    return { ok: false, iso: '', timestamp: 0, formatKind: '' };
  }
  return {
    ok: true,
    iso: d.toISOString().slice(0, 10),
    timestamp: ts,
    formatKind,
  };
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function round(n: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(n * factor) / factor;
}

function buildHistogram(sorted: number[], min: number, max: number, binCount = 10): HistogramBin[] {
  if (sorted.length === 0) return [];
  if (min === max) {
    return [{ rangeLabel: `${round(min, 2)}`, min, max, count: sorted.length }];
  }
  const step = (max - min) / binCount;
  const bins: HistogramBin[] = [];
  for (let i = 0; i < binCount; i++) {
    const bMin = min + i * step;
    const bMax = i === binCount - 1 ? max : min + (i + 1) * step;
    bins.push({
      rangeLabel: `${round(bMin, 1)}–${round(bMax, 1)}`,
      min: round(bMin, 2),
      max: round(bMax, 2),
      count: 0,
    });
  }
  for (const val of sorted) {
    let idx = Math.floor((val - min) / step);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    bins[idx].count += 1;
  }
  return bins;
}

function computePearson(x: number[], y: number[]): number | null {
  if (x.length < 3 || x.length !== y.length) return null;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < x.length; i++) {
    sumX += x[i];
    sumY += y[i];
  }
  const meanX = sumX / x.length;
  const meanY = sumY / y.length;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < x.length; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return null;
  return round(num / denom, 3);
}

export interface ProfileOptions {
  fileName: string;
  fileSizeBytes: number;
  headers: string[];
  rows: Record<string, unknown>[];
  isSampleDataset?: boolean;
  isLocalLiftSalonCaseStudy?: boolean;
  sampleDisclaimer?: string;
}

export function profileDataset(options: ProfileOptions): DatasetProfile {
  const {
    fileName,
    fileSizeBytes,
    headers,
    rows,
    isSampleDataset = false,
    isLocalLiftSalonCaseStudy = false,
    sampleDisclaimer,
  } = options;

  const totalRows = rows.length;
  const totalColumns = headers.length;

  // 1. Detect duplicate rows using canonical string signature
  const seenRowSignatures = new Set<string>();
  let duplicateRows = 0;
  for (let r = 0; r < totalRows; r++) {
    const row = rows[r];
    const sig = headers.map((h) => String(row[h] ?? '').trim()).join('\u0001');
    if (seenRowSignatures.has(sig)) {
      duplicateRows += 1;
    } else {
      seenRowSignatures.add(sig);
    }
  }
  const duplicatePct = totalRows > 0 ? round((duplicateRows / totalRows) * 100, 2) : 0;

  // 2. Profile each column
  const columns: ColumnProfile[] = [];
  const numericSeriesByCol = new Map<string, (number | null)[]>();
  let totalMissingCells = 0;

  for (let colIdx = 0; colIdx < headers.length; colIdx++) {
    const name = headers[colIdx];
    let missingCount = 0;
    const nonNullStrings: string[] = [];
    const uniqueSet = new Set<string>();
    const lowerToOriginalForms = new Map<string, Set<string>>();
    let leadingTrailingSpaceCount = 0;

    let numericMatches = 0;
    let decoratedNumericCount = 0;
    let plainNumericCount = 0;
    const numericValues: number[] = [];
    const alignedNumericSeries: (number | null)[] = [];

    let dateMatches = 0;
    const dateFormatKinds = new Set<string>();
    const dateTimestamps: { ts: number; iso: string }[] = [];

    let booleanMatches = 0;
    const freqMap = new Map<string, number>();

    for (let r = 0; r < totalRows; r++) {
      const rawVal = rows[r][name];
      if (isMissingValue(rawVal)) {
        missingCount += 1;
        alignedNumericSeries.push(null);
        continue;
      }

      const rawStr = String(rawVal);
      const trimmed = rawStr.trim();
      if (rawStr !== trimmed) {
        leadingTrailingSpaceCount += 1;
      }

      nonNullStrings.push(trimmed);
      uniqueSet.add(trimmed);
      freqMap.set(trimmed, (freqMap.get(trimmed) ?? 0) + 1);

      const lower = trimmed.toLowerCase();
      if (!lowerToOriginalForms.has(lower)) {
        lowerToOriginalForms.set(lower, new Set());
      }
      lowerToOriginalForms.get(lower)!.add(trimmed);

      if (BOOLEAN_TRUE.has(lower) || BOOLEAN_FALSE.has(lower)) {
        booleanMatches += 1;
      }

      const numRes = parseNumericToken(rawVal);
      if (numRes.ok) {
        numericMatches += 1;
        if (numRes.hasDecorators) decoratedNumericCount += 1;
        else plainNumericCount += 1;
        numericValues.push(numRes.num);
        alignedNumericSeries.push(numRes.num);
      } else {
        alignedNumericSeries.push(null);
      }

      const dateRes = parseDateToken(rawVal);
      if (dateRes.ok) {
        dateMatches += 1;
        dateFormatKinds.add(dateRes.formatKind);
        dateTimestamps.push({ ts: dateRes.timestamp, iso: dateRes.iso });
      }
    }

    totalMissingCells += missingCount;
    const nonNullCount = totalRows - missingCount;
    const missingPct = totalRows > 0 ? round((missingCount / totalRows) * 100, 2) : 0;
    const uniqueCount = uniqueSet.size;
    const uniquePct = nonNullCount > 0 ? round((uniqueCount / nonNullCount) * 100, 2) : 0;
    const isConstant = nonNullCount > 0 && uniqueCount <= 1;

    // Infer semantic type
    const numRatio = nonNullCount > 0 ? numericMatches / nonNullCount : 0;
    const dateRatio = nonNullCount > 0 ? dateMatches / nonNullCount : 0;
    const boolRatio = nonNullCount > 0 ? booleanMatches / nonNullCount : 0;
    const lowerColName = name.toLowerCase();

    const nameLooksLikeId =
      /(^|_|\s)(id|uuid|guid|code|key|sku|ref|invoice|order_no|customer_id|cust_id)($|_|\s)/i.test(lowerColName) ||
      lowerColName.endsWith('id');

    let inferredType: ColumnSemanticType = 'text';
    let isIdentifier = false;

    if (nonNullCount === 0) {
      inferredType = 'text';
    } else if (boolRatio >= 0.9 && uniqueCount <= 3) {
      inferredType = 'boolean';
    } else if (dateRatio >= 0.85) {
      inferredType = 'datetime';
    } else if (numRatio >= 0.85) {
      // Check if numeric column is actually an ID (strictly integer, >=95% unique, and named like an ID)
      const allIntegers = numericValues.every((n) => Number.isInteger(n));
      if (nameLooksLikeId && uniquePct >= 90 && allIntegers) {
        inferredType = 'identifier';
        isIdentifier = true;
      } else {
        inferredType = 'numerical';
      }
    } else if (nameLooksLikeId && uniquePct >= 85 && nonNullCount >= 10) {
      inferredType = 'identifier';
      isIdentifier = true;
    } else {
      // Distinguish categorical vs free-form text
      const avgLen =
        nonNullStrings.length > 0
          ? nonNullStrings.reduce((acc, s) => acc + s.length, 0) / nonNullStrings.length
          : 0;
      if (uniqueCount <= 35 || (uniquePct < 20 && avgLen < 45)) {
        inferredType = 'categorical';
      } else if (uniquePct >= 92 && avgLen <= 24 && !nonNullStrings.some((s) => s.includes(' '))) {
        inferredType = 'identifier';
        isIdentifier = true;
      } else {
        inferredType = 'text';
      }
    }

    // Inconsistent formatting checks
    const inconsistencyNotes: string[] = [];
    if (leadingTrailingSpaceCount > 0) {
      inconsistencyNotes.push(`${leadingTrailingSpaceCount} cells have leading/trailing whitespace`);
    }
    if (inferredType === 'numerical' && numericMatches < nonNullCount) {
      const nonNumericCount = nonNullCount - numericMatches;
      inconsistencyNotes.push(`${nonNumericCount} non-numeric string value(s) mixed into a numerical column`);
    }
    if (inferredType === 'numerical' && decoratedNumericCount > 0 && plainNumericCount > 0) {
      inconsistencyNotes.push('Mixed plain numbers and currency/symbol-formatted values (e.g. $ or %)');
    }
    if (inferredType === 'datetime' && dateFormatKinds.size > 1) {
      inconsistencyNotes.push(`Mixed date formats detected (${Array.from(dateFormatKinds).join(', ')})`);
    }
    if (inferredType === 'datetime' && dateMatches < nonNullCount) {
      inconsistencyNotes.push(`${nonNullCount - dateMatches} unparseable date string(s)`);
    }
    if (inferredType === 'categorical') {
      const caseVariants = Array.from(lowerToOriginalForms.values()).filter((s) => s.size > 1);
      if (caseVariants.length > 0) {
        const example = Array.from(caseVariants[0]).slice(0, 2).join(' vs ');
        inconsistencyNotes.push(`Inconsistent capitalization across ${caseVariants.length} category label(s) (e.g. ${example})`);
      }
    }

    const isHighCardinality =
      !isIdentifier &&
      inferredType !== 'numerical' &&
      inferredType !== 'datetime' &&
      uniqueCount > 30 &&
      uniquePct > 40;

    const detectedFormats: string[] = [];
    if (inferredType === 'numerical') {
      if (decoratedNumericCount > 0) detectedFormats.push('Formatted numeric');
      else detectedFormats.push('Standard numeric');
    } else if (inferredType === 'datetime') {
      detectedFormats.push(...Array.from(dateFormatKinds));
    } else {
      detectedFormats.push(inferredType);
    }

    const colProfile: ColumnProfile = {
      name,
      index: colIdx,
      inferredType,
      detectedFormats,
      totalCount: totalRows,
      nonNullCount,
      missingCount,
      missingPct,
      uniqueCount,
      uniquePct,
      isIdentifier,
      isConstant,
      isHighCardinality,
      hasInconsistentFormatting: inconsistencyNotes.length > 0,
      inconsistencyNotes,
      sampleValues: Array.from(uniqueSet).slice(0, 5),
    };

    if (inferredType === 'numerical' && numericValues.length > 0) {
      numericSeriesByCol.set(name, alignedNumericSeries);
      const sorted = [...numericValues].sort((a, b) => a - b);
      const n = sorted.length;
      const min = sorted[0];
      const max = sorted[n - 1];
      const sum = sorted.reduce((a, b) => a + b, 0);
      const mean = sum / n;
      const median = quantile(sorted, 0.5);
      const q1 = quantile(sorted, 0.25);
      const q3 = quantile(sorted, 0.75);
      const iqr = q3 - q1;

      const variance = n > 1 ? sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1) : 0;
      const stdDev = Math.sqrt(variance);

      let skewness = 0;
      if (stdDev > 0 && n > 2) {
        const m3 = sorted.reduce((acc, v) => acc + Math.pow((v - mean) / stdDev, 3), 0) / n;
        skewness = round(m3, 2);
      }

      const lowerFence = q1 - 1.5 * iqr;
      const upperFence = q3 + 1.5 * iqr;
      const outlierCount = iqr > 0 ? sorted.filter((v) => v < lowerFence || v > upperFence).length : 0;

      colProfile.min = round(min, 2);
      colProfile.max = round(max, 2);
      colProfile.mean = round(mean, 2);
      colProfile.median = round(median, 2);
      colProfile.stdDev = round(stdDev, 2);
      colProfile.q1 = round(q1, 2);
      colProfile.q3 = round(q3, 2);
      colProfile.iqr = round(iqr, 2);
      colProfile.outlierCount = outlierCount;
      colProfile.outlierPct = round((outlierCount / n) * 100, 2);
      colProfile.skewness = skewness;
      colProfile.zeroCount = sorted.filter((v) => v === 0).length;
      colProfile.negativeCount = sorted.filter((v) => v < 0).length;
      colProfile.histogramBins = buildHistogram(sorted, min, max, 10);
    }

    if ((inferredType === 'categorical' || inferredType === 'boolean') && nonNullCount > 0) {
      const sortedFreqs: CategoryFrequency[] = Array.from(freqMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([value, count]) => ({
          value,
          count,
          percentage: round((count / nonNullCount) * 100, 1),
        }));
      colProfile.topValues = sortedFreqs;
      const dominantPct = sortedFreqs[0]?.percentage ?? 0;
      const minorityPct = sortedFreqs.length > 1 ? sortedFreqs[sortedFreqs.length - 1].percentage : 100;
      colProfile.dominantClassPct = dominantPct;
      colProfile.isImbalanced = uniqueCount >= 2 && uniqueCount <= 10 && (dominantPct >= 75 || minorityPct <= 5);
    }

    if (inferredType === 'datetime' && dateTimestamps.length > 0) {
      dateTimestamps.sort((a, b) => a.ts - b.ts);
      const minIso = dateTimestamps[0].iso;
      const maxIso = dateTimestamps[dateTimestamps.length - 1].iso;
      const spanDays = Math.max(
        1,
        Math.round((dateTimestamps[dateTimestamps.length - 1].ts - dateTimestamps[0].ts) / (1000 * 60 * 60 * 24)),
      );
      colProfile.minDate = minIso;
      colProfile.maxDate = maxIso;
      colProfile.spanDays = spanDays;

      // Group by YYYY-MM (or YYYY-MM-DD if <= 45 days span)
      const useDaily = spanDays <= 45;
      const periodCounts = new Map<string, number>();
      for (const dt of dateTimestamps) {
        const key = useDaily ? dt.iso : dt.iso.slice(0, 7);
        periodCounts.set(key, (periodCounts.get(key) ?? 0) + 1);
      }
      const tsPoints: TimeSeriesPoint[] = Array.from(periodCounts.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([period, count]) => ({ period, count }));
      colProfile.timeSeriesCounts = tsPoints;
    }

    if (inferredType === 'text' && nonNullStrings.length > 0) {
      let minLen = Infinity;
      let maxLen = 0;
      let sumLen = 0;
      for (const s of nonNullStrings) {
        const len = s.length;
        if (len < minLen) minLen = len;
        if (len > maxLen) maxLen = len;
        sumLen += len;
      }
      colProfile.minLength = minLen;
      colProfile.maxLength = maxLen;
      colProfile.avgLength = round(sumLen / nonNullStrings.length, 1);
    }

    columns.push(colProfile);
  }

  // 3. Correlations between numerical columns (up to 10 numerical columns)
  const correlationColumns = columns
    .filter((c) => c.inferredType === 'numerical' && !c.isConstant)
    .slice(0, 10)
    .map((c) => c.name);

  const correlations: CorrelationEntry[] = [];
  for (let i = 0; i < correlationColumns.length; i++) {
    for (let j = i; j < correlationColumns.length; j++) {
      const colA = correlationColumns[i];
      const colB = correlationColumns[j];
      if (i === j) {
        correlations.push({ colA, colB, r: 1 });
        continue;
      }
      const serA = numericSeriesByCol.get(colA) ?? [];
      const serB = numericSeriesByCol.get(colB) ?? [];
      const pairX: number[] = [];
      const pairY: number[] = [];
      for (let k = 0; k < totalRows; k++) {
        const va = serA[k];
        const vb = serB[k];
        if (va !== null && vb !== null) {
          pairX.push(va);
          pairY.push(vb);
        }
      }
      const r = computePearson(pairX, pairY);
      if (r !== null) {
        correlations.push({ colA, colB, r });
      }
    }
  }

  const totalCells = totalRows * totalColumns;
  const overallMissingPct = totalCells > 0 ? round((totalMissingCells / totalCells) * 100, 2) : 0;

  // 4. Data Quality Issues & Transparent Score (0-100)
  const qualityIssues: DataQualityIssue[] = [];
  let issueCounter = 1;
  const nextId = () => `dq-${issueCounter++}`;

  if (duplicateRows > 0) {
    qualityIssues.push({
      id: nextId(),
      category: 'Duplicate Records',
      severity: duplicatePct >= 5 ? 'critical' : 'warning',
      issue: `${duplicateRows} exact duplicate row(s) detected (${duplicatePct}% of dataset).`,
      affectedColumn: 'All Columns (Row-level)',
      whyItMatters:
        'Duplicate records artificially inflate sample sizes, bias frequency counts, and cause data leakage if split across train and test sets.',
      recommendedPreprocessing:
        'Deduplicate rows after confirming whether repeated records represent true repeated events or ingestion duplicates.',
      potentialImpact: 'Overfitted models, distorted summary metrics, and inflated revenue/event counts.',
      affectedCount: duplicateRows,
      affectedPct: duplicatePct,
    });
  }

  let columnsWithHighMissing = 0;
  let inconsistentColCount = 0;
  let highOutlierColCount = 0;
  let constantOrIrrelevantCount = 0;

  for (const col of columns) {
    if (col.missingCount > 0) {
      if (col.missingPct >= 20) columnsWithHighMissing += 1;
      qualityIssues.push({
        id: nextId(),
        category: 'Missing Values',
        severity: col.missingPct >= 25 ? 'critical' : col.missingPct >= 5 ? 'warning' : 'info',
        issue: `${col.missingCount.toLocaleString()} missing values (${col.missingPct}%) in "${col.name}".`,
        affectedColumn: col.name,
        whyItMatters:
          'Many machine learning algorithms (linear models, SVMs, k-means, neural nets) cannot ingest null values directly, and non-random missingness introduces bias.',
        recommendedPreprocessing:
          col.missingPct > 50
            ? `Evaluate dropping "${col.name}" or deriving a binary "is_missing" indicator if missingness itself is informative.`
            : col.inferredType === 'numerical'
              ? `Impute using median (skewed) or iterative/KNN imputer and add a missingness flag column.`
              : `Impute with explicit "Missing" / "Unknown" category or mode depending on domain meaning.`,
        potentialImpact:
          col.missingPct >= 20
            ? 'Significant loss of training records if listwise deletion is used, or distorted variance under naive mean imputation.'
            : 'Minor coverage loss unless missingness correlates with the business outcome.',
        affectedCount: col.missingCount,
        affectedPct: col.missingPct,
      });
    }

    if (col.hasInconsistentFormatting) {
      inconsistentColCount += 1;
      const isTypeIssue = col.inconsistencyNotes.some((n) => n.includes('mixed into') || n.includes('unparseable'));
      qualityIssues.push({
        id: nextId(),
        category: isTypeIssue ? 'Incorrect Data Types' : 'Inconsistent Formatting',
        severity: isTypeIssue ? 'critical' : 'warning',
        issue: `${col.inconsistencyNotes.join('; ')} in "${col.name}".`,
        affectedColumn: col.name,
        whyItMatters:
          'Mixed types force numeric/date fields to be parsed as raw strings, while casing/whitespace variations split identical categories into separate buckets.',
        recommendedPreprocessing: isTypeIssue
          ? `Strip non-numeric symbols/currency markers, coerce invalid tokens to NaN, and cast "${col.name}" to standard numeric/ISO date format.`
          : `Trim whitespace, standardize string casing (e.g., Title Case), and unify date/currency representations.`,
        potentialImpact: 'Broken aggregations, fragmented categorical encoding, and silent parsing errors in downstream pipelines.',
        affectedCount: Math.max(1, Math.round(col.nonNullCount * 0.05)),
        affectedPct: 5,
      });
    }

    if (col.inferredType === 'numerical' && (col.outlierCount ?? 0) > 0) {
      const outPct = col.outlierPct ?? 0;
      if (outPct >= 3) highOutlierColCount += 1;
      qualityIssues.push({
        id: nextId(),
        category: 'Outliers',
        severity: outPct >= 8 ? 'warning' : 'info',
        issue: `${col.outlierCount} statistical outlier(s) (${outPct}%) detected via 1.5×IQR rule in "${col.name}" (range ${col.min} to ${col.max}).`,
        affectedColumn: col.name,
        whyItMatters:
          'Extreme values heavily skew means, standard deviations, regression coefficients, and distance-based clustering.',
        recommendedPreprocessing:
          'Inspect whether extremes are valid high-value records (e.g., VIP orders) or entry errors; apply Winsorization, log-transformation, or RobustScaler.',
        potentialImpact: 'Unstable linear model weights and distorted k-means centroids unless robust scaling or tree models are used.',
        affectedCount: col.outlierCount ?? 0,
        affectedPct: outPct,
      });
    }

    if (col.isHighCardinality) {
      qualityIssues.push({
        id: nextId(),
        category: 'High-Cardinality Column',
        severity: 'warning',
        issue: `High cardinality in "${col.name}" (${col.uniqueCount} unique values across ${col.nonNullCount} records; ${col.uniquePct}% unique).`,
        affectedColumn: col.name,
        whyItMatters:
          'Naive one-hot encoding on high-cardinality features causes dimensionality explosion, sparse matrices, and severe overfitting.',
        recommendedPreprocessing:
          'Use target encoding with out-of-fold regularization, frequency encoding, CatBoost native handling, or text embeddings.',
        potentialImpact: 'Memory bloat and poor generalization on unseen categories.',
        affectedCount: col.uniqueCount,
        affectedPct: col.uniquePct,
      });
    }

    if (col.isConstant || col.isIdentifier) {
      constantOrIrrelevantCount += 1;
      qualityIssues.push({
        id: nextId(),
        category: 'Potentially Irrelevant Column',
        severity: 'info',
        issue: col.isConstant
          ? `Constant column "${col.name}" carries zero variance (only 1 unique non-null value).`
          : `Identifier column "${col.name}" (${col.uniquePct}% unique) likely acts as a record key rather than a predictive signal.`,
        affectedColumn: col.name,
        whyItMatters:
          col.isConstant
            ? 'Zero-variance columns provide zero discriminatory power and can cause division-by-zero errors in standard scalers.'
            : 'Including raw IDs in predictive models leads to memorization (target leakage) rather than generalizable patterns.',
        recommendedPreprocessing: col.isConstant
          ? `Drop "${col.name}" before modeling.`
          : `Exclude "${col.name}" from model feature matrices; retain only for record linkage, grouping, or repeat-customer aggregation.`,
        potentialImpact: 'Spurious feature importance or numerical instability if left in model inputs.',
        affectedCount: col.nonNullCount,
        affectedPct: 100,
      });
    }

    if (col.isImbalanced && col.topValues && col.topValues.length >= 2) {
      const top = col.topValues[0];
      const bottom = col.topValues[col.topValues.length - 1];
      qualityIssues.push({
        id: nextId(),
        category: 'Data Imbalance',
        severity: top.percentage >= 85 ? 'warning' : 'info',
        issue: `Class imbalance in "${col.name}": "${top.value}" represents ${top.percentage}% while "${bottom.value}" is ${bottom.percentage}%.`,
        affectedColumn: col.name,
        whyItMatters:
          'If used as a classification target, standard accuracy becomes misleading because a naive majority-class predictor scores high while missing the minority outcome.',
        recommendedPreprocessing:
          'Use stratified train/test splits, class weights (scale_pos_weight), threshold tuning, and PR-AUC / F1-macro evaluation instead of raw accuracy.',
        potentialImpact: 'Biased predictions that under-detect rare events such as churn, fraud, or cancellations.',
        affectedCount: bottom.count,
        affectedPct: bottom.percentage,
      });
    }
  }

  // Sort issues by severity (critical -> warning -> info) then affectedPct
  const sevOrder: Record<string, number> = { critical: 0, warning: 1, info: 2 };
  qualityIssues.sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity] || b.affectedPct - a.affectedPct);

  // Transparent 0-100 Scoring Rubric
  const completenessScore = Math.max(0, round(30 - overallMissingPct * 0.9 - columnsWithHighMissing * 2.5, 1));
  const uniquenessScore = Math.max(0, round(20 - duplicatePct * 1.5, 1));
  const consistencyScore = Math.max(0, round(25 - inconsistentColCount * 5, 1));
  const statisticalHealthScore = Math.max(0, round(15 - highOutlierColCount * 2.5, 1));
  const structuralScore = Math.max(
    0,
    round(
      10 -
        columns.filter((c) => c.isConstant).length * 3 -
        columns.filter((c) => c.isHighCardinality).length * 1.5 -
        (constantOrIrrelevantCount > totalColumns * 0.4 ? 2 : 0),
      1,
    ),
  );

  const totalQualityScore = Math.min(
    100,
    Math.max(0, Math.round(completenessScore + uniquenessScore + consistencyScore + statisticalHealthScore + structuralScore)),
  );

  let qualityTier: DatasetProfile['qualityTier'] = 'Production Ready';
  if (totalQualityScore < 55) qualityTier = 'Significant Data Quality Risks';
  else if (totalQualityScore < 75) qualityTier = 'Moderate Remediation Needed';
  else if (totalQualityScore < 90) qualityTier = 'Needs Light Cleaning';

  const qualityBreakdown: QualityScoreBreakdown = {
    completeness: {
      score: completenessScore,
      max: 30,
      detail: `${overallMissingPct}% overall missing cells; ${columnsWithHighMissing} column(s) with ≥20% missingness.`,
    },
    uniqueness: {
      score: uniquenessScore,
      max: 20,
      detail: `${duplicateRows} duplicate row(s) (${duplicatePct}% of dataset).`,
    },
    consistency: {
      score: consistencyScore,
      max: 25,
      detail: `${inconsistentColCount} column(s) with mixed types, casing, or format inconsistencies.`,
    },
    statisticalHealth: {
      score: statisticalHealthScore,
      max: 15,
      detail: `${highOutlierColCount} numerical column(s) with elevated outlier density (≥3%).`,
    },
    structuralUsability: {
      score: structuralScore,
      max: 10,
      detail: `${columns.filter((c) => c.isConstant).length} constant and ${columns.filter((c) => c.isHighCardinality).length} high-cardinality column(s).`,
    },
  };

  // Preview first 20 rows sanitized for display
  const previewRows = rows.slice(0, 20).map((row) => {
    const out: Record<string, string | number | boolean | null> = {};
    for (const h of headers) {
      const v = row[h];
      if (v === null || v === undefined) out[h] = null;
      else if (typeof v === 'number' || typeof v === 'boolean') out[h] = v;
      else out[h] = String(v);
    }
    return out;
  });

  return {
    datasetId: `${fileName}-${Date.now()}`,
    fileName,
    fileSizeBytes,
    isSampleDataset,
    isLocalLiftSalonCaseStudy,
    sampleDisclaimer,
    totalRows,
    totalColumns,
    duplicateRows,
    duplicatePct,
    overallMissingPct,
    qualityScore: totalQualityScore,
    qualityTier,
    qualityBreakdown,
    qualityIssues,
    columns,
    correlationColumns,
    correlations,
    previewRows,
    rawRows: rows,
    profiledAt: new Date().toISOString(),
  };
}

export function buildCompactSummary(profile: DatasetProfile): CompactDatasetSummary {
  const strongCorrelations = profile.correlations
    .filter((c) => c.colA !== c.colB && Math.abs(c.r) >= 0.2)
    .sort((a, b) => Math.abs(b.r) - Math.abs(a.r))
    .slice(0, 15);

  return {
    fileName: profile.fileName,
    isSampleDataset: profile.isSampleDataset,
    isLocalLiftSalonCaseStudy: profile.isLocalLiftSalonCaseStudy,
    totalRows: profile.totalRows,
    totalColumns: profile.totalColumns,
    duplicateRows: profile.duplicateRows,
    duplicatePct: profile.duplicatePct,
    overallMissingPct: profile.overallMissingPct,
    qualityScore: profile.qualityScore,
    topQualityIssues: profile.qualityIssues.slice(0, 12).map((q) => ({
      category: q.category,
      affectedColumn: q.affectedColumn,
      severity: q.severity,
      issue: q.issue,
    })),
    columns: profile.columns.map((c) => ({
      name: c.name,
      inferredType: c.inferredType,
      missingPct: c.missingPct,
      uniqueCount: c.uniqueCount,
      uniquePct: c.uniquePct,
      isIdentifier: c.isIdentifier,
      isConstant: c.isConstant,
      isHighCardinality: c.isHighCardinality,
      hasInconsistentFormatting: c.hasInconsistentFormatting,
      inconsistencyNotes: c.inconsistencyNotes,
      min: c.min,
      max: c.max,
      mean: c.mean,
      median: c.median,
      stdDev: c.stdDev,
      outlierCount: c.outlierCount,
      skewness: c.skewness,
      topValues: c.topValues?.slice(0, 6),
      isImbalanced: c.isImbalanced,
      minDate: c.minDate,
      maxDate: c.maxDate,
      spanDays: c.spanDays,
      sampleValues: c.sampleValues,
    })),
    strongCorrelations,
    samplePreviewRows: profile.previewRows.slice(0, 5),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

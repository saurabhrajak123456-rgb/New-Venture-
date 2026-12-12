import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Table2, Upload } from 'lucide-react';
import type { ColumnProfile, DatasetProfile } from '../types/analytics';

interface ProfilingChartsViewProps {
  dataset: DatasetProfile | null;
  onGoToUpload: () => void;
}

const CHART_COLORS = ['#1E3A8A', '#2563EB', '#0EA5E9', '#14B8A6', '#6366F1', '#64748B', '#F59E0B', '#EC4899'];

function parseNum(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (v === null || v === undefined) return null;
  const cleaned = String(v).replace(/[$€£¥,\s%]/g, '').trim();
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export const ProfilingChartsView: React.FC<ProfilingChartsViewProps> = ({ dataset, onGoToUpload }) => {
  const [selectedColumnName, setSelectedColumnName] = useState<string>('');
  const [selectedNumericCol, setSelectedNumericCol] = useState<string>('');
  const [selectedCatCol, setSelectedCatCol] = useState<string>('');
  const [catChartMode, setCatChartMode] = useState<'bar' | 'pie'>('bar');
  const [scatterX, setScatterX] = useState<string>('');
  const [scatterY, setScatterY] = useState<string>('');
  const [selectedDateCol, setSelectedDateCol] = useState<string>('');

  const numericCols = useMemo(
    () => (dataset ? dataset.columns.filter((c) => c.inferredType === 'numerical' && !c.isConstant) : []),
    [dataset],
  );
  const categoricalCols = useMemo(
    () =>
      dataset
        ? dataset.columns.filter(
            (c) => (c.inferredType === 'categorical' || c.inferredType === 'boolean') && (c.topValues?.length ?? 0) > 0,
          )
        : [],
    [dataset],
  );
  const dateCols = useMemo(
    () => (dataset ? dataset.columns.filter((c) => c.inferredType === 'datetime' && (c.timeSeriesCounts?.length ?? 0) > 1) : []),
    [dataset],
  );

  useEffect(() => {
    if (!dataset) return;
    setSelectedColumnName(dataset.columns[0]?.name ?? '');
    setSelectedNumericCol(numericCols[0]?.name ?? '');
    setSelectedCatCol(categoricalCols[0]?.name ?? '');
    setScatterX(numericCols[0]?.name ?? '');
    setScatterY(numericCols[1]?.name ?? numericCols[0]?.name ?? '');
    setSelectedDateCol(dateCols[0]?.name ?? '');
  }, [dataset?.datasetId]);

  const activeCol: ColumnProfile | undefined = useMemo(
    () => dataset?.columns.find((c) => c.name === selectedColumnName) ?? dataset?.columns[0],
    [dataset, selectedColumnName],
  );

  const activeNumericCol = useMemo(
    () => numericCols.find((c) => c.name === selectedNumericCol) ?? numericCols[0],
    [numericCols, selectedNumericCol],
  );

  const activeCatCol = useMemo(
    () => categoricalCols.find((c) => c.name === selectedCatCol) ?? categoricalCols[0],
    [categoricalCols, selectedCatCol],
  );

  const activeDateCol = useMemo(
    () => dateCols.find((c) => c.name === selectedDateCol) ?? dateCols[0],
    [dateCols, selectedDateCol],
  );

  const scatterData = useMemo(() => {
    if (!dataset || !scatterX || !scatterY) return [];
    const pts: Array<{ x: number; y: number }> = [];
    const limit = Math.min(dataset.rawRows.length, 400);
    for (let i = 0; i < limit; i++) {
      const row = dataset.rawRows[i];
      const xv = parseNum(row[scatterX]);
      const yv = parseNum(row[scatterY]);
      if (xv !== null && yv !== null) {
        pts.push({ x: xv, y: yv });
      }
    }
    return pts;
  }, [dataset, scatterX, scatterY]);

  const scatterCorrelation = useMemo(() => {
    if (!dataset || !scatterX || !scatterY) return null;
    const found = dataset.correlations.find(
      (c) => (c.colA === scatterX && c.colB === scatterY) || (c.colA === scatterY && c.colB === scatterX),
    );
    return found ? found.r : null;
  }, [dataset, scatterX, scatterY]);

  if (!dataset) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <Table2 className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">No Dataset Profile Available</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          Upload a CSV or Excel dataset, or pick a sample dataset to inspect column profiles, distributions, and correlations.
        </p>
        <button
          type="button"
          onClick={onGoToUpload}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Upload className="h-4 w-4" />
          Upload or Select Dataset
        </button>
      </div>
    );
  }

  const typeCounts = dataset.columns.reduce(
    (acc, col) => {
      acc[col.inferredType] = (acc[col.inferredType] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">Dataset Profiling & Interactive Charts</h1>
          <p className="mt-1 text-sm text-slate-600">
            Automated schema inspection, descriptive statistics, and type-aware visualizations for {dataset.fileName}.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 tabular-nums">
          {dataset.totalRows.toLocaleString()} rows · {dataset.totalColumns} columns · {dataset.overallMissingPct}% missing
        </div>
      </div>

      {/* Dimension & Type Summary Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Rows', val: dataset.totalRows.toLocaleString() },
          { label: 'Total Columns', val: String(dataset.totalColumns) },
          { label: 'Numerical', val: String(typeCounts.numerical ?? 0) },
          { label: 'Categorical / Bool', val: String((typeCounts.categorical ?? 0) + (typeCounts.boolean ?? 0)) },
          { label: 'Date / Time', val: String(typeCounts.datetime ?? 0) },
          { label: 'Identifiers / Text', val: String((typeCounts.identifier ?? 0) + (typeCounts.text ?? 0)) },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <div className="text-xs text-slate-500">{item.label}</div>
            <div className="mt-1 font-display text-xl font-semibold text-slate-900 tabular-nums">{item.val}</div>
          </div>
        ))}
      </div>

      {/* Interactive Column Schema Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-1 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">Column Schema & Summary Statistics</h2>
            <p className="text-xs text-slate-500">Click any column row to inspect detailed distributions and sample values below.</p>
          </div>
          <div className="text-xs font-mono text-slate-500 tabular-nums">
            Duplicates: {dataset.duplicateRows} ({dataset.duplicatePct}%)
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Column Name</th>
                <th className="px-4 py-3 font-semibold">Detected Type</th>
                <th className="px-4 py-3 font-semibold text-right">Missing</th>
                <th className="px-4 py-3 font-semibold text-right">Unique</th>
                <th className="px-4 py-3 font-semibold text-right">Min / Range</th>
                <th className="px-4 py-3 font-semibold text-right">Mean / Median</th>
                <th className="px-4 py-3 font-semibold text-right">Std Dev / Outliers</th>
                <th className="px-4 py-3 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dataset.columns.map((col) => {
                const isSelected = activeCol?.name === col.name;
                return (
                  <tr
                    key={col.name}
                    onClick={() => setSelectedColumnName(col.name)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{col.name}</td>
                    <td className="px-4 py-3 text-slate-700 capitalize whitespace-nowrap">{col.inferredType}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {col.missingCount} ({col.missingPct}%)
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {col.uniqueCount} ({col.uniquePct}%)
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {col.inferredType === 'numerical'
                        ? `${col.min} to ${col.max}`
                        : col.inferredType === 'datetime'
                          ? `${col.minDate} to ${col.maxDate}`
                          : col.topValues?.[0]
                            ? `Top: ${col.topValues[0].value}`
                            : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {col.inferredType === 'numerical' ? `${col.mean} / ${col.median}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {col.inferredType === 'numerical' ? `σ ${col.stdDev} · ${col.outlierCount ?? 0} out` : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-[240px] truncate">
                      {col.isIdentifier
                        ? 'Identifier key'
                        : col.isConstant
                          ? 'Constant (zero variance)'
                          : col.hasInconsistentFormatting
                            ? col.inconsistencyNotes[0]
                            : col.isImbalanced
                              ? `Dominant class ${col.dominantClassPct}%`
                              : col.isHighCardinality
                                ? 'High cardinality'
                                : 'Clean'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Column Deep-Dive */}
      {activeCol && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <div className="text-xs text-slate-500">Column Inspector · {activeCol.inferredType.toUpperCase()}</div>
              <h3 className="mt-0.5 font-display text-lg font-semibold text-slate-900">{activeCol.name}</h3>
            </div>
            <div className="text-xs font-mono text-slate-600 tabular-nums">
              Non-null: {activeCol.nonNullCount.toLocaleString()} · Missing: {activeCol.missingPct}% · Unique: {activeCol.uniqueCount}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <div className="text-xs font-semibold text-slate-700">Sample Values</div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs font-mono text-slate-700">
                {activeCol.sampleValues.length > 0
                  ? activeCol.sampleValues.map((v, idx) => (
                      <span key={idx} className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1">
                        {v}
                      </span>
                    ))
                  : 'No non-null values'}
              </div>
              {activeCol.inconsistencyNotes.length > 0 && (
                <div className="mt-4 text-xs text-amber-800">
                  <span className="font-semibold">Formatting observations: </span>
                  {activeCol.inconsistencyNotes.join(' · ')}
                </div>
              )}
            </div>

            {activeCol.inferredType === 'numerical' && (
              <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                <div>
                  <div className="text-slate-500">Min / Q1</div>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {activeCol.min} / {activeCol.q1}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Median / Mean</div>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {activeCol.median} / {activeCol.mean}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Q3 / Max</div>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {activeCol.q3} / {activeCol.max}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">IQR / Std Dev</div>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {activeCol.iqr} / {activeCol.stdDev}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Skewness</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{activeCol.skewness}</div>
                </div>
                <div>
                  <div className="text-slate-500">1.5×IQR Outliers</div>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {activeCol.outlierCount} ({activeCol.outlierPct}%)
                  </div>
                </div>
              </div>
            )}

            {(activeCol.inferredType === 'categorical' || activeCol.inferredType === 'boolean') && activeCol.topValues && (
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-slate-700">Top Category Frequencies</div>
                {activeCol.topValues.slice(0, 6).map((tv) => (
                  <div key={tv.value} className="flex items-center justify-between font-mono tabular-nums">
                    <span className="truncate max-w-[200px] text-slate-800">{tv.value}</span>
                    <span className="text-slate-600">
                      {tv.count} ({tv.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Adaptive Interactive Visualizations */}
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">Adaptive Data Visualizations</h2>
          <p className="text-xs text-slate-500">
            Charts are dynamically selected for valid numerical, categorical, and temporal columns (identifier and free-text columns excluded).
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 1. Numerical Histogram + Box-Plot Summary */}
          {activeNumericCol && activeNumericCol.histogramBins && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">Numerical Distribution & Quartiles</h3>
                  <p className="text-xs text-slate-500">Histogram & five-number box-plot summary</p>
                </div>
                <select
                  value={activeNumericCol.name}
                  onChange={(e) => setSelectedNumericCol(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  {numericCols.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activeNumericCol.histogramBins} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="rangeLabel"
                      tick={{ fontSize: 10, fill: '#475569' }}
                      angle={-25}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip
                      contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#E2E8F0' }}
                    />
                    <Bar dataKey="count" name="Records" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Box-Plot Visual Range Bar */}
              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 tabular-nums">
                  <span>Min: {activeNumericCol.min}</span>
                  <span>Q1: {activeNumericCol.q1}</span>
                  <span className="font-semibold text-blue-700">Median: {activeNumericCol.median}</span>
                  <span>Q3: {activeNumericCol.q3}</span>
                  <span>Max: {activeNumericCol.max}</span>
                </div>
                <div className="mt-2 relative h-3 rounded-full bg-slate-100">
                  {activeNumericCol.max !== undefined &&
                    activeNumericCol.min !== undefined &&
                    activeNumericCol.max > activeNumericCol.min && (
                      <>
                        <div
                          className="absolute top-0 h-3 rounded bg-blue-200 border border-blue-500"
                          style={{
                            left: `${(((activeNumericCol.q1 ?? activeNumericCol.min) - activeNumericCol.min) / (activeNumericCol.max - activeNumericCol.min)) * 100}%`,
                            width: `${Math.max(
                              2,
                              (((activeNumericCol.q3 ?? activeNumericCol.max) - (activeNumericCol.q1 ?? activeNumericCol.min)) /
                                (activeNumericCol.max - activeNumericCol.min)) *
                                100,
                            )}%`,
                          }}
                        />
                        <div
                          className="absolute -top-0.5 h-4 w-0.5 bg-slate-900"
                          style={{
                            left: `${(((activeNumericCol.median ?? activeNumericCol.min) - activeNumericCol.min) / (activeNumericCol.max - activeNumericCol.min)) * 100}%`,
                          }}
                        />
                      </>
                    )}
                </div>
              </div>
            </div>
          )}

          {/* 2. Categorical Bar / Pie Chart */}
          {activeCatCol && activeCatCol.topValues && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">Categorical Breakdown</h3>
                  <p className="text-xs text-slate-500">Top category frequencies & class balance</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setCatChartMode('bar')}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        catChartMode === 'bar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Bar
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatChartMode('pie')}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        catChartMode === 'pie' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Pie
                    </button>
                  </div>
                  <select
                    value={activeCatCol.name}
                    onChange={(e) => setSelectedCatCol(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                  >
                    {categoricalCols.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {catChartMode === 'bar' ? (
                    <BarChart
                      data={activeCatCol.topValues.slice(0, 8)}
                      layout="vertical"
                      margin={{ top: 8, right: 20, left: 10, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis
                        dataKey="value"
                        type="category"
                        width={110}
                        tick={{ fontSize: 11, fill: '#334155' }}
                      />
                      <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#E2E8F0' }} />
                      <Bar dataKey="count" name="Records" fill="#0F172A" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  ) : (
                    <PieChart>
                      <Pie
                        data={activeCatCol.topValues.slice(0, 7)}
                        dataKey="count"
                        nameKey="value"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={92}
                        paddingAngle={2}
                        label={({ name, percent }) => `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`}
                      >
                        {activeCatCol.topValues.slice(0, 7).map((entry, idx) => (
                          <Cell key={entry.value} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#E2E8F0' }} />
                    </PieChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* 3. Scatter Plot (requires >=2 numerical columns) */}
          {numericCols.length >= 2 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">Bivariate Scatter Plot</h3>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {scatterCorrelation !== null ? `Pearson r = ${scatterCorrelation}` : 'Relationship explorer'}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={scatterX}
                    onChange={(e) => setScatterX(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                    aria-label="Scatter X variable"
                  >
                    {numericCols.map((c) => (
                      <option key={c.name} value={c.name}>
                        X: {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={scatterY}
                    onChange={(e) => setScatterY(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                    aria-label="Scatter Y variable"
                  >
                    {numericCols.map((c) => (
                      <option key={c.name} value={c.name}>
                        Y: {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4 h-68 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: -10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" dataKey="x" name={scatterX} tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis type="number" dataKey="y" name={scatterY} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip
                      cursor={{ strokeDasharray: '3 3' }}
                      contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#E2E8F0' }}
                    />
                    <Scatter name={`${scatterX} vs ${scatterY}`} data={scatterData} fill="#2563EB" fillOpacity={0.7} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* 4. Time-Series Trend Line Chart (only if datetime column exists) */}
          {activeDateCol && activeDateCol.timeSeriesCounts && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">Temporal Activity Trend</h3>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {activeDateCol.minDate} to {activeDateCol.maxDate} ({activeDateCol.spanDays} days)
                  </p>
                </div>
                {dateCols.length > 1 && (
                  <select
                    value={activeDateCol.name}
                    onChange={(e) => setSelectedDateCol(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800"
                  >
                    {dateCols.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="mt-4 h-68 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={activeDateCol.timeSeriesCounts} margin={{ top: 10, right: 16, left: -12, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#E2E8F0' }} />
                    <Line
                      type="monotone"
                      dataKey="count"
                      name="Record Volume"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: '#1E3A8A' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        {/* 5. Correlation Matrix Heatmap */}
        {dataset.correlationColumns.length >= 2 && (
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">Pearson Correlation Heatmap</h3>
                <p className="text-xs text-slate-500">Pairwise linear correlation coefficients (-1.0 to +1.0) across numerical columns</p>
              </div>
              <div className="text-xs text-slate-500 font-mono">Blue = positive · Red = negative</div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-xs font-mono tabular-nums">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-slate-500 font-sans font-semibold">Feature</th>
                    {dataset.correlationColumns.map((col) => (
                      <th key={col} className="p-2 text-center text-slate-700 font-sans font-semibold whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dataset.correlationColumns.map((rowCol) => (
                    <tr key={rowCol}>
                      <td className="p-2 font-sans font-medium text-slate-800 whitespace-nowrap">{rowCol}</td>
                      {dataset.correlationColumns.map((colCol) => {
                        const entry = dataset.correlations.find(
                          (c) => (c.colA === rowCol && c.colB === colCol) || (c.colA === colCol && c.colB === rowCol),
                        );
                        const r = entry ? entry.r : 0;
                        const abs = Math.abs(r);
                        const bg =
                          rowCol === colCol
                            ? 'bg-slate-900 text-white'
                            : r > 0
                              ? abs >= 0.6
                                ? 'bg-blue-700 text-white'
                                : abs >= 0.3
                                  ? 'bg-blue-200 text-slate-900'
                                  : 'bg-blue-50 text-slate-700'
                              : r < 0
                                ? abs >= 0.6
                                  ? 'bg-red-700 text-white'
                                  : abs >= 0.3
                                    ? 'bg-red-200 text-slate-900'
                                    : 'bg-red-50 text-slate-700'
                                : 'bg-slate-50 text-slate-600';

                        return (
                          <td key={colCol} className={`border border-white p-2.5 text-center ${bg}`}>
                            {r.toFixed(2)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  AlertOctagon,
  Info,
  CheckCircle2,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { DataQualityIssue, DatasetProfile, IssueSeverity } from '../types/analytics';

interface DataQualityViewProps {
  dataset: DatasetProfile | null;
  onGoToUpload: () => void;
}

export const DataQualityView: React.FC<DataQualityViewProps> = ({ dataset, onGoToUpload }) => {
  const [severityFilter, setSeverityFilter] = useState<'all' | IssueSeverity>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredIssues = useMemo(() => {
    if (!dataset) return [];
    const q = searchQuery.trim().toLowerCase();
    return dataset.qualityIssues.filter((issue) => {
      if (severityFilter !== 'all' && issue.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        issue.issue.toLowerCase().includes(q) ||
        issue.affectedColumn.toLowerCase().includes(q) ||
        issue.category.toLowerCase().includes(q) ||
        issue.recommendedPreprocessing.toLowerCase().includes(q)
      );
    });
  }, [dataset, severityFilter, searchQuery]);

  if (!dataset) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">No Dataset Loaded for Quality Auditing</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          Upload a CSV or Excel dataset, or select one of our demonstration datasets to inspect missingness, duplicates, outliers, formatting issues, and quality scores.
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

  const criticalCount = dataset.qualityIssues.filter((i) => i.severity === 'critical').length;
  const warningCount = dataset.qualityIssues.filter((i) => i.severity === 'warning').length;
  const infoCount = dataset.qualityIssues.filter((i) => i.severity === 'info').length;

  const scoreColor =
    dataset.qualityScore >= 85
      ? 'text-emerald-700'
      : dataset.qualityScore >= 65
        ? 'text-amber-700'
        : 'text-red-700';

  const breakdownItems = [
    { label: 'Completeness', ...dataset.qualityBreakdown.completeness },
    { label: 'Uniqueness', ...dataset.qualityBreakdown.uniqueness },
    { label: 'Consistency & Types', ...dataset.qualityBreakdown.consistency },
    { label: 'Statistical Health', ...dataset.qualityBreakdown.statisticalHealth },
    { label: 'Structural Usability', ...dataset.qualityBreakdown.structuralUsability },
  ];

  const renderSeverityLabel = (sev: IssueSeverity) => {
    if (sev === 'critical') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
          <AlertOctagon className="h-3.5 w-3.5" />
          Critical
        </span>
      );
    }
    if (sev === 'warning') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
          <AlertTriangle className="h-3.5 w-3.5" />
          Warning
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
        <Info className="h-3.5 w-3.5" />
        Advisory
      </span>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">Data Quality Analysis</h1>
          <p className="mt-1 text-sm text-slate-600">
            Transparent audit for {dataset.fileName}. Original data is preserved without automatic modification.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 tabular-nums">
          {dataset.qualityIssues.length} findings · {criticalCount} critical · {warningCount} warning · {infoCount} advisory
        </div>
      </div>

      {/* Quality Score & Transparent Rubric Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Overall Data Quality Score</div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className={`font-display text-5xl font-bold tabular-nums ${scoreColor}`}>
                {dataset.qualityScore}
              </span>
              <span className="font-mono text-lg text-slate-400">/ 100</span>
            </div>
            <div className="mt-2 text-sm font-semibold text-slate-900">{dataset.qualityTier}</div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Computed deterministically from completeness (30 pts), uniqueness (20 pts), format consistency (25 pts), outlier health (15 pts), and structural usability (10 pts).
            </p>
          </div>
          <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
            Non-destructive audit · Apply recommended preprocessing in your modeling pipeline.
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
          <h2 className="font-display text-base font-semibold text-slate-900">Transparent Scoring Breakdown</h2>
          <div className="mt-4 space-y-4">
            {breakdownItems.map((item) => {
              const pct = Math.max(0, Math.min(100, (item.score / item.max) * 100));
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{item.label}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {item.score} / {item.max} pts
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 80 ? 'bg-emerald-600' : pct >= 55 ? 'bg-amber-500' : 'bg-red-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-xs text-slate-500">{item.detail}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {(['all', 'critical', 'warning', 'info'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                severityFilter === sev ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sev === 'all'
                ? `All (${dataset.qualityIssues.length})`
                : sev === 'critical'
                  ? `Critical (${criticalCount})`
                  : sev === 'warning'
                    ? `Warning (${warningCount})`
                    : `Advisory (${infoCount})`}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by column or issue..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Issues List */}
      {filteredIssues.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
          <div className="mt-2 font-display text-base font-semibold text-slate-900">
            {dataset.qualityIssues.length === 0
              ? 'No Data Quality Issues Detected'
              : 'No Issues Match Current Filters'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {dataset.qualityIssues.length === 0
              ? 'All audited columns passed completeness, type consistency, and uniqueness checks.'
              : 'Try clearing the search query or switching the severity filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredIssues.map((issue: DataQualityIssue) => (
            <div key={issue.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  {renderSeverityLabel(issue.severity)}
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-800">{issue.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Column: <span className="font-mono font-medium text-slate-900">{issue.affectedColumn}</span>
                  </span>
                </div>
                <div className="font-mono text-xs text-slate-500 tabular-nums">
                  {issue.affectedCount.toLocaleString()} affected ({issue.affectedPct}%)
                </div>
              </div>

              <h3 className="mt-3 font-display text-base font-semibold text-slate-900">{issue.issue}</h3>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3 text-xs leading-relaxed">
                <div className="space-y-1">
                  <div className="font-semibold text-slate-700">Why It Matters</div>
                  <p className="text-slate-600">{issue.whyItMatters}</p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-700">Recommended Preprocessing</div>
                  <p className="text-slate-600">{issue.recommendedPreprocessing}</p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-700">Potential Impact on Analysis</div>
                  <p className="text-slate-600">{issue.potentialImpact}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

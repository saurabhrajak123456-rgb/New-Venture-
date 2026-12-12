import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Sparkles,
  Upload,
  ArrowRight,
  Database,
  AlertCircle,
  CheckCircle2,
  Cpu,
  Sigma,
  Lightbulb,
  FileText,
} from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile, NavigationTab } from '../types/analytics';
import { SAMPLE_DATASETS, type SampleDatasetSpec } from '../data/sampleDatasets';
import { formatBytes } from '../utils/datasetProfiler';

interface DashboardOverviewProps {
  dataset: DatasetProfile | null;
  aiAnalysis: AIAnalysisResult | null;
  isAnalyzingAI: boolean;
  aiError: string | null;
  onNavigate: (tab: NavigationTab) => void;
  onSelectSample: (sample: SampleDatasetSpec) => void;
  onRunAIAnalysis: () => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  dataset,
  aiAnalysis,
  isAnalyzingAI,
  aiError,
  onNavigate,
  onSelectSample,
  onRunAIAnalysis,
}) => {
  // Compute real empirical metrics specifically when the LocalLift AI Salon Use Case dataset is loaded
  const salonMetrics = useMemo(() => {
    if (!dataset || !dataset.isLocalLiftSalonCaseStudy) return null;
    const rows = dataset.rawRows;
    const total = rows.length;
    if (total === 0) return null;

    let bookedCount = 0;
    let totalRevenue = 0;
    let bookedResponseSum = 0;
    let bookedResponseCount = 0;
    let lostResponseSum = 0;
    let lostResponseCount = 0;
    let completedFollowUpBooked = 0;
    let completedFollowUpTotal = 0;
    let notContactedBooked = 0;
    let notContactedTotal = 0;

    const serviceRevenue = new Map<string, number>();

    for (const r of rows) {
      const status = String(r['Booking Status'] ?? '');
      const resp = Number(r['Customer Response Time']);
      const rev = Number(r['Revenue']);
      const svc = String(r['Service Requested'] ?? '');
      const followUp = String(r['Follow-up Status'] ?? '');

      if (status === 'Booked') {
        bookedCount += 1;
        if (Number.isFinite(rev)) {
          totalRevenue += rev;
          serviceRevenue.set(svc, (serviceRevenue.get(svc) ?? 0) + rev);
        }
        if (Number.isFinite(resp) && resp > 0) {
          bookedResponseSum += resp;
          bookedResponseCount += 1;
        }
      } else if (status === 'Lost Enquiry' || status === 'Cancelled' || status === 'No-Show') {
        if (Number.isFinite(resp) && resp > 0) {
          lostResponseSum += resp;
          lostResponseCount += 1;
        }
      }

      if (followUp === 'Completed') {
        completedFollowUpTotal += 1;
        if (status === 'Booked') completedFollowUpBooked += 1;
      } else if (followUp === 'Not Contacted') {
        notContactedTotal += 1;
        if (status === 'Booked') notContactedBooked += 1;
      }
    }

    const conversionRate = ((bookedCount / total) * 100).toFixed(1);
    const avgBookedResp = bookedResponseCount > 0 ? Math.round(bookedResponseSum / bookedResponseCount) : 0;
    const avgLostResp = lostResponseCount > 0 ? Math.round(lostResponseSum / lostResponseCount) : 0;
    const topService = Array.from(serviceRevenue.entries()).sort((a, b) => b[1] - a[1])[0];
    const followUpConv = completedFollowUpTotal > 0 ? ((completedFollowUpBooked / completedFollowUpTotal) * 100).toFixed(1) : '0';
    const noFollowUpConv = notContactedTotal > 0 ? ((notContactedBooked / notContactedTotal) * 100).toFixed(1) : '0';

    return {
      conversionRate,
      bookedCount,
      totalRevenue: Math.round(totalRevenue),
      avgBookedResp,
      avgLostResp,
      topServiceName: topService?.[0] ?? '—',
      topServiceRev: Math.round(topService?.[1] ?? 0),
      followUpConv,
      noFollowUpConv,
    };
  }, [dataset]);

  const primaryCatCol = useMemo(
    () => dataset?.columns.find((c) => c.inferredType === 'categorical' && (c.topValues?.length ?? 0) > 1),
    [dataset],
  );

  const primaryNumCol = useMemo(
    () => dataset?.columns.find((c) => c.inferredType === 'numerical' && (c.histogramBins?.length ?? 0) > 1),
    [dataset],
  );

  if (!dataset) {
    const salonSample = SAMPLE_DATASETS.find((s) => s.isLocalLiftSalonCaseStudy) ?? SAMPLE_DATASETS[0];
    return (
      <div className="space-y-8">
        <div className="rounded-xl border border-slate-200 bg-white p-8 lg:p-10">
          <div className="max-w-3xl">
            <div className="text-xs font-semibold text-blue-700">LocalLift AI · Smart Business Analytics Advisor</div>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
              Turn raw business spreadsheets into data-driven ML and statistical decisions.
            </h1>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Upload any CSV or Excel dataset to automatically profile every column, audit data quality from 0–100, and let Gemini AI discover business objectives, rank optimal machine learning algorithms, and recommend tailored statistical tests.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="h-4 w-4" />
                Upload CSV or Excel
              </button>
              <button
                type="button"
                onClick={() => onSelectSample(salonSample)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Database className="h-4 w-4 text-blue-600" />
                Try LocalLift Salon Case Study (Sample)
              </button>
            </div>
          </div>
        </div>

        {/* Capabilities Overview Grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="text-xs font-semibold text-slate-500">01 · Automated Diagnostics</div>
            <h2 className="mt-2 font-display text-base font-semibold text-slate-900">Schema, Outliers & Quality Score</h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Detects numerical, categorical, datetime, boolean, and ID columns, missingness rates, duplicate records, and format anomalies with an explainable 0–100 score.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="text-xs font-semibold text-slate-500">02 · Gemini Advisory Engine</div>
            <h2 className="mt-2 font-display text-base font-semibold text-slate-900">Ranked ML Algorithm Strategy</h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Evaluates dataset size, class imbalance, cardinality, and feature types to rank suitable algorithms—with preprocessing, limitations, and metrics.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="text-xs font-semibold text-slate-500">03 · Executive Deliverables</div>
            <h2 className="mt-2 font-display text-base font-semibold text-slate-900">Business Insights & PDF Reports</h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Separates observed statistical evidence from AI hypotheses and exports comprehensive executive analytics reports to PDF and CSV.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">Executive Analytics Overview</h1>
          <div className="mt-1 text-xs font-mono text-slate-500 tabular-nums">
            {dataset.fileName} · {formatBytes(dataset.fileSizeBytes)} · Profiled {new Date(dataset.profiledAt).toLocaleTimeString()}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isAnalyzingAI}
            onClick={onRunAIAnalysis}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isAnalyzingAI ? 'Analyzing with Gemini...' : aiAnalysis ? 'Refresh Gemini Advisory' : 'Run Gemini AI Advisory'}
          </button>
        </div>
      </div>

      {dataset.isSampleDataset && dataset.sampleDisclaimer && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
          <span className="font-semibold">Demonstration Dataset Notice: </span>
          {dataset.sampleDisclaimer}
        </div>
      )}

      {aiError && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <div className="font-semibold">Gemini AI Analysis Error</div>
            <p className="mt-0.5 text-xs text-red-800">{aiError}</p>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Total Records</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {dataset.totalRows.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">{dataset.totalColumns} columns</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Data Quality Score</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {dataset.qualityScore} <span className="text-sm font-normal text-slate-400">/ 100</span>
          </div>
          <div className="mt-1 text-xs text-slate-600">{dataset.qualityTier}</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Overall Missingness</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {dataset.overallMissingPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {dataset.columns.filter((c) => c.missingCount > 0).length} columns affected
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Duplicate Rows</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {dataset.duplicateRows}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">{dataset.duplicatePct}% of rows</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 col-span-2 lg:col-span-1">
          <div className="text-xs text-slate-500">AI Advisory Status</div>
          <div className="mt-1.5 flex items-center gap-1.5 font-display text-lg font-semibold text-slate-900">
            {isAnalyzingAI ? (
              'Generating...'
            ) : aiAnalysis ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Ready</span>
              </>
            ) : (
              'Pending Run'
            )}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {aiAnalysis
              ? `${aiAnalysis.businessObjectives.length} objectives · ${aiAnalysis.statisticalTechniques.length} tests`
              : 'Click Run Gemini AI Advisory'}
          </div>
        </div>
      </div>

      {/* Dedicated LocalLift AI Salon Use Case Empirical Panel */}
      {salonMetrics && (
        <div className="rounded-xl border border-blue-200 bg-white p-6">
          <div className="flex flex-col gap-1 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-semibold text-blue-700">LocalLift AI Venture Use Case · Sample Salon Data</div>
              <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-900">
                Salon Conversion, Response Time & Follow-Up Funnel Snapshot
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
            >
              View Full Business Insights
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4 text-xs">
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="text-slate-500">Appointment Conversion Rate</div>
              <div className="mt-1 font-display text-xl font-bold text-slate-900 tabular-nums">
                {salonMetrics.conversionRate}%
              </div>
              <div className="mt-1 text-slate-600 tabular-nums">{salonMetrics.bookedCount} booked appointments</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="text-slate-500">Avg Response Time (Booked vs Lost)</div>
              <div className="mt-1 font-display text-xl font-bold text-slate-900 tabular-nums">
                {salonMetrics.avgBookedResp}m <span className="text-sm font-normal text-slate-400">vs</span> {salonMetrics.avgLostResp}m
              </div>
              <div className="mt-1 text-slate-600">Faster replies lift conversion</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="text-slate-500">Top Revenue Service</div>
              <div className="mt-1 font-display text-base font-bold text-slate-900 truncate">
                {salonMetrics.topServiceName}
              </div>
              <div className="mt-1 text-slate-600 font-mono tabular-nums">
                ${salonMetrics.topServiceRev.toLocaleString()} of ${salonMetrics.totalRevenue.toLocaleString()}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="text-slate-500">Follow-up Impact on Booking</div>
              <div className="mt-1 font-display text-xl font-bold text-slate-900 tabular-nums">
                {salonMetrics.followUpConv}% <span className="text-sm font-normal text-slate-400">vs</span> {salonMetrics.noFollowUpConv}%
              </div>
              <div className="mt-1 text-slate-600">Completed follow-up vs not contacted</div>
            </div>
          </div>
        </div>
      )}

      {/* Quick AI Summary & Module Shortcuts */}
      {aiAnalysis && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <div className="text-xs font-semibold text-blue-700">Gemini AI Domain Assessment · {aiAnalysis.datasetSummary.domainDetected}</div>
            <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">Analytical Readiness & Strategy</h2>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">
              {aiAnalysis.datasetSummary.keyCharacteristicsSummary}
            </p>
            <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-600 leading-relaxed">
              <span className="font-semibold text-slate-800">Target Variable Assessment: </span>
              {aiAnalysis.datasetSummary.targetVariableAssessment}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">Explore AI Advisory Modules</h2>
              <div className="mt-3 space-y-2">
                {[
                  { tab: 'algorithms' as NavigationTab, icon: Cpu, label: 'AI Algorithm Recommendations', count: `${aiAnalysis.algorithmRecommendations.length} tracks` },
                  { tab: 'statistics' as NavigationTab, icon: Sigma, label: 'Statistical Techniques', count: `${aiAnalysis.statisticalTechniques.length} methods` },
                  { tab: 'insights' as NavigationTab, icon: Lightbulb, label: 'Business Insights & Actions', count: `${aiAnalysis.businessInsights.observedFindings.length} findings` },
                  { tab: 'reports' as NavigationTab, icon: FileText, label: 'Download PDF / CSV Report', count: 'Export ready' },
                ].map((link) => {
                  const Icon = link.icon;
                  return (
                    <button
                      key={link.tab}
                      type="button"
                      onClick={() => onNavigate(link.tab)}
                      className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-left text-xs hover:border-blue-400 hover:bg-blue-50/40 transition-colors"
                    >
                      <span className="flex items-center gap-2 font-medium text-slate-800">
                        <Icon className="h-4 w-4 text-blue-600" />
                        {link.label}
                      </span>
                      <span className="font-mono text-slate-500">{link.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overview Adaptive Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {primaryCatCol && primaryCatCol.topValues && (
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">{primaryCatCol.name} Distribution</h3>
                <p className="text-xs text-slate-500">Primary categorical breakdown</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('profiling')}
                className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap shrink-0"
              >
                All Charts
              </button>
            </div>
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={primaryCatCol.topValues.slice(0, 7)} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="value" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#E2E8F0' }} />
                  <Bar dataKey="count" name="Records" fill="#1E3A8A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {primaryNumCol && primaryNumCol.histogramBins && (
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">{primaryNumCol.name} Histogram</h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  Mean {primaryNumCol.mean} · Median {primaryNumCol.median} · σ {primaryNumCol.stdDev}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('profiling')}
                className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap shrink-0"
              >
                Explore Metrics
              </button>
            </div>
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={primaryNumCol.histogramBins} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="rangeLabel" tick={{ fontSize: 10, fill: '#475569' }} angle={-20} textAnchor="end" />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#E2E8F0' }} />
                  <Bar dataKey="count" name="Records" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

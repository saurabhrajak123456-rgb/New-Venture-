import React from 'react';
import {
  FileText,
  Download,
  FileSpreadsheet,
  Sparkles,
  Upload,
  AlertCircle,
} from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';
import { formatBytes } from '../utils/datasetProfiler';
import { exportAnalyticsReportCSV, exportAnalyticsReportPDF } from '../utils/reportExporter';

interface ReportsViewProps {
  dataset: DatasetProfile | null;
  aiAnalysis: AIAnalysisResult | null;
  isAnalyzingAI: boolean;
  aiError: string | null;
  onRunAIAnalysis: () => void;
  onGoToUpload: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  dataset,
  aiAnalysis,
  isAnalyzingAI,
  aiError,
  onRunAIAnalysis,
  onGoToUpload,
}) => {
  if (!dataset) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <FileText className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">No Dataset Loaded for Reporting</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          Upload a dataset and run Gemini AI Advisory to compile and export a complete 13-section executive PDF or CSV report.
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

  const missingCols = dataset.columns.filter((c) => c.missingCount > 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">Analytical Advisory Report</h1>
          <p className="mt-1 text-sm text-slate-600">
            Comprehensive 13-section executive report for {dataset.fileName} with downloadable PDF and CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!aiAnalysis && (
            <button
              type="button"
              disabled={isAnalyzingAI}
              onClick={onRunAIAnalysis}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-600 bg-white px-4 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isAnalyzingAI ? 'Generating AI Sections...' : 'Generate Full AI Sections'}
            </button>
          )}
          <button
            type="button"
            onClick={() => exportAnalyticsReportCSV(dataset, aiAnalysis)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => exportAnalyticsReportPDF(dataset, aiAnalysis)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            Download PDF Report
          </button>
        </div>
      </div>

      {aiError && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>{aiError}</div>
        </div>
      )}

      {!aiAnalysis && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Note: Sections 6–13 require Gemini AI analysis. You can export profiling & quality sections now, or click &ldquo;Generate Full AI Sections&rdquo; above first.
        </div>
      )}

      {/* Printable Report Document Preview */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 lg:p-10 space-y-8">
        <div className="border-b border-slate-200 pb-6">
          <div className="text-xs font-semibold text-blue-700">LocalLift AI · Smart Business Analytics Advisor</div>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
            Data Analytics & Machine Learning Advisory Report
          </h2>
          <div className="mt-2 text-xs font-mono text-slate-500 tabular-nums">
            Dataset: {dataset.fileName} ({formatBytes(dataset.fileSizeBytes)}) · {dataset.totalRows.toLocaleString()} rows × {dataset.totalColumns} columns · Quality Score {dataset.qualityScore}/100
          </div>
          {dataset.isSampleDataset && dataset.sampleDisclaimer && (
            <div className="mt-3 text-xs font-medium text-amber-800">{dataset.sampleDisclaimer}</div>
          )}
        </div>

        {/* 1 & 2. Dataset Overview & Structure */}
        <section className="space-y-2">
          <h3 className="font-display text-base font-semibold text-slate-900">01 & 02. Dataset Overview & Structure</h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            {aiAnalysis
              ? aiAnalysis.reportNarrative.executiveSummary
              : `The uploaded dataset "${dataset.fileName}" contains ${dataset.totalRows.toLocaleString()} records across ${dataset.totalColumns} columns with ${dataset.overallMissingPct}% overall missingness and ${dataset.duplicateRows} duplicate rows (${dataset.duplicatePct}%).`}
          </p>
        </section>

        {/* 3. Column Descriptions & Data Types */}
        <section className="space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-900">03. Column Descriptions & Data Types</h3>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Column</th>
                  <th className="px-3.5 py-2.5 font-semibold">Type</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right">Unique</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right">Missing</th>
                  <th className="px-3.5 py-2.5 font-semibold">Key Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dataset.columns.map((c) => (
                  <tr key={c.name}>
                    <td className="px-3.5 py-2 font-medium text-slate-900">{c.name}</td>
                    <td className="px-3.5 py-2 capitalize text-slate-600">{c.inferredType}</td>
                    <td className="px-3.5 py-2 text-right font-mono tabular-nums">{c.uniqueCount}</td>
                    <td className="px-3.5 py-2 text-right font-mono tabular-nums">{c.missingPct}%</td>
                    <td className="px-3.5 py-2 text-slate-600 font-mono text-[11px]">
                      {c.inferredType === 'numerical'
                        ? `Min ${c.min}, Mean ${c.mean}, Median ${c.median}, Max ${c.max}`
                        : c.inferredType === 'datetime'
                          ? `${c.minDate} to ${c.maxDate}`
                          : c.topValues?.[0]
                            ? `Top: ${c.topValues[0].value} (${c.topValues[0].percentage}%)`
                            : c.sampleValues.slice(0, 2).join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4 & 5. Data Quality & Missing-Value Analysis */}
        <section className="space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-900">04 & 05. Data Quality Findings & Missing-Value Analysis</h3>
          <div className="text-xs text-slate-700">
            Data Quality Score: <span className="font-mono font-bold text-slate-900">{dataset.qualityScore}/100</span> ({dataset.qualityTier}).{' '}
            {missingCols.length === 0
              ? 'No missing values detected across any column.'
              : `Missing values appear in ${missingCols.map((m) => `${m.name} (${m.missingPct}%)`).join(', ')}.`}
          </div>
          {dataset.qualityIssues.length > 0 && (
            <ul className="list-disc pl-5 text-xs text-slate-600 space-y-1">
              {dataset.qualityIssues.slice(0, 8).map((q) => (
                <li key={q.id}>
                  <span className="font-semibold text-slate-800">[{q.severity.toUpperCase()}] {q.affectedColumn}:</span> {q.issue} Recommended: {q.recommendedPreprocessing}
                </li>
              ))}
            </ul>
          )}
        </section>

        {aiAnalysis && (
          <>
            {/* 6. Analytical Objectives */}
            <section className="space-y-2.5">
              <h3 className="font-display text-base font-semibold text-slate-900">06. Possible Analytical Objectives</h3>
              <ul className="space-y-2 text-xs text-slate-700">
                {aiAnalysis.businessObjectives.map((obj) => (
                  <li key={obj.id} className="rounded-lg bg-slate-50 p-3.5">
                    <div className="font-semibold text-slate-900">
                      {obj.title} ({obj.analyticalTaskType} · Target: {obj.suggestedTargetVariable})
                    </div>
                    <div className="mt-1 text-slate-600">{obj.businessProblem} Value: {obj.businessValue}</div>
                  </li>
                ))}
              </ul>
            </section>

            {/* 7 & 8. Recommended Algorithms & Best-Suited Justification */}
            <section className="space-y-3">
              <h3 className="font-display text-base font-semibold text-slate-900">07 & 08. Recommended Machine Learning Algorithms & Best-Suited Justification</h3>
              {aiAnalysis.algorithmRecommendations.map((rec) => (
                <div key={rec.objectiveId} className="rounded-lg border border-slate-200 p-4 text-xs space-y-1.5">
                  <div className="font-semibold text-slate-900">
                    {rec.objectiveTitle} — Best Suited: <span className="text-blue-700">{rec.bestSuitedAlgorithm}</span>
                  </div>
                  <p className="text-slate-600">{rec.bestAlgorithmJustification}</p>
                  <div className="text-slate-500 font-mono">
                    Ranked Candidates: {rec.rankedAlgorithms.map((a) => `#${a.rank} ${a.algorithmName}`).join(' · ')}
                  </div>
                  <div className="text-slate-500 italic">{rec.trainingAndEvaluationNotice}</div>
                </div>
              ))}
            </section>

            {/* 9. Recommended Statistical Techniques */}
            <section className="space-y-2.5">
              <h3 className="font-display text-base font-semibold text-slate-900">09. Recommended Statistical Techniques</h3>
              <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1.5">
                {aiAnalysis.statisticalTechniques.map((tech, idx) => (
                  <li key={idx}>
                    <span className="font-semibold text-slate-900">{tech.techniqueName}</span> ({tech.applicableColumns.join(', ')}): {tech.purpose} — <span className="text-slate-600">{tech.businessInterpretation}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* 10 & 11. Business Applications & Expected Outcomes */}
            <section className="space-y-2.5">
              <h3 className="font-display text-base font-semibold text-slate-900">10 & 11. Business Applications & Expected Outcomes</h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                {aiAnalysis.businessInsights.growthOpportunities.map((g, i) => (
                  <div key={i} className="rounded-lg bg-slate-50 p-3.5">
                    <div className="font-semibold text-slate-900">{g.title}</div>
                    <div className="mt-1 text-slate-600">{g.description}</div>
                    <div className="mt-1 font-medium text-blue-700">Outcome: {g.expectedImpact}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* 12 & 13. Limitations, Assumptions & Suggested Next Steps */}
            <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold text-slate-900">12. Limitations & Assumptions</h3>
                <ul className="list-disc pl-5 text-xs text-slate-600 space-y-1">
                  {aiAnalysis.reportNarrative.limitationsAndAssumptions.map((lim, i) => (
                    <li key={i}>{lim}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold text-slate-900">13. Suggested Next Steps</h3>
                <ol className="list-decimal pl-5 text-xs text-slate-600 space-y-1">
                  {aiAnalysis.reportNarrative.suggestedNextSteps.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ol>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};

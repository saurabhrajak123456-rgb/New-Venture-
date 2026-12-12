import React from 'react';
import {
  Lightbulb,
  Sparkles,
  TrendingUp,
  CheckSquare,
  AlertCircle,
  Upload,
} from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';

interface BusinessInsightsViewProps {
  dataset: DatasetProfile | null;
  aiAnalysis: AIAnalysisResult | null;
  isAnalyzingAI: boolean;
  aiError: string | null;
  onRunAIAnalysis: () => void;
  onGoToUpload: () => void;
}

export const BusinessInsightsView: React.FC<BusinessInsightsViewProps> = ({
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
        <Lightbulb className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">No Dataset Loaded</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          Upload a dataset first to translate technical patterns into practical business decisions, risk indicators, and growth actions.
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">Business Insights & Action Plan</h1>
          <p className="mt-1 text-sm text-slate-600">
            Observed statistical findings clearly separated from AI-generated hypotheses, growth levers, and operational priorities.
          </p>
        </div>
        {!aiAnalysis && (
          <button
            type="button"
            disabled={isAnalyzingAI}
            onClick={onRunAIAnalysis}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isAnalyzingAI ? 'Generating Insights...' : 'Generate Insights with Gemini'}
          </button>
        )}
      </div>

      {aiError && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>{aiError}</div>
        </div>
      )}

      {!aiAnalysis ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Lightbulb className="mx-auto h-9 w-9 text-blue-600" />
          <h2 className="mt-3 font-display text-base font-semibold text-slate-900">
            {isAnalyzingAI ? 'Synthesizing Business Insights...' : 'Run Gemini Advisory for Executive Insights'}
          </h2>
          <p className="mx-auto mt-1 max-w-lg text-sm text-slate-600">
            Gemini will extract observed data patterns, flag operational risks, and produce a prioritized action roadmap.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* LocalLift Salon Spotlight when applicable */}
          {aiAnalysis.businessInsights.localLiftSalonSpotlight && (
            <div className="rounded-xl border border-blue-200 bg-white p-6">
              <div className="text-xs font-semibold text-blue-700">
                LocalLift AI Venture Use Case · Sample Salon Operations Breakdown
              </div>
              <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                Salon Enquiry-to-Booking & Revenue Strategy
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs leading-relaxed">
                <div className="rounded-lg bg-slate-50 p-4">
                  <div className="font-semibold text-slate-900">Appointment Conversion Drivers</div>
                  <p className="mt-1 text-slate-700">
                    {aiAnalysis.businessInsights.localLiftSalonSpotlight.conversionDrivers}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4">
                  <div className="font-semibold text-slate-900">Customer Booking Patterns</div>
                  <p className="mt-1 text-slate-700">
                    {aiAnalysis.businessInsights.localLiftSalonSpotlight.bookingPatterns}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4">
                  <div className="font-semibold text-slate-900">Revenue Trends</div>
                  <p className="mt-1 text-slate-700">
                    {aiAnalysis.businessInsights.localLiftSalonSpotlight.revenueTrends}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4">
                  <div className="font-semibold text-slate-900">Customer Segments</div>
                  <p className="mt-1 text-slate-700">
                    {aiAnalysis.businessInsights.localLiftSalonSpotlight.customerSegments}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4 md:col-span-2">
                  <div className="font-semibold text-slate-900">Churn Risk & Follow-Up Effectiveness</div>
                  <p className="mt-1 text-slate-700">
                    {aiAnalysis.businessInsights.localLiftSalonSpotlight.churnAndFollowUp}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Observed Findings vs AI-Generated Hypotheses */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Observed Findings */}
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-emerald-700">Directly Evidenced in Uploaded Data</div>
                <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-900">Observed Findings</h2>
              </div>

              {aiAnalysis.businessInsights.observedFindings.map((item, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-700">{item.category}</span>
                    <span className="font-mono text-emerald-700 tabular-nums">{item.evidenceMetric}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.finding}</p>
                </div>
              ))}
            </div>

            {/* AI-Generated Hypotheses */}
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-amber-700">Exploratory Propositions Requiring Validation</div>
                <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-900">AI-Generated Hypotheses</h2>
              </div>

              {aiAnalysis.businessInsights.aiHypotheses.map((hyp, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-amber-700">Hypothesis to Test</div>
                  <h3 className="mt-1 font-display text-base font-semibold text-slate-900">{hyp.title}</h3>
                  <p className="mt-1 text-xs text-slate-700 leading-relaxed">{hyp.hypothesis}</p>
                  <div className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-600 space-y-1">
                    <div>
                      <span className="font-semibold text-slate-700">Rationale: </span>
                      {hyp.rationale}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">Validation Method: </span>
                      {hyp.recommendedValidation}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Growth Opportunities & Operational Improvements */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                <TrendingUp className="h-4 w-4" />
                Growth Opportunities
              </div>
              <div className="mt-4 space-y-4">
                {aiAnalysis.businessInsights.growthOpportunities.map((opp, idx) => (
                  <div key={idx} className="border-b border-slate-100 pb-3.5 last:border-b-0 last:pb-0">
                    <h3 className="font-display text-sm font-semibold text-slate-900">{opp.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{opp.description}</p>
                    <div className="mt-1.5 text-xs font-medium text-blue-700">
                      Expected Impact: {opp.expectedImpact}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <CheckSquare className="h-4 w-4 text-slate-700" />
                Operational Improvements
              </div>
              <div className="mt-4 space-y-4">
                {aiAnalysis.businessInsights.operationalImprovements.map((imp, idx) => (
                  <div key={idx} className="border-b border-slate-100 pb-3.5 last:border-b-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-semibold text-slate-900">{imp.title}</h3>
                      <span
                        className={`text-xs font-semibold ${
                          imp.priority === 'High'
                            ? 'text-red-700'
                            : imp.priority === 'Medium'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {imp.priority} Priority
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{imp.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recommended Next Actions */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">Recommended Next Actions Roadmap</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold w-16">Step</th>
                    <th className="px-4 py-3 font-semibold">Recommended Action</th>
                    <th className="px-4 py-3 font-semibold">Suggested Owner</th>
                    <th className="px-4 py-3 font-semibold">Timeframe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {aiAnalysis.businessInsights.recommendedNextActions
                    .slice()
                    .sort((a, b) => a.stepNumber - b.stepNumber)
                    .map((act) => (
                      <tr key={act.stepNumber}>
                        <td className="px-4 py-3 font-mono font-semibold text-blue-700 tabular-nums">
                          {String(act.stepNumber).padStart(2, '0')}
                        </td>
                        <td className="px-4 py-3 text-slate-800">{act.action}</td>
                        <td className="px-4 py-3 font-medium text-slate-700 whitespace-nowrap">{act.ownerRole}</td>
                        <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{act.timeframe}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

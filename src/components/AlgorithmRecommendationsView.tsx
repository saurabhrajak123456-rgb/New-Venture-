import React, { useEffect, useState } from 'react';
import {
  Cpu,
  Sparkles,
  Award,
  AlertCircle,
  Info,
  Upload,
} from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';

interface AlgorithmRecommendationsViewProps {
  dataset: DatasetProfile | null;
  aiAnalysis: AIAnalysisResult | null;
  selectedObjectiveId: string | null;
  onSelectObjectiveId: (id: string) => void;
  isAnalyzingAI: boolean;
  aiError: string | null;
  onRunAIAnalysis: () => void;
  onGoToUpload: () => void;
}

export const AlgorithmRecommendationsView: React.FC<AlgorithmRecommendationsViewProps> = ({
  dataset,
  aiAnalysis,
  selectedObjectiveId,
  onSelectObjectiveId,
  isAnalyzingAI,
  aiError,
  onRunAIAnalysis,
  onGoToUpload,
}) => {
  const [activeRecIndex, setActiveRecIndex] = useState(0);

  useEffect(() => {
    if (!aiAnalysis || !selectedObjectiveId) return;
    const idx = aiAnalysis.algorithmRecommendations.findIndex(
      (r) => r.objectiveId === selectedObjectiveId,
    );
    if (idx >= 0) setActiveRecIndex(idx);
  }, [selectedObjectiveId, aiAnalysis]);

  if (!dataset) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <Cpu className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">No Dataset Loaded</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          Upload a dataset first to receive Gemini AI machine learning algorithm recommendations tailored to your features and target structure.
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

  if (isAnalyzingAI && !aiAnalysis) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-2xl font-semibold text-slate-900">AI Algorithm Recommendations</h1>
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <Sparkles className="mx-auto h-8 w-8 animate-pulse text-blue-600" />
          <div className="mt-3 font-display text-base font-semibold text-slate-900">
            Evaluating Dataset Characteristics with Gemini AI...
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Analyzing {dataset.totalRows.toLocaleString()} rows, {dataset.totalColumns} features, class balance, missingness, and nonlinearity.
          </p>
        </div>
      </div>
    );
  }

  if (!aiAnalysis) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">AI Algorithm Recommendations</h1>
          <p className="mt-1 text-sm text-slate-600">
            Generate dataset-specific machine learning recommendations ranked by suitability, interpretability, and preprocessing fit.
          </p>
        </div>

        {aiError && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>{aiError}</div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Cpu className="mx-auto h-9 w-9 text-blue-600" />
          <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">Run Gemini Algorithm Engine</h2>
          <p className="mx-auto mt-1 max-w-lg text-sm text-slate-600">
            Gemini will inspect your dataset profile ({dataset.fileName}) and rank the best-suited ML algorithms for each analytical objective.
          </p>
          <button
            type="button"
            disabled={isAnalyzingAI}
            onClick={onRunAIAnalysis}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            Generate Algorithm Recommendations
          </button>
        </div>
      </div>
    );
  }

  const recs = aiAnalysis.algorithmRecommendations;
  const activeRec = recs[activeRecIndex] ?? recs[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">AI Algorithm Recommendation Engine</h1>
          <p className="mt-1 text-sm text-slate-600">
            Dynamic model selection for {dataset.fileName} based on actual dataset size, distributions, missingness, and objective fit.
          </p>
        </div>
        <button
          type="button"
          disabled={isAnalyzingAI}
          onClick={onRunAIAnalysis}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <Sparkles className="h-3.5 w-3.5 text-blue-600" />
          {isAnalyzingAI ? 'Refreshing...' : 'Refresh Recommendations'}
        </button>
      </div>

      {/* Objective Selector Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {recs.map((rec, idx) => {
          const isActive = idx === activeRecIndex;
          return (
            <button
              key={rec.objectiveId || idx}
              type="button"
              onClick={() => {
                setActiveRecIndex(idx);
                onSelectObjectiveId(rec.objectiveId);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {rec.objectiveTitle}
            </button>
          );
        })}
      </div>

      {activeRec && (
        <div className="space-y-6">
          {/* Best-Suited Algorithm Executive Highlight */}
          <div className="rounded-xl border border-blue-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex items-center gap-1.5 font-semibold text-blue-700">
                <Award className="h-4 w-4" />
                Best-Suited Algorithm · {activeRec.analyticalTaskType}
              </div>
              <span>Objective: {activeRec.objectiveTitle}</span>
            </div>

            <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
              {activeRec.bestSuitedAlgorithm}
            </h2>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">
              {activeRec.bestAlgorithmJustification}
            </p>

            <div className="mt-4 border-t border-slate-100 pt-4">
              <div className="text-xs font-semibold text-slate-700">Dataset Factors Considered</div>
              <div className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                {activeRec.datasetFactorsConsidered.join(' · ')}
              </div>
            </div>
          </div>

          {/* Honest Advisory Disclaimer (No fake training claims) */}
          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <span className="font-semibold text-slate-900">Recommendation vs. Model Evaluation Notice: </span>
              {activeRec.trainingAndEvaluationNotice}
            </div>
          </div>

          {/* Ranked Algorithm List */}
          <div className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Ranked Algorithm Comparison ({activeRec.rankedAlgorithms.length})
            </h3>

            {activeRec.rankedAlgorithms
              .slice()
              .sort((a, b) => a.rank - b.rank)
              .map((algo) => (
                <div key={`${algo.rank}-${algo.algorithmName}`} className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                        Rank #{algo.rank}
                      </span>
                      <h4 className="font-display text-lg font-semibold text-slate-900">
                        {algo.algorithmName}
                      </h4>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        algo.rank === 1 ? 'text-emerald-700' : 'text-slate-600'
                      }`}
                    >
                      {algo.suitabilityTier}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2 text-xs leading-relaxed">
                    <div className="space-y-3">
                      <div>
                        <div className="font-semibold text-slate-800">Why Recommended</div>
                        <p className="mt-1 text-slate-600">{algo.whyRecommended}</p>
                      </div>
                      <div>
                        <div className="font-semibold text-slate-800">
                          {algo.rank === 1 ? 'Comparison Context' : 'Why Less Suitable Than Top Choice'}
                        </div>
                        <p className="mt-1 text-slate-600">{algo.whyLessSuitableThanTop}</p>
                      </div>
                      <div>
                        <div className="font-semibold text-slate-800">Suggested Evaluation Metrics</div>
                        <div className="mt-1 font-mono text-slate-700">
                          {algo.evaluationMetrics.join(' · ')}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="font-semibold text-slate-800">Preprocessing Requirements</div>
                        <ul className="mt-1 list-disc pl-4 text-slate-600 space-y-0.5">
                          {algo.preprocessingRequirements.map((req, i) => (
                            <li key={i}>{req}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="font-semibold text-slate-800">Expected Business Applications</div>
                        <ul className="mt-1 list-disc pl-4 text-slate-600 space-y-0.5">
                          {algo.expectedBusinessApplications.map((app, i) => (
                            <li key={i}>{app}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="font-semibold text-slate-800">Limitations & Assumptions</div>
                        <ul className="mt-1 list-disc pl-4 text-slate-600 space-y-0.5">
                          {algo.limitationsAndAssumptions.map((lim, i) => (
                            <li key={i}>{lim}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

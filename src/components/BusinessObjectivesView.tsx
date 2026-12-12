import React, { useState } from 'react';
import {
  Target,
  Sparkles,
  ArrowRight,
  PlusCircle,
  Upload,
  AlertCircle,
} from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';

interface BusinessObjectivesViewProps {
  dataset: DatasetProfile | null;
  aiAnalysis: AIAnalysisResult | null;
  isAnalyzingAI: boolean;
  aiError: string | null;
  isAddingCustomObjective: boolean;
  customObjectiveError: string | null;
  onRunAIAnalysis: () => void;
  onAddCustomObjective: (objectiveText: string) => Promise<void>;
  onSelectObjectiveForAlgorithms: (objectiveId: string) => void;
  onGoToUpload: () => void;
}

export const BusinessObjectivesView: React.FC<BusinessObjectivesViewProps> = ({
  dataset,
  aiAnalysis,
  isAnalyzingAI,
  aiError,
  isAddingCustomObjective,
  customObjectiveError,
  onRunAIAnalysis,
  onAddCustomObjective,
  onSelectObjectiveForAlgorithms,
  onGoToUpload,
}) => {
  const [customText, setCustomText] = useState('');

  if (!dataset) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <Target className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">No Dataset Loaded</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          Upload a dataset or pick a demonstration dataset first so Gemini AI can discover relevant business objectives.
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

  const handleSubmitCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText.trim() || isAddingCustomObjective) return;
    await onAddCustomObjective(customText.trim());
    setCustomText('');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">Business & Analytical Objectives</h1>
          <p className="mt-1 text-sm text-slate-600">
            Gemini AI examines {dataset.fileName} to discover supervised, unsupervised, or exploratory objectives—or evaluate your own custom goal.
          </p>
        </div>
        <button
          type="button"
          disabled={isAnalyzingAI}
          onClick={onRunAIAnalysis}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {isAnalyzingAI ? 'Discovering Objectives...' : aiAnalysis ? 'Re-run AI Discovery' : 'Discover Objectives with Gemini'}
        </button>
      </div>

      {aiError && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>{aiError}</div>
        </div>
      )}

      {/* Custom Objective Input */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">Define Your Own Analytical Objective</h2>
        <p className="mt-1 text-xs text-slate-600">
          Describe a specific business question or ML objective. Gemini AI will validate target feasibility against your columns and rank tailored algorithms.
        </p>
        <form onSubmit={handleSubmitCustom} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="e.g., Segment customers by purchase behavior and frequency, or detect anomalous high-cost orders..."
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!customText.trim() || isAddingCustomObjective}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <PlusCircle className="h-4 w-4" />
            {isAddingCustomObjective ? 'Evaluating Objective...' : 'Analyze Custom Objective'}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Quick ideas:</span>
          {[
            'Customer segmentation using behavioral and spend attributes',
            'Identify key drivers of revenue or conversion drop-off',
            'Detect unusual outliers and operational anomalies',
          ].map((idea) => (
            <button
              key={idea}
              type="button"
              onClick={() => setCustomText(idea)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700 hover:border-blue-400 hover:text-blue-700 transition-colors"
            >
              {idea}
            </button>
          ))}
        </div>

        {customObjectiveError && (
          <div className="mt-3 text-xs font-medium text-red-700">{customObjectiveError}</div>
        )}
      </div>

      {/* Loading / Empty / Populated Objectives */}
      {isAnalyzingAI && !aiAnalysis ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse rounded-xl border border-slate-200 bg-white p-6 space-y-3">
              <div className="h-4 w-1/3 rounded bg-slate-200" />
              <div className="h-3 w-full rounded bg-slate-100" />
              <div className="h-3 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : !aiAnalysis ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-blue-600" />
          <h3 className="mt-3 font-display text-base font-semibold text-slate-900">Ready to Discover Business Objectives</h3>
          <p className="mx-auto mt-1 max-w-lg text-sm text-slate-600">
            Click &ldquo;Discover Objectives with Gemini&rdquo; above to send your compact dataset profile to Gemini AI and generate tailored business objectives.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-xs text-slate-700 leading-relaxed">
            <span className="font-semibold text-slate-900">Target & Readiness Assessment: </span>
            {aiAnalysis.datasetSummary.targetVariableAssessment}
          </div>

          <div className="grid grid-cols-1 gap-5">
            {aiAnalysis.businessObjectives.map((obj, idx) => (
              <div key={obj.id} className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">0{idx + 1}.</span>
                    <span className="font-semibold text-blue-700">{obj.analyticalTaskType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{obj.isSupervised ? 'Supervised Learning' : 'Unsupervised / Exploratory'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectObjectiveForAlgorithms(obj.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
                  >
                    View Ranked Algorithms
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">{obj.title}</h3>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{obj.businessProblem}</p>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                  <div className="space-y-2 rounded-lg bg-slate-50 p-4">
                    <div>
                      <span className="font-semibold text-slate-700">Suggested Target Variable: </span>
                      <span className="font-mono text-slate-900">{obj.suggestedTargetVariable}</span>
                    </div>
                    <div>
                      <div className="font-semibold text-slate-700">Relevant Input Variables:</div>
                      <div className="mt-1 font-mono text-slate-700 leading-relaxed">
                        {obj.relevantInputVariables.join(' · ')}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2 rounded-lg bg-slate-50 p-4">
                    <div>
                      <span className="font-semibold text-slate-700">Why Suitable: </span>
                      <span className="text-slate-600">{obj.whySuitable}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">Business Value: </span>
                      <span className="text-slate-600">{obj.businessValue}</span>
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

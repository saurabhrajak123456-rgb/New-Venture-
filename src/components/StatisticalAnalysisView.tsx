import React, { useMemo, useState } from 'react';
import { Sigma, Sparkles, Upload, AlertCircle } from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';

interface StatisticalAnalysisViewProps {
  dataset: DatasetProfile | null;
  aiAnalysis: AIAnalysisResult | null;
  isAnalyzingAI: boolean;
  aiError: string | null;
  onRunAIAnalysis: () => void;
  onGoToUpload: () => void;
}

export const StatisticalAnalysisView: React.FC<StatisticalAnalysisViewProps> = ({
  dataset,
  aiAnalysis,
  isAnalyzingAI,
  aiError,
  onRunAIAnalysis,
  onGoToUpload,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = useMemo(() => {
    if (!aiAnalysis) return ['All'];
    const cats = Array.from(new Set(aiAnalysis.statisticalTechniques.map((t) => t.category)));
    return ['All', ...cats];
  }, [aiAnalysis]);

  const filtered = useMemo(() => {
    if (!aiAnalysis) return [];
    if (selectedCategory === 'All') return aiAnalysis.statisticalTechniques;
    return aiAnalysis.statisticalTechniques.filter((t) => t.category === selectedCategory);
  }, [aiAnalysis, selectedCategory]);

  if (!dataset) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <Sigma className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">No Dataset Loaded</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          Upload a dataset so Gemini AI can select applicable statistical tests and analytical methods based on your actual data types.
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
          <h1 className="font-display text-2xl font-semibold text-slate-900">Statistical & Analytical Techniques</h1>
          <p className="mt-1 text-sm text-slate-600">
            Dataset-specific statistical methods selected for {dataset.fileName}—covering conditions, outputs, and business interpretation.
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
            {isAnalyzingAI ? 'Selecting Techniques...' : 'Run Gemini AI Advisory'}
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
          <Sigma className="mx-auto h-9 w-9 text-blue-600" />
          <h2 className="mt-3 font-display text-base font-semibold text-slate-900">
            {isAnalyzingAI ? 'Selecting Tailored Statistical Techniques...' : 'Generate Dataset-Specific Statistical Plan'}
          </h2>
          <p className="mx-auto mt-1 max-w-lg text-sm text-slate-600">
            Gemini evaluates numerical distributions, categorical pairs, and temporal fields to recommend only valid statistical methods.
          </p>
        </div>
      ) : (
        <>
          {/* Category Filter */}
          <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-200/70 p-1 w-fit">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5">
            {filtered.map((tech, idx) => (
              <div key={`${tech.techniqueName}-${idx}`} className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="text-xs font-semibold text-blue-700">{tech.category}</div>
                  <div className="text-xs font-mono text-slate-500">
                    Columns: {tech.applicableColumns.join(', ')}
                  </div>
                </div>

                <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">{tech.techniqueName}</h3>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 text-xs leading-relaxed">
                  <div>
                    <div className="font-semibold text-slate-800">Purpose</div>
                    <p className="mt-1 text-slate-600">{tech.purpose}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">When to Use It</div>
                    <p className="mt-1 text-slate-600">{tech.whenToUse}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">Required Data Conditions</div>
                    <p className="mt-1 text-slate-600">{tech.requiredDataConditions}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">Expected Output</div>
                    <p className="mt-1 text-slate-600">{tech.expectedOutput}</p>
                  </div>
                  <div className="md:col-span-2">
                    <div className="font-semibold text-slate-800">Business Interpretation</div>
                    <p className="mt-1 text-slate-700">{tech.businessInterpretation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

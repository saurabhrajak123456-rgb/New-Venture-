import { useCallback, useState } from 'react';
import { Menu, Sparkles, Upload } from 'lucide-react';
import type { AIAnalysisResult, DatasetProfile, NavigationTab } from './types/analytics';
import type { SampleDatasetSpec } from './data/sampleDatasets';
import { parseUploadedFile } from './utils/datasetParser';
import { buildCompactSummary, profileDataset } from './utils/datasetProfiler';
import { Sidebar } from './components/Sidebar';
import { DashboardOverview } from './components/DashboardOverview';
import { DatasetUploadView } from './components/DatasetUploadView';
import { ProfilingChartsView } from './components/ProfilingChartsView';
import { DataQualityView } from './components/DataQualityView';
import { BusinessObjectivesView } from './components/BusinessObjectivesView';
import { AlgorithmRecommendationsView } from './components/AlgorithmRecommendationsView';
import { StatisticalAnalysisView } from './components/StatisticalAnalysisView';
import { BusinessInsightsView } from './components/BusinessInsightsView';
import { ReportsView } from './components/ReportsView';

const TAB_LABELS: Record<NavigationTab, string> = {
  dashboard: 'Dashboard',
  upload: 'Upload Dataset',
  profiling: 'Dataset Profiling',
  quality: 'Data Quality Analysis',
  objectives: 'Business Objectives',
  algorithms: 'AI Algorithm Recommendations',
  statistics: 'Statistical Analysis',
  insights: 'Business Insights',
  reports: 'Reports',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const [dataset, setDataset] = useState<DatasetProfile | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [isAnalyzingAI, setIsAnalyzingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [selectedObjectiveId, setSelectedObjectiveId] = useState<string | null>(null);
  const [isAddingCustomObjective, setIsAddingCustomObjective] = useState(false);
  const [customObjectiveError, setCustomObjectiveError] = useState<string | null>(null);

  const runGeminiAnalysis = useCallback(async (targetDataset: DatasetProfile) => {
    setIsAnalyzingAI(true);
    setAiError(null);
    try {
      const compactSummary = buildCompactSummary(targetDataset);
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datasetProfile: compactSummary }),
      });

      const payload = (await response.json()) as AIAnalysisResult & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || `Server error (${response.status})`);
      }

      setAiAnalysis(payload);
      if (payload.businessObjectives.length > 0) {
        setSelectedObjectiveId(payload.businessObjectives[0].id);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Gemini AI advisory service.';
      setAiError(msg);
    } finally {
      setIsAnalyzingAI(false);
    }
  }, []);

  const handleFileSelected = useCallback(
    async (file: File) => {
      setIsParsing(true);
      setParseError(null);
      setAiError(null);
      try {
        const parsed = await parseUploadedFile(file);
        const profiled = profileDataset({
          fileName: parsed.fileName,
          fileSizeBytes: parsed.fileSizeBytes,
          headers: parsed.headers,
          rows: parsed.rows,
          isSampleDataset: false,
          isLocalLiftSalonCaseStudy: false,
        });
        setDataset(profiled);
        setAiAnalysis(null);
        setSelectedObjectiveId(null);
        // Trigger Gemini AI analysis automatically after profiling completes
        void runGeminiAnalysis(profiled);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to parse uploaded dataset.';
        setParseError(msg);
      } finally {
        setIsParsing(false);
      }
    },
    [runGeminiAnalysis],
  );

  const handleSelectSample = useCallback(
    (sample: SampleDatasetSpec) => {
      setParseError(null);
      setAiError(null);
      const profiled = profileDataset({
        fileName: sample.fileName,
        fileSizeBytes: sample.approxSizeBytes,
        headers: sample.headers,
        rows: sample.rows,
        isSampleDataset: true,
        isLocalLiftSalonCaseStudy: sample.isLocalLiftSalonCaseStudy,
        sampleDisclaimer: sample.disclaimer,
      });
      setDataset(profiled);
      setAiAnalysis(null);
      setSelectedObjectiveId(null);
      setActiveTab('dashboard');
      void runGeminiAnalysis(profiled);
    },
    [runGeminiAnalysis],
  );

  const handleAddCustomObjective = useCallback(
    async (objectiveText: string) => {
      if (!dataset) return;
      setIsAddingCustomObjective(true);
      setCustomObjectiveError(null);
      try {
        const compactSummary = buildCompactSummary(dataset);
        const response = await fetch('/api/objective-deep-dive', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            datasetProfile: compactSummary,
            customObjective: objectiveText,
          }),
        });

        const payload = (await response.json()) as {
          objective?: AIAnalysisResult['businessObjectives'][number];
          recommendation?: AIAnalysisResult['algorithmRecommendations'][number];
          error?: string;
        };

        if (!response.ok || !payload.objective || !payload.recommendation) {
          throw new Error(payload.error || 'Failed to evaluate custom objective.');
        }

        const customId = `custom-${Date.now()}`;
        const newObjective = { ...payload.objective, id: customId };
        const newRecommendation = { ...payload.recommendation, objectiveId: customId };

        setAiAnalysis((prev) => {
          if (!prev) {
            return {
              generatedAt: new Date().toISOString(),
              modelUsed: 'Gemini 4 Flash',
              datasetSummary: {
                domainDetected: dataset.isLocalLiftSalonCaseStudy ? 'Local Salon Operations' : 'Tabular Business Data',
                analyticalReadiness: `Quality Score ${dataset.qualityScore}/100`,
                keyCharacteristicsSummary: `${dataset.totalRows} rows and ${dataset.totalColumns} columns profiled.`,
                targetVariableAssessment: `Custom objective evaluated: ${newObjective.suggestedTargetVariable}`,
              },
              businessObjectives: [newObjective],
              algorithmRecommendations: [newRecommendation],
              statisticalTechniques: [],
              businessInsights: {
                observedFindings: [],
                aiHypotheses: [],
                growthOpportunities: [],
                operationalImprovements: [],
                recommendedNextActions: [],
                localLiftSalonSpotlight: null,
              },
              reportNarrative: {
                executiveSummary: `Custom objective "${newObjective.title}" evaluated on ${dataset.fileName}.`,
                limitationsAndAssumptions: [newRecommendation.trainingAndEvaluationNotice],
                suggestedNextSteps: ['Review algorithm preprocessing steps and validate data splits.'],
              },
            };
          }
          return {
            ...prev,
            businessObjectives: [newObjective, ...prev.businessObjectives],
            algorithmRecommendations: [newRecommendation, ...prev.algorithmRecommendations],
          };
        });
        setSelectedObjectiveId(customId);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to evaluate custom objective.';
        setCustomObjectiveError(msg);
      } finally {
        setIsAddingCustomObjective(false);
      }
    },
    [dataset],
  );

  const handleSelectObjectiveForAlgorithms = (objectiveId: string) => {
    setSelectedObjectiveId(objectiveId);
    setActiveTab('algorithms');
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        dataset={dataset}
        isOpenMobile={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-medium text-slate-500 whitespace-nowrap shrink-0">LocalLift AI</span>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{TAB_LABELS[activeTab]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {dataset ? (
              <button
                type="button"
                disabled={isAnalyzingAI}
                onClick={() => void runGeminiAnalysis(dataset)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isAnalyzingAI ? 'Analyzing...' : aiAnalysis ? 'Re-run AI Advisor' : 'Run AI Advisor'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Dataset
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-8 lg:py-8">
          <div className="mx-auto max-w-[1260px]">
            {activeTab === 'dashboard' && (
              <DashboardOverview
                dataset={dataset}
                aiAnalysis={aiAnalysis}
                isAnalyzingAI={isAnalyzingAI}
                aiError={aiError}
                onNavigate={setActiveTab}
                onSelectSample={handleSelectSample}
                onRunAIAnalysis={() => dataset && void runGeminiAnalysis(dataset)}
              />
            )}

            {activeTab === 'upload' && (
              <DatasetUploadView
                dataset={dataset}
                isParsing={isParsing}
                parseError={parseError}
                onFileSelected={(file) => void handleFileSelected(file)}
                onSelectSample={handleSelectSample}
                onNavigateToProfiling={() => setActiveTab('profiling')}
                onRunAIAnalysis={() => dataset && void runGeminiAnalysis(dataset)}
                isAnalyzingAI={isAnalyzingAI}
              />
            )}

            {activeTab === 'profiling' && (
              <ProfilingChartsView dataset={dataset} onGoToUpload={() => setActiveTab('upload')} />
            )}

            {activeTab === 'quality' && (
              <DataQualityView dataset={dataset} onGoToUpload={() => setActiveTab('upload')} />
            )}

            {activeTab === 'objectives' && (
              <BusinessObjectivesView
                dataset={dataset}
                aiAnalysis={aiAnalysis}
                isAnalyzingAI={isAnalyzingAI}
                aiError={aiError}
                isAddingCustomObjective={isAddingCustomObjective}
                customObjectiveError={customObjectiveError}
                onRunAIAnalysis={() => dataset && void runGeminiAnalysis(dataset)}
                onAddCustomObjective={handleAddCustomObjective}
                onSelectObjectiveForAlgorithms={handleSelectObjectiveForAlgorithms}
                onGoToUpload={() => setActiveTab('upload')}
              />
            )}

            {activeTab === 'algorithms' && (
              <AlgorithmRecommendationsView
                dataset={dataset}
                aiAnalysis={aiAnalysis}
                selectedObjectiveId={selectedObjectiveId}
                onSelectObjectiveId={setSelectedObjectiveId}
                isAnalyzingAI={isAnalyzingAI}
                aiError={aiError}
                onRunAIAnalysis={() => dataset && void runGeminiAnalysis(dataset)}
                onGoToUpload={() => setActiveTab('upload')}
              />
            )}

            {activeTab === 'statistics' && (
              <StatisticalAnalysisView
                dataset={dataset}
                aiAnalysis={aiAnalysis}
                isAnalyzingAI={isAnalyzingAI}
                aiError={aiError}
                onRunAIAnalysis={() => dataset && void runGeminiAnalysis(dataset)}
                onGoToUpload={() => setActiveTab('upload')}
              />
            )}

            {activeTab === 'insights' && (
              <BusinessInsightsView
                dataset={dataset}
                aiAnalysis={aiAnalysis}
                isAnalyzingAI={isAnalyzingAI}
                aiError={aiError}
                onRunAIAnalysis={() => dataset && void runGeminiAnalysis(dataset)}
                onGoToUpload={() => setActiveTab('upload')}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                dataset={dataset}
                aiAnalysis={aiAnalysis}
                isAnalyzingAI={isAnalyzingAI}
                aiError={aiError}
                onRunAIAnalysis={() => dataset && void runGeminiAnalysis(dataset)}
                onGoToUpload={() => setActiveTab('upload')}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

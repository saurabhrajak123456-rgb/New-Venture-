export type ColumnSemanticType =
  | 'numerical'
  | 'categorical'
  | 'datetime'
  | 'boolean'
  | 'text'
  | 'identifier';

export interface HistogramBin {
  rangeLabel: string;
  min: number;
  max: number;
  count: number;
}

export interface CategoryFrequency {
  value: string;
  count: number;
  percentage: number;
}

export interface TimeSeriesPoint {
  period: string;
  count: number;
  sumValue?: number;
  avgValue?: number;
}

export interface ColumnProfile {
  name: string;
  index: number;
  inferredType: ColumnSemanticType;
  detectedFormats: string[];
  totalCount: number;
  nonNullCount: number;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  uniquePct: number;
  isIdentifier: boolean;
  isConstant: boolean;
  isHighCardinality: boolean;
  hasInconsistentFormatting: boolean;
  inconsistencyNotes: string[];
  // Numerical stats
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  q1?: number;
  q3?: number;
  iqr?: number;
  outlierCount?: number;
  outlierPct?: number;
  skewness?: number;
  zeroCount?: number;
  negativeCount?: number;
  histogramBins?: HistogramBin[];
  // Categorical / Boolean stats
  topValues?: CategoryFrequency[];
  isImbalanced?: boolean;
  dominantClassPct?: number;
  // Datetime stats
  minDate?: string;
  maxDate?: string;
  spanDays?: number;
  timeSeriesCounts?: TimeSeriesPoint[];
  // Text stats
  avgLength?: number;
  minLength?: number;
  maxLength?: number;
  sampleValues: string[];
}

export interface CorrelationEntry {
  colA: string;
  colB: string;
  r: number;
}

export interface QualityScoreBreakdown {
  completeness: { score: number; max: number; detail: string };
  uniqueness: { score: number; max: number; detail: string };
  consistency: { score: number; max: number; detail: string };
  statisticalHealth: { score: number; max: number; detail: string };
  structuralUsability: { score: number; max: number; detail: string };
}

export type IssueSeverity = 'critical' | 'warning' | 'info';

export type QualityIssueCategory =
  | 'Missing Values'
  | 'Duplicate Records'
  | 'Incorrect Data Types'
  | 'Outliers'
  | 'Inconsistent Formatting'
  | 'High-Cardinality Column'
  | 'Potentially Irrelevant Column'
  | 'Data Imbalance';

export interface DataQualityIssue {
  id: string;
  category: QualityIssueCategory;
  severity: IssueSeverity;
  issue: string;
  affectedColumn: string;
  whyItMatters: string;
  recommendedPreprocessing: string;
  potentialImpact: string;
  affectedCount: number;
  affectedPct: number;
}

export interface DatasetProfile {
  datasetId: string;
  fileName: string;
  fileSizeBytes: number;
  isSampleDataset: boolean;
  isLocalLiftSalonCaseStudy: boolean;
  sampleDisclaimer?: string;
  totalRows: number;
  totalColumns: number;
  duplicateRows: number;
  duplicatePct: number;
  overallMissingPct: number;
  qualityScore: number;
  qualityTier: 'Production Ready' | 'Needs Light Cleaning' | 'Moderate Remediation Needed' | 'Significant Data Quality Risks';
  qualityBreakdown: QualityScoreBreakdown;
  qualityIssues: DataQualityIssue[];
  columns: ColumnProfile[];
  correlationColumns: string[];
  correlations: CorrelationEntry[];
  previewRows: Record<string, string | number | boolean | null>[];
  rawRows: Record<string, unknown>[];
  profiledAt: string;
}

// Compact payload sent to Gemini API (never uploads unnecessary raw row dumps)
export interface CompactColumnSummary {
  name: string;
  inferredType: ColumnSemanticType;
  missingPct: number;
  uniqueCount: number;
  uniquePct: number;
  isIdentifier: boolean;
  isConstant: boolean;
  isHighCardinality: boolean;
  hasInconsistentFormatting: boolean;
  inconsistencyNotes: string[];
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  outlierCount?: number;
  skewness?: number;
  topValues?: CategoryFrequency[];
  isImbalanced?: boolean;
  minDate?: string;
  maxDate?: string;
  spanDays?: number;
  sampleValues: string[];
}

export interface CompactDatasetSummary {
  fileName: string;
  isSampleDataset: boolean;
  isLocalLiftSalonCaseStudy: boolean;
  totalRows: number;
  totalColumns: number;
  duplicateRows: number;
  duplicatePct: number;
  overallMissingPct: number;
  qualityScore: number;
  topQualityIssues: Array<{
    category: string;
    affectedColumn: string;
    severity: string;
    issue: string;
  }>;
  columns: CompactColumnSummary[];
  strongCorrelations: CorrelationEntry[];
  samplePreviewRows: Record<string, string | number | boolean | null>[];
}

export interface BusinessObjective {
  id: string;
  title: string;
  analyticalTaskType: string;
  isSupervised: boolean;
  businessProblem: string;
  suggestedTargetVariable: string;
  relevantInputVariables: string[];
  whySuitable: string;
  businessValue: string;
}

export interface RankedAlgorithm {
  rank: number;
  algorithmName: string;
  suitabilityTier: 'Best Suited' | 'Strong Alternative' | 'Conditional / Specialized';
  whyRecommended: string;
  whyLessSuitableThanTop: string;
  preprocessingRequirements: string[];
  expectedBusinessApplications: string[];
  limitationsAndAssumptions: string[];
  evaluationMetrics: string[];
}

export interface ObjectiveAlgorithmRecommendation {
  objectiveId: string;
  objectiveTitle: string;
  analyticalTaskType: string;
  bestSuitedAlgorithm: string;
  bestAlgorithmJustification: string;
  datasetFactorsConsidered: string[];
  rankedAlgorithms: RankedAlgorithm[];
  trainingAndEvaluationNotice: string;
}

export interface StatisticalTechnique {
  techniqueName: string;
  category: string;
  applicableColumns: string[];
  purpose: string;
  whenToUse: string;
  requiredDataConditions: string;
  expectedOutput: string;
  businessInterpretation: string;
}

export interface ObservedFinding {
  title: string;
  category: 'Pattern' | 'Relationship' | 'Customer Behaviour' | 'Revenue & Sales' | 'Risk Indicator';
  finding: string;
  evidenceMetric: string;
}

export interface AIHypothesis {
  title: string;
  hypothesis: string;
  rationale: string;
  recommendedValidation: string;
}

export interface OperationalImprovement {
  title: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
}

export interface RecommendedAction {
  stepNumber: number;
  action: string;
  ownerRole: string;
  timeframe: string;
}

export interface BusinessInsightsSection {
  observedFindings: ObservedFinding[];
  aiHypotheses: AIHypothesis[];
  growthOpportunities: Array<{
    title: string;
    description: string;
    expectedImpact: string;
  }>;
  operationalImprovements: OperationalImprovement[];
  recommendedNextActions: RecommendedAction[];
  localLiftSalonSpotlight?: {
    conversionDrivers: string;
    bookingPatterns: string;
    revenueTrends: string;
    customerSegments: string;
    churnAndFollowUp: string;
  } | null;
}

export interface AIAnalysisResult {
  generatedAt: string;
  modelUsed: string;
  datasetSummary: {
    domainDetected: string;
    analyticalReadiness: string;
    keyCharacteristicsSummary: string;
    targetVariableAssessment: string;
  };
  businessObjectives: BusinessObjective[];
  algorithmRecommendations: ObjectiveAlgorithmRecommendation[];
  statisticalTechniques: StatisticalTechnique[];
  businessInsights: BusinessInsightsSection;
  reportNarrative: {
    executiveSummary: string;
    limitationsAndAssumptions: string[];
    suggestedNextSteps: string[];
  };
}

export type NavigationTab =
  | 'dashboard'
  | 'upload'
  | 'profiling'
  | 'quality'
  | 'objectives'
  | 'algorithms'
  | 'statistics'
  | 'insights'
  | 'reports';

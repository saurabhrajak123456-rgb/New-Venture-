import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type { AIAnalysisResult, CompactDatasetSummary, ObjectiveAlgorithmRecommendation } from './src/types/analytics.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      // Do not retry auth, invalid key, or bad request errors
      if (status === 400 || status === 401 || status === 403 || status === 404) {
        throw err;
      }
      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 800 * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
}

function validateCompactSummary(body: unknown): { valid: true; summary: CompactDatasetSummary; customObjective?: string } | { valid: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body must be a JSON object.' };
  }
  const payload = body as Record<string, unknown>;
  const summary = payload.datasetProfile as CompactDatasetSummary | undefined;
  if (!summary || typeof summary !== 'object') {
    return { valid: false, error: 'Missing datasetProfile object in request body.' };
  }
  if (typeof summary.fileName !== 'string' || !Array.isArray(summary.columns) || summary.columns.length === 0) {
    return { valid: false, error: 'datasetProfile must contain a valid fileName and non-empty columns array.' };
  }
  if (summary.columns.length > 250) {
    return { valid: false, error: 'Dataset profile exceeds maximum supported 250 columns for AI analysis.' };
  }
  const customObjective = typeof payload.customObjective === 'string' ? payload.customObjective.trim().slice(0, 600) : undefined;
  return { valid: true, summary, customObjective };
}

const objectiveAlgorithmSchema = {
  type: Type.OBJECT,
  properties: {
    objectiveId: { type: Type.STRING },
    objectiveTitle: { type: Type.STRING },
    analyticalTaskType: { type: Type.STRING },
    bestSuitedAlgorithm: { type: Type.STRING },
    bestAlgorithmJustification: { type: Type.STRING },
    datasetFactorsConsidered: { type: Type.ARRAY, items: { type: Type.STRING } },
    trainingAndEvaluationNotice: { type: Type.STRING },
    rankedAlgorithms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          rank: { type: Type.INTEGER },
          algorithmName: { type: Type.STRING },
          suitabilityTier: { type: Type.STRING },
          whyRecommended: { type: Type.STRING },
          whyLessSuitableThanTop: { type: Type.STRING },
          preprocessingRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
          expectedBusinessApplications: { type: Type.ARRAY, items: { type: Type.STRING } },
          limitationsAndAssumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
          evaluationMetrics: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'rank',
          'algorithmName',
          'suitabilityTier',
          'whyRecommended',
          'whyLessSuitableThanTop',
          'preprocessingRequirements',
          'expectedBusinessApplications',
          'limitationsAndAssumptions',
          'evaluationMetrics',
        ],
      },
    },
  },
  required: [
    'objectiveId',
    'objectiveTitle',
    'analyticalTaskType',
    'bestSuitedAlgorithm',
    'bestAlgorithmJustification',
    'datasetFactorsConsidered',
    'trainingAndEvaluationNotice',
    'rankedAlgorithms',
  ],
};

const fullAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    datasetSummary: {
      type: Type.OBJECT,
      properties: {
        domainDetected: { type: Type.STRING },
        analyticalReadiness: { type: Type.STRING },
        keyCharacteristicsSummary: { type: Type.STRING },
        targetVariableAssessment: { type: Type.STRING },
      },
      required: ['domainDetected', 'analyticalReadiness', 'keyCharacteristicsSummary', 'targetVariableAssessment'],
    },
    businessObjectives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          analyticalTaskType: { type: Type.STRING },
          isSupervised: { type: Type.BOOLEAN },
          businessProblem: { type: Type.STRING },
          suggestedTargetVariable: { type: Type.STRING },
          relevantInputVariables: { type: Type.ARRAY, items: { type: Type.STRING } },
          whySuitable: { type: Type.STRING },
          businessValue: { type: Type.STRING },
        },
        required: [
          'id',
          'title',
          'analyticalTaskType',
          'isSupervised',
          'businessProblem',
          'suggestedTargetVariable',
          'relevantInputVariables',
          'whySuitable',
          'businessValue',
        ],
      },
    },
    algorithmRecommendations: {
      type: Type.ARRAY,
      items: objectiveAlgorithmSchema,
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          category: { type: Type.STRING },
          applicableColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
          purpose: { type: Type.STRING },
          whenToUse: { type: Type.STRING },
          requiredDataConditions: { type: Type.STRING },
          expectedOutput: { type: Type.STRING },
          businessInterpretation: { type: Type.STRING },
        },
        required: [
          'techniqueName',
          'category',
          'applicableColumns',
          'purpose',
          'whenToUse',
          'requiredDataConditions',
          'expectedOutput',
          'businessInterpretation',
        ],
      },
    },
    businessInsights: {
      type: Type.OBJECT,
      properties: {
        observedFindings: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              finding: { type: Type.STRING },
              evidenceMetric: { type: Type.STRING },
            },
            required: ['title', 'category', 'finding', 'evidenceMetric'],
          },
        },
        aiHypotheses: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              hypothesis: { type: Type.STRING },
              rationale: { type: Type.STRING },
              recommendedValidation: { type: Type.STRING },
            },
            required: ['title', 'hypothesis', 'rationale', 'recommendedValidation'],
          },
        },
        growthOpportunities: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              expectedImpact: { type: Type.STRING },
            },
            required: ['title', 'description', 'expectedImpact'],
          },
        },
        operationalImprovements: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              priority: { type: Type.STRING },
            },
            required: ['title', 'description', 'priority'],
          },
        },
        recommendedNextActions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              stepNumber: { type: Type.INTEGER },
              action: { type: Type.STRING },
              ownerRole: { type: Type.STRING },
              timeframe: { type: Type.STRING },
            },
            required: ['stepNumber', 'action', 'ownerRole', 'timeframe'],
          },
        },
        localLiftSalonSpotlight: {
          type: Type.OBJECT,
          nullable: true,
          properties: {
            conversionDrivers: { type: Type.STRING },
            bookingPatterns: { type: Type.STRING },
            revenueTrends: { type: Type.STRING },
            customerSegments: { type: Type.STRING },
            churnAndFollowUp: { type: Type.STRING },
          },
          required: ['conversionDrivers', 'bookingPatterns', 'revenueTrends', 'customerSegments', 'churnAndFollowUp'],
        },
      },
      required: [
        'observedFindings',
        'aiHypotheses',
        'growthOpportunities',
        'operationalImprovements',
        'recommendedNextActions',
      ],
    },
    reportNarrative: {
      type: Type.OBJECT,
      properties: {
        executiveSummary: { type: Type.STRING },
        limitationsAndAssumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
        suggestedNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['executiveSummary', 'limitationsAndAssumptions', 'suggestedNextSteps'],
    },
  },
  required: [
    'datasetSummary',
    'businessObjectives',
    'algorithmRecommendations',
    'statisticalTechniques',
    'businessInsights',
    'reportNarrative',
  ],
};

function formatGeminiError(err: unknown): { statusCode: number; message: string } {
  const errObj = err as { status?: number; message?: string };
  const msg = errObj?.message || 'Unexpected error communicating with Gemini AI.';
  const status = errObj?.status;

  if (msg.includes('GEMINI_API_KEY is not configured')) {
    return { statusCode: 400, message: msg };
  }
  if (status === 403 || status === 401 || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    return {
      statusCode: 403,
      message: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      statusCode: 429,
      message: 'Gemini API quota reached. Please wait briefly or verify your quota in Settings > Secrets.',
    };
  }
  return { statusCode: 500, message: msg };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'LocalLift AI Advisor API' });
  });

  app.post('/api/analyze', async (req, res) => {
    const validation = validateCompactSummary(req.body);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const { summary, customObjective } = validation;

    try {
      const ai = getGeminiClient();

      const systemInstruction = `You are LocalLift AI — Smart Business Analytics Advisor, an expert Principal Data Scientist, Machine Learning Architect, and Business Strategy Consultant.

Your task is to analyze the provided structured dataset profile and produce tailored, rigorous, dataset-specific analytical recommendations in valid JSON.

CRITICAL RULES:
1. Ground EVERY recommendation in the actual columns, row count, data types, missing value percentages, class imbalance, skewness, outliers, date spans, and correlations present in the dataset profile. NEVER use generic boilerplate.
2. For Business Objectives: Discover 4 to 5 high-impact analytical objectives suited to this exact dataset. If there is no clear supervised target column, explicitly recommend unsupervised, clustering, anomaly detection, association rule mining, or exploratory methods and set suggestedTargetVariable to "None — Unsupervised / Exploratory" (never invent a fake target). Include a dedicated objective if the user provided a custom objective.
3. For Machine Learning Algorithm Recommendations: Provide one complete ObjectiveAlgorithmRecommendation entry for EVERY business objective identified (matching objectiveId and objectiveTitle). Consider dataset size (${summary.totalRows} rows, ${summary.totalColumns} cols), feature types, missingness, class imbalance, nonlinearity, time patterns, interpretability, and compute cost. Recommend established AND specialized algorithms when appropriate (e.g., CatBoost for high-cardinality categoricals, Isolation Forest / Local Outlier Factor for anomalies, Cox/Survival or Prophet/SARIMAX for time patterns, HDBSCAN/GMM/K-Prototypes for mixed-type clustering, Quantile Regression for skewed targets, SMOTE/Focal-Loss-aware LightGBM for severe imbalance). Rank 3 to 4 algorithms per objective from Rank 1 (Best Suited) down, explaining why Rank 1 wins and specifically why each alternative is less suitable on THIS dataset.
4. HONESTY REQUIREMENT: Explicitly state in trainingAndEvaluationNotice that these are analytical recommendations based on dataset profiling and that no ML models have been trained, cross-validated, or evaluated yet. Never fabricate accuracy/RMSE/AUC scores!
5. For Statistical Techniques: Recommend 5 to 7 specific statistical tests and analytical techniques matching the actual column types present (e.g., Chi-Square only if categorical pairs exist, Spearman/Pearson correlation only if numerical columns exist, Mann-Whitney U / Kruskal-Wallis if skewed numerical + categorical groups exist, STL/ACF time-series decomposition if datetime columns exist).
6. For Business Insights: Strictly separate "observedFindings" (facts directly evidenced by numbers in the profile) from "aiHypotheses" (plausible business hypotheses to validate).
7. If isLocalLiftSalonCaseStudy is true (or dataset relates to salon enquiries/bookings), populate localLiftSalonSpotlight with concrete, actionable salon workflow insights covering conversion drivers, booking patterns, revenue trends, customer segments, and churn/follow-up effectiveness. Otherwise set localLiftSalonSpotlight to null.
8. Be concise, practical, and executive-ready.`;

      const userPrompt = `Analyze this structured dataset profile and generate the complete LocalLift AI advisory report:

${customObjective ? `USER CUSTOM ANALYTICAL OBJECTIVE REQUESTED: "${customObjective}"\nMake sure one of your businessObjectives and algorithmRecommendations directly addresses this custom objective.\n\n` : ''}DATASET PROFILE JSON:
${JSON.stringify(summary, null, 2)}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: fullAnalysisSchema,
          },
        }),
      );

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini AI returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Omit<AIAnalysisResult, 'generatedAt' | 'modelUsed'>;

      if (
        !parsed.datasetSummary ||
        !Array.isArray(parsed.businessObjectives) ||
        !Array.isArray(parsed.algorithmRecommendations) ||
        !Array.isArray(parsed.statisticalTechniques) ||
        !parsed.businessInsights
      ) {
        res.status(502).json({ error: 'Gemini AI returned an incomplete analysis structure. Please retry.' });
        return;
      }

      const result: AIAnalysisResult = {
        ...parsed,
        generatedAt: new Date().toISOString(),
        modelUsed: 'Gemini 4 Flash',
      };

      res.json(result);
    } catch (err) {
      const { statusCode, message } = formatGeminiError(err);
      console.error('[LocalLift AI /api/analyze error]:', err);
      res.status(statusCode).json({ error: message });
    }
  });

  app.post('/api/objective-deep-dive', async (req, res) => {
    const validation = validateCompactSummary(req.body);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const { summary, customObjective } = validation;
    if (!customObjective) {
      res.status(400).json({ error: 'Please provide a customObjective description to analyze.' });
      return;
    }

    try {
      const ai = getGeminiClient();

      const customSchema = {
        type: Type.OBJECT,
        properties: {
          objective: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              analyticalTaskType: { type: Type.STRING },
              isSupervised: { type: Type.BOOLEAN },
              businessProblem: { type: Type.STRING },
              suggestedTargetVariable: { type: Type.STRING },
              relevantInputVariables: { type: Type.ARRAY, items: { type: Type.STRING } },
              whySuitable: { type: Type.STRING },
              businessValue: { type: Type.STRING },
            },
            required: [
              'id',
              'title',
              'analyticalTaskType',
              'isSupervised',
              'businessProblem',
              'suggestedTargetVariable',
              'relevantInputVariables',
              'whySuitable',
              'businessValue',
            ],
          },
          recommendation: objectiveAlgorithmSchema,
        },
        required: ['objective', 'recommendation'],
      };

      const prompt = `A user uploaded "${summary.fileName}" (${summary.totalRows} rows, ${summary.totalColumns} columns) and asked to evaluate this specific analytical objective:
"${customObjective}"

Evaluate feasibility against the actual dataset columns and statistics below. If the dataset lacks a direct target variable for this request, propose the closest valid unsupervised, proxy, or exploratory formulation and explain why. Rank 3 to 4 algorithms specifically suited to this objective and dataset characteristics. Explicitly clarify that no model has been trained or evaluated yet.

DATASET PROFILE JSON:
${JSON.stringify(summary, null, 2)}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: {
            systemInstruction:
              'You are LocalLift AI, a senior ML architect. Evaluate custom analytical objectives strictly against the actual uploaded dataset profile and return structured JSON.',
            responseMimeType: 'application/json',
            responseSchema: customSchema,
          },
        }),
      );

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini AI returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        objective: AIAnalysisResult['businessObjectives'][number];
        recommendation: ObjectiveAlgorithmRecommendation;
      };

      res.json(parsed);
    } catch (err) {
      const { statusCode, message } = formatGeminiError(err);
      console.error('[LocalLift AI /api/objective-deep-dive error]:', err);
      res.status(statusCode).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LocalLift AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

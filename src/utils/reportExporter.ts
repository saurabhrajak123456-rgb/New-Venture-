import { jsPDF } from 'jspdf';
import type { AIAnalysisResult, DatasetProfile } from '../types/analytics';
import { formatBytes } from './datasetProfiler';

function csvEscape(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportAnalyticsReportCSV(dataset: DatasetProfile, aiAnalysis: AIAnalysisResult | null): void {
  const rows: string[][] = [];

  rows.push(['LOCALLIFT AI — SMART BUSINESS ANALYTICS REPORT']);
  rows.push(['Generated At', new Date().toISOString()]);
  rows.push(['Dataset File', dataset.fileName]);
  if (dataset.isSampleDataset && dataset.sampleDisclaimer) {
    rows.push(['Notice', dataset.sampleDisclaimer]);
  }
  rows.push([]);

  // 1 & 2. Dataset Overview & Structure
  rows.push(['SECTION 1 & 2: DATASET OVERVIEW & STRUCTURE']);
  rows.push(['Total Rows', String(dataset.totalRows)]);
  rows.push(['Total Columns', String(dataset.totalColumns)]);
  rows.push(['File Size', formatBytes(dataset.fileSizeBytes)]);
  rows.push(['Duplicate Rows', `${dataset.duplicateRows} (${dataset.duplicatePct}%)`]);
  rows.push(['Overall Missing Rate', `${dataset.overallMissingPct}%`]);
  rows.push(['Data Quality Score', `${dataset.qualityScore}/100 (${dataset.qualityTier})`]);
  if (aiAnalysis) {
    rows.push(['Detected Domain', aiAnalysis.datasetSummary.domainDetected]);
    rows.push(['Analytical Readiness', aiAnalysis.datasetSummary.analyticalReadiness]);
    rows.push(['Executive Summary', aiAnalysis.reportNarrative.executiveSummary]);
  }
  rows.push([]);

  // 3 & 5. Column Descriptions, Data Types & Missing-Value Analysis
  rows.push(['SECTION 3 & 5: COLUMN DESCRIPTIONS, TYPES & MISSING-VALUE ANALYSIS']);
  rows.push([
    'Column Name',
    'Inferred Type',
    'Missing Count',
    'Missing %',
    'Unique Count',
    'Unique %',
    'Min',
    'Max',
    'Mean',
    'Median',
    'Std Dev',
    'Outliers',
    'Notes',
  ]);
  for (const col of dataset.columns) {
    rows.push([
      col.name,
      col.inferredType,
      String(col.missingCount),
      `${col.missingPct}%`,
      String(col.uniqueCount),
      `${col.uniquePct}%`,
      col.min !== undefined ? String(col.min) : col.minDate ?? '',
      col.max !== undefined ? String(col.max) : col.maxDate ?? '',
      col.mean !== undefined ? String(col.mean) : '',
      col.median !== undefined ? String(col.median) : '',
      col.stdDev !== undefined ? String(col.stdDev) : '',
      col.outlierCount !== undefined ? String(col.outlierCount) : '',
      col.inconsistencyNotes.join('; ') || (col.isIdentifier ? 'Identifier column' : ''),
    ]);
  }
  rows.push([]);

  // 4. Data Quality Findings
  rows.push(['SECTION 4: DATA QUALITY FINDINGS']);
  rows.push(['Severity', 'Category', 'Affected Column', 'Issue', 'Why It Matters', 'Recommended Preprocessing', 'Potential Impact']);
  for (const dq of dataset.qualityIssues) {
    rows.push([
      dq.severity,
      dq.category,
      dq.affectedColumn,
      dq.issue,
      dq.whyItMatters,
      dq.recommendedPreprocessing,
      dq.potentialImpact,
    ]);
  }
  rows.push([]);

  if (aiAnalysis) {
    // 6. Possible Analytical Objectives
    rows.push(['SECTION 6: POSSIBLE ANALYTICAL OBJECTIVES']);
    rows.push(['Title', 'Task Type', 'Supervised', 'Suggested Target', 'Input Variables', 'Business Problem', 'Business Value']);
    for (const obj of aiAnalysis.businessObjectives) {
      rows.push([
        obj.title,
        obj.analyticalTaskType,
        obj.isSupervised ? 'Yes' : 'No (Unsupervised)',
        obj.suggestedTargetVariable,
        obj.relevantInputVariables.join('; '),
        obj.businessProblem,
        obj.businessValue,
      ]);
    }
    rows.push([]);

    // 7 & 8. Recommended ML Algorithms & Best-Suited Justification
    rows.push(['SECTION 7 & 8: RECOMMENDED MACHINE LEARNING ALGORITHMS']);
    rows.push([
      'Objective',
      'Best-Suited Algorithm',
      'Rank',
      'Algorithm Name',
      'Suitability Tier',
      'Why Recommended',
      'Why Alternative Less Suitable',
      'Preprocessing',
      'Evaluation Metrics',
      'Business Applications',
      'Limitations',
    ]);
    for (const rec of aiAnalysis.algorithmRecommendations) {
      for (const algo of rec.rankedAlgorithms) {
        rows.push([
          rec.objectiveTitle,
          rec.bestSuitedAlgorithm,
          String(algo.rank),
          algo.algorithmName,
          algo.suitabilityTier,
          algo.whyRecommended,
          algo.whyLessSuitableThanTop,
          algo.preprocessingRequirements.join('; '),
          algo.evaluationMetrics.join('; '),
          algo.expectedBusinessApplications.join('; '),
          algo.limitationsAndAssumptions.join('; '),
        ]);
      }
    }
    rows.push([]);

    // 9. Recommended Statistical Techniques
    rows.push(['SECTION 9: RECOMMENDED STATISTICAL TECHNIQUES']);
    rows.push(['Technique', 'Category', 'Applicable Columns', 'Purpose', 'When to Use', 'Required Conditions', 'Expected Output', 'Business Interpretation']);
    for (const tech of aiAnalysis.statisticalTechniques) {
      rows.push([
        tech.techniqueName,
        tech.category,
        tech.applicableColumns.join('; '),
        tech.purpose,
        tech.whenToUse,
        tech.requiredDataConditions,
        tech.expectedOutput,
        tech.businessInterpretation,
      ]);
    }
    rows.push([]);

    // 10 & 11. Business Applications & Expected Outcomes
    rows.push(['SECTION 10 & 11: OBSERVED FINDINGS, HYPOTHESES & GROWTH OPPORTUNITIES']);
    rows.push(['Type', 'Category/Metric', 'Title', 'Detail']);
    for (const f of aiAnalysis.businessInsights.observedFindings) {
      rows.push(['Observed Finding', `${f.category} (${f.evidenceMetric})`, f.title, f.finding]);
    }
    for (const h of aiAnalysis.businessInsights.aiHypotheses) {
      rows.push(['AI Hypothesis', 'Requires Validation', h.title, `${h.hypothesis} | Validation: ${h.recommendedValidation}`]);
    }
    for (const g of aiAnalysis.businessInsights.growthOpportunities) {
      rows.push(['Growth Opportunity', g.expectedImpact, g.title, g.description]);
    }
    rows.push([]);

    // 12 & 13. Limitations, Assumptions & Suggested Next Steps
    rows.push(['SECTION 12 & 13: LIMITATIONS, ASSUMPTIONS & NEXT STEPS']);
    for (const lim of aiAnalysis.reportNarrative.limitationsAndAssumptions) {
      rows.push(['Limitation / Assumption', lim]);
    }
    for (const step of aiAnalysis.reportNarrative.suggestedNextSteps) {
      rows.push(['Suggested Next Step', step]);
    }
  }

  const csvContent = rows.map((r) => r.map(csvEscape).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const baseName = dataset.fileName.replace(/\.[^.]+$/, '');
  a.href = url;
  a.download = `${baseName}_locallift_analytics_report.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAnalyticsReportPDF(dataset: DatasetProfile, aiAnalysis: AIAnalysisResult | null): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 40) => {
    if (y + needed > pageHeight - 50) {
      doc.addPage();
      y = 52;
    }
  };

  const addSectionHeader = (title: string) => {
    ensureSpace(44);
    y += 10;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 18;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin, y);
    y += 16;
  };

  const addBodyText = (text: string, boldPrefix?: string) => {
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const fullText = boldPrefix ? `${boldPrefix} ${text}` : text;
    const lines = doc.splitTextToSize(fullText, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(16);
      doc.setFont('helvetica', boldPrefix && line.startsWith(boldPrefix.slice(0, 8)) ? 'bold' : 'normal');
      doc.text(line, margin, y);
      y += 13.5;
    }
    y += 4;
  };

  // Cover Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 86, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('LocalLift AI — Analytical Advisory Report', margin, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Smart Business Analytics Advisor  |  Dataset: ${dataset.fileName}  |  Generated: ${new Date().toLocaleDateString()}`,
    margin,
    62,
  );
  y = 112;

  if (dataset.isSampleDataset && dataset.sampleDisclaimer) {
    addBodyText(dataset.sampleDisclaimer, 'DEMONSTRATION DATA NOTICE:');
  }

  // 1. Dataset Overview
  addSectionHeader('1. Dataset Overview');
  addBodyText(
    `File "${dataset.fileName}" (${formatBytes(dataset.fileSizeBytes)}) contains ${dataset.totalRows.toLocaleString()} rows across ${dataset.totalColumns} columns. Overall missingness is ${dataset.overallMissingPct}% with ${dataset.duplicateRows} duplicate rows (${dataset.duplicatePct}%). Automated Data Quality Score: ${dataset.qualityScore}/100 (${dataset.qualityTier}).`,
  );
  if (aiAnalysis) {
    addBodyText(aiAnalysis.reportNarrative.executiveSummary, 'Executive Summary:');
  }

  // 2. Dataset Structure
  addSectionHeader('2. Dataset Structure');
  const numCols = dataset.columns.filter((c) => c.inferredType === 'numerical').length;
  const catCols = dataset.columns.filter((c) => c.inferredType === 'categorical' || c.inferredType === 'boolean').length;
  const dateCols = dataset.columns.filter((c) => c.inferredType === 'datetime').length;
  const idCols = dataset.columns.filter((c) => c.inferredType === 'identifier').length;
  addBodyText(
    `Schema Composition: ${numCols} numerical, ${catCols} categorical/boolean, ${dateCols} date/time, and ${idCols} identifier column(s).`,
  );

  // 3. Column Descriptions and Data Types
  addSectionHeader('3. Column Descriptions & Data Types');
  for (const col of dataset.columns) {
    const statSnippet =
      col.inferredType === 'numerical'
        ? `Range [${col.min}..${col.max}], Mean ${col.mean}, Median ${col.median}, StdDev ${col.stdDev}, Outliers ${col.outlierCount}`
        : col.inferredType === 'datetime'
          ? `Date Span ${col.minDate} to ${col.maxDate} (${col.spanDays} days)`
          : col.topValues?.[0]
            ? `Top value "${col.topValues[0].value}" (${col.topValues[0].percentage}%)`
            : `Unique ${col.uniqueCount}`;
    addBodyText(`${col.inferredType.toUpperCase()} · Missing ${col.missingPct}% · Unique ${col.uniqueCount} · ${statSnippet}`, `${col.name}:`);
  }

  // 4. Data Quality Findings
  addSectionHeader('4. Data Quality Findings');
  if (dataset.qualityIssues.length === 0) {
    addBodyText('No critical or moderate data quality issues detected.');
  } else {
    for (const issue of dataset.qualityIssues.slice(0, 14)) {
      addBodyText(
        `[${issue.severity.toUpperCase()}] ${issue.issue} — Preprocessing: ${issue.recommendedPreprocessing}`,
        `${issue.affectedColumn}:`,
      );
    }
  }

  // 5. Missing-Value Analysis
  addSectionHeader('5. Missing-Value Analysis');
  const missingCols = dataset.columns.filter((c) => c.missingCount > 0);
  if (missingCols.length === 0) {
    addBodyText('Zero missing values were detected across all columns.');
  } else {
    for (const mc of missingCols) {
      addBodyText(`${mc.missingCount} missing cells (${mc.missingPct}% of rows).`, `${mc.name}:`);
    }
  }

  if (aiAnalysis) {
    // 6. Possible Analytical Objectives
    addSectionHeader('6. Possible Analytical Objectives');
    for (const obj of aiAnalysis.businessObjectives) {
      addBodyText(
        `[${obj.analyticalTaskType}] Target: ${obj.suggestedTargetVariable} | Inputs: ${obj.relevantInputVariables.join(', ')}. Problem: ${obj.businessProblem} Business Value: ${obj.businessValue}`,
        `${obj.title}:`,
      );
    }

    // 7 & 8. Recommended ML Algorithms & Best-Suited Algorithm
    addSectionHeader('7 & 8. Recommended ML Algorithms & Best-Suited Justification');
    for (const rec of aiAnalysis.algorithmRecommendations) {
      addBodyText(
        `Best-Suited: ${rec.bestSuitedAlgorithm}. ${rec.bestAlgorithmJustification}`,
        `Objective — ${rec.objectiveTitle}:`,
      );
      for (const algo of rec.rankedAlgorithms) {
        addBodyText(
          `${algo.whyRecommended} | Preprocessing: ${algo.preprocessingRequirements.join('; ')} | Metrics: ${algo.evaluationMetrics.join(', ')}`,
          `Rank #${algo.rank} ${algo.algorithmName}:`,
        );
      }
      addBodyText(rec.trainingAndEvaluationNotice, 'Model Training Status:');
    }

    // 9. Recommended Statistical Techniques
    addSectionHeader('9. Recommended Statistical Techniques');
    for (const tech of aiAnalysis.statisticalTechniques) {
      addBodyText(
        `Columns: ${tech.applicableColumns.join(', ')}. Purpose: ${tech.purpose} Interpretation: ${tech.businessInterpretation}`,
        `${tech.techniqueName} (${tech.category}):`,
      );
    }

    // 10 & 11. Business Applications & Expected Outcomes
    addSectionHeader('10 & 11. Business Applications & Expected Outcomes');
    for (const f of aiAnalysis.businessInsights.observedFindings) {
      addBodyText(`[Observed · ${f.evidenceMetric}] ${f.finding}`, `${f.title}:`);
    }
    for (const h of aiAnalysis.businessInsights.aiHypotheses) {
      addBodyText(`[AI Hypothesis] ${h.hypothesis} Validation: ${h.recommendedValidation}`, `${h.title}:`);
    }
    for (const g of aiAnalysis.businessInsights.growthOpportunities) {
      addBodyText(`${g.description} (Expected Outcome: ${g.expectedImpact})`, `${g.title}:`);
    }

    // 12. Limitations and Assumptions
    addSectionHeader('12. Limitations & Assumptions');
    for (const lim of aiAnalysis.reportNarrative.limitationsAndAssumptions) {
      addBodyText(`• ${lim}`);
    }

    // 13. Suggested Next Steps
    addSectionHeader('13. Suggested Next Steps');
    aiAnalysis.reportNarrative.suggestedNextSteps.forEach((step, idx) => {
      addBodyText(`${idx + 1}. ${step}`);
    });
  }

  // Page numbers
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`LocalLift AI — Smart Business Analytics Advisor`, margin, pageHeight - 24);
    doc.text(`Page ${p} of ${pageCount}`, pageWidth - margin - 55, pageHeight - 24);
  }

  const baseName = dataset.fileName.replace(/\.[^.]+$/, '');
  doc.save(`${baseName}_locallift_analytics_report.pdf`);
}

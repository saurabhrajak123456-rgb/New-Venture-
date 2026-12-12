import React, { useRef, useState } from 'react';
import {
  Upload,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Database,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import type { DatasetProfile } from '../types/analytics';
import { SAMPLE_DATASETS, type SampleDatasetSpec } from '../data/sampleDatasets';
import { formatBytes } from '../utils/datasetProfiler';

interface DatasetUploadViewProps {
  dataset: DatasetProfile | null;
  isParsing: boolean;
  parseError: string | null;
  onFileSelected: (file: File) => void;
  onSelectSample: (sample: SampleDatasetSpec) => void;
  onNavigateToProfiling: () => void;
  onRunAIAnalysis: () => void;
  isAnalyzingAI: boolean;
}

export const DatasetUploadView: React.FC<DatasetUploadViewProps> = ({
  dataset,
  isParsing,
  parseError,
  onFileSelected,
  onSelectSample,
  onNavigateToProfiling,
  onRunAIAnalysis,
  isAnalyzingAI,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      {/* Page Heading */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">Upload Dataset</h1>
          <p className="mt-1 text-sm text-slate-600">
            Import a CSV or Excel workbook (.xlsx, .xls) for instant automated profiling, quality scoring, and Gemini AI advisory.
          </p>
        </div>
      </div>

      {/* Error Banner */}
      {parseError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <div className="font-semibold">Unable to Process File</div>
            <p className="mt-0.5 text-red-800">{parseError}</p>
          </div>
        </div>
      )}

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed bg-white p-8 text-center transition-colors duration-150 ${
          isDragging ? 'border-blue-600 bg-blue-50/40' : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
          <Upload className="h-6 w-6" />
        </div>

        <h2 className="mt-4 font-display text-lg font-semibold text-slate-900">
          {isParsing ? 'Parsing and Profiling Dataset...' : 'Drag and drop your CSV or Excel file here'}
        </h2>
        <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-600">
          Supports UTF-8 CSV files and Excel workbooks (.xlsx, .xls) up to 50 MB. Columns, data types, distributions, and quality issues are detected automatically.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isParsing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {isParsing ? 'Processing...' : 'Select CSV or Excel File'}
          </button>
        </div>

        <div className="mt-4 text-xs text-slate-500">
          Original files stay untouched in your browser · Only a compact statistical profile is sent for AI recommendations
        </div>
      </div>

      {/* Demonstration Sample Datasets */}
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">Sample Demonstration Datasets</h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Test the full profiling, data quality, and Gemini AI recommendation pipeline on curated business datasets.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SAMPLE_DATASETS.map((sample) => {
            const isActive = dataset?.fileName === sample.fileName;
            return (
              <div
                key={sample.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-5 transition-colors ${
                  isActive ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>{sample.domain}</span>
                    <span className="font-mono tabular-nums">
                      {sample.rows.length} rows · {sample.headers.length} cols
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">{sample.title}</h3>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">{sample.subtitle}</p>
                  {sample.isLocalLiftSalonCaseStudy && (
                    <div className="mt-2.5 text-xs font-medium text-blue-700">
                      Featured Use Case · Sample demonstration data (not real customer records)
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                  <span className="text-xs font-mono text-slate-500 truncate">{sample.fileName}</span>
                  <button
                    type="button"
                    onClick={() => onSelectSample(sample)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-800 hover:bg-blue-600 hover:text-white'
                    }`}
                  >
                    <Database className="h-3.5 w-3.5" />
                    {isActive ? 'Loaded' : 'Load Sample'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Loaded Dataset Summary & 20-Row Preview */}
      {dataset && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-slate-200 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{dataset.fileName}</span>
              </div>
              <div className="text-xs text-slate-600 font-mono tabular-nums">
                Size: {formatBytes(dataset.fileSizeBytes)} · {dataset.totalRows.toLocaleString()} rows · {dataset.totalColumns} columns · {dataset.duplicateRows} duplicates · Quality Score {dataset.qualityScore}/100
              </div>
              {dataset.isSampleDataset && dataset.sampleDisclaimer && (
                <div className="text-xs text-amber-800 font-medium">{dataset.sampleDisclaimer}</div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onNavigateToProfiling}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Explore Profile
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={isAnalyzingAI}
                onClick={onRunAIAnalysis}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isAnalyzingAI ? 'Analyzing with Gemini...' : 'Run Gemini AI Advisory'}
              </button>
            </div>
          </div>

          <div className="px-6 py-3 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>Previewing first {dataset.previewRows.length} rows of {dataset.totalRows.toLocaleString()}</span>
            <span>Read-only inspection · Original dataset unmodified</span>
          </div>

          <div className="overflow-x-auto max-h-[440px]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-3.5 py-2.5 font-mono font-medium text-slate-500 w-10">#</th>
                  {dataset.columns.map((col) => (
                    <th key={col.name} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                      <div>{col.name}</div>
                      <div className="font-normal text-[11px] text-slate-500">{col.inferredType}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {dataset.previewRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/80">
                    <td className="px-3.5 py-2 text-slate-400">{rIdx + 1}</td>
                    {dataset.columns.map((col) => {
                      const val = row[col.name];
                      const isNull = val === null || val === undefined || val === '';
                      return (
                        <td
                          key={col.name}
                          className={`px-3.5 py-2 whitespace-nowrap max-w-[220px] truncate ${
                            isNull ? 'text-slate-400 italic' : 'text-slate-800'
                          }`}
                          title={isNull ? 'missing' : String(val)}
                        >
                          {isNull ? 'null' : String(val)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

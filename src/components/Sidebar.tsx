import React from 'react';
import {
  LayoutDashboard,
  Upload,
  Table2,
  ShieldCheck,
  Target,
  Cpu,
  Sigma,
  Lightbulb,
  FileText,
  BarChart3,
  X,
} from 'lucide-react';
import type { DatasetProfile, NavigationTab } from '../types/analytics';

interface SidebarProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  dataset: DatasetProfile | null;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: NavigationTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Dataset', icon: Upload },
  { id: 'profiling', label: 'Dataset Profiling', icon: Table2 },
  { id: 'quality', label: 'Data Quality Analysis', icon: ShieldCheck },
  { id: 'objectives', label: 'Business Objectives', icon: Target },
  { id: 'algorithms', label: 'AI Algorithm Recommendations', icon: Cpu },
  { id: 'statistics', label: 'Statistical Analysis', icon: Sigma },
  { id: 'insights', label: 'Business Insights', icon: Lightbulb },
  { id: 'reports', label: 'Reports', icon: FileText },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  dataset,
  isOpenMobile,
  onCloseMobile,
}) => {
  const handleSelect = (id: NavigationTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col bg-[#0F172A] text-slate-100 transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary Navigation"
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-base font-semibold tracking-tight text-white truncate">
                LocalLift AI
              </div>
              <div className="text-xs text-slate-400 truncate">Smart Business Analytics Advisor</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Dataset Summary Footer */}
        <div className="border-t border-slate-800 px-5 py-4 text-xs">
          {dataset ? (
            <div className="space-y-1">
              <div className="text-slate-400">Active Dataset</div>
              <div className="font-medium text-slate-100 truncate" title={dataset.fileName}>
                {dataset.fileName}
              </div>
              <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                {dataset.totalRows.toLocaleString()} rows · {dataset.totalColumns} cols · Score {dataset.qualityScore}/100
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="text-slate-400">Workspace Ready</div>
              <div className="text-slate-300">Upload CSV/Excel or pick a sample dataset to start.</div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

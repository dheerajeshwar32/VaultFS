import React from "react";
import {
  HardDrive,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Play,
  RotateCcw,
  Sparkles,
  Bug,
  ShieldCheck,
  Plus,
  FolderPlus,
  BarChart2,
  Layers,
  BookOpen,
  GitBranch,
} from "lucide-react";
import { SystemStateResponse } from "../types/vfs";

interface TopCommandBarProps {
  state: SystemStateResponse | null;
  activeTab: "workbench" | "benchmark" | "guide";
  onTabChange: (tab: "workbench" | "benchmark" | "guide") => void;
  onOpenFileModal: () => void;
  onOpenMkdirModal: () => void;
  onSimulateAging: () => void;
  onDefrag: () => void;
  onInjectCorruption: () => void;
  onRunFsck: () => void;
  onFormatVolume: () => void;
  showAllPointers: boolean;
  onTogglePointers: (val: boolean) => void;
  isLoading: boolean;
  actionStatus: string;
}

export const TopCommandBar: React.FC<TopCommandBarProps> = ({
  state,
  activeTab,
  onTabChange,
  onOpenFileModal,
  onOpenMkdirModal,
  onSimulateAging,
  onDefrag,
  onInjectCorruption,
  onRunFsck,
  onFormatVolume,
  showAllPointers,
  onTogglePointers,
  isLoading,
  actionStatus,
}) => {
  const health = state?.metrics?.health_status ?? "HEALTHY";
  const isHealthy = health === "HEALTHY";
  const mountCount = state?.superblock?.mount_count ?? 1;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-black/[0.08] bg-white/80 backdrop-blur-2xl">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Volume Identity & Health */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[11px] bg-gradient-to-b from-white to-[#F2F2F7] border border-black/[0.09] shadow-sm flex items-center justify-center shrink-0">
              <HardDrive className="w-[18px] h-[18px] text-[#0071E3]" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[15px] tracking-tight text-[#1D1D1F]">
                  VaultFS
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-mono font-medium rounded-md bg-[#F2F2F7] text-[#515154] border border-black/[0.06]">
                  128 KB
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                    isHealthy
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                      : "bg-rose-50 text-rose-700 border-rose-200/90"
                  }`}
                >
                  {isHealthy ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-3 h-3 text-rose-600" />
                  )}
                  <span>{isHealthy ? "Healthy" : "Corrupted"}</span>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#6E6E73] tabular-nums">
                <span className="font-mono text-[10.5px]">disk.img</span>
                <span aria-hidden="true">·</span>
                <span>256 sectors</span>
                <span aria-hidden="true">·</span>
                <span>Mount #{mountCount}</span>
              </div>
            </div>
          </div>

          {/* Center: macOS Segmented Navigation Control */}
          <nav
            aria-label="Primary sections"
            className="flex items-center bg-[#E5E5EA]/75 p-1 rounded-[11px] border border-black/[0.04] order-3 lg:order-2 w-full lg:w-auto justify-center"
          >
            <button
              type="button"
              onClick={() => onTabChange("workbench")}
              aria-current={activeTab === "workbench" ? "page" : undefined}
              className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-[8px] text-[12px] transition-all flex-1 lg:flex-initial ${
                activeTab === "workbench"
                  ? "bg-white text-[#1D1D1F] font-semibold shadow-apple-segment"
                  : "text-[#515154] hover:text-[#1D1D1F] font-medium"
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Workbench</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange("benchmark")}
              aria-current={activeTab === "benchmark" ? "page" : undefined}
              className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-[8px] text-[12px] transition-all flex-1 lg:flex-initial ${
                activeTab === "benchmark"
                  ? "bg-white text-[#1D1D1F] font-semibold shadow-apple-segment"
                  : "text-[#515154] hover:text-[#1D1D1F] font-medium"
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Benchmark Lab</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange("guide")}
              aria-current={activeTab === "guide" ? "page" : undefined}
              className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-[8px] text-[12px] transition-all flex-1 lg:flex-initial ${
                activeTab === "guide"
                  ? "bg-white text-[#1D1D1F] font-semibold shadow-apple-segment"
                  : "text-[#515154] hover:text-[#1D1D1F] font-medium"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Architecture</span>
            </button>
          </nav>

          {/* Right: Clean macOS Toolbar Action Groups */}
          <div className="flex items-center flex-wrap gap-1.5 order-2 lg:order-3">
            {/* Pointer Toggle Pill */}
            <button
              type="button"
              aria-pressed={showAllPointers}
              onClick={() => onTogglePointers(!showAllPointers)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition-all ${
                showAllPointers
                  ? "bg-[#0071E3]/10 text-[#0071E3] border-[#0071E3]/30"
                  : "bg-white text-[#515154] hover:text-[#1D1D1F] border-black/[0.09] hover:bg-[#F5F5F7]"
              }`}
              title="Toggle overlay pointers for all files"
            >
              <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pointers</span>
            </button>

            <span className="hidden sm:block w-px h-5 bg-black/[0.08] mx-0.5" aria-hidden="true" />

            {/* Creation Actions */}
            <button
              type="button"
              onClick={onOpenFileModal}
              disabled={isLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0071E3] hover:bg-[#0077ED] active:scale-[0.98] text-white text-[12px] font-medium shadow-sm transition-all disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New File</span>
            </button>

            <button
              type="button"
              onClick={onOpenMkdirModal}
              disabled={isLoading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F5F5F7] active:scale-[0.98] text-[#1D1D1F] text-[12px] font-medium border border-black/[0.09] shadow-[0_1px_1px_rgba(0,0,0,0.03)] transition-all disabled:opacity-50"
              title="Create new directory"
            >
              <FolderPlus className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
              <span>Folder</span>
            </button>

            <span className="hidden sm:block w-px h-5 bg-black/[0.08] mx-0.5" aria-hidden="true" />

            {/* Maintenance Toolbar Group */}
            <div className="inline-flex items-center bg-[#F2F2F7]/90 p-0.5 rounded-[10px] border border-black/[0.06]">
              <button
                type="button"
                onClick={onSimulateAging}
                disabled={isLoading}
                title="Simulate realistic writes, deletes, and checkerboard holes"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[11.5px] font-medium text-[#1D1D1F] hover:bg-white hover:shadow-sm transition-all disabled:opacity-50"
              >
                <Play className="w-3 h-3 text-amber-600" aria-hidden="true" />
                <span>Age</span>
              </button>

              <button
                type="button"
                onClick={onDefrag}
                disabled={isLoading}
                title="Sequentially compact sectors starting at Block 10"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[11.5px] font-medium text-[#1D1D1F] hover:bg-white hover:shadow-sm transition-all disabled:opacity-50"
              >
                <Sparkles className="w-3 h-3 text-[#0284C7]" aria-hidden="true" />
                <span>Defrag</span>
              </button>

              <button
                type="button"
                onClick={onInjectCorruption}
                disabled={isLoading}
                title="Inject orphan block leaks and bitmap drift"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[11.5px] font-medium text-[#1D1D1F] hover:bg-white hover:shadow-sm transition-all disabled:opacity-50"
              >
                <Bug className="w-3 h-3 text-rose-600" aria-hidden="true" />
                <span>Fault</span>
              </button>

              <button
                type="button"
                onClick={onRunFsck}
                disabled={isLoading}
                title="Scan ground truth and repair disk inconsistencies"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[11.5px] font-medium text-[#1D1D1F] hover:bg-white hover:shadow-sm transition-all disabled:opacity-50"
              >
                <ShieldCheck className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                <span>fsck</span>
              </button>
            </div>

            {/* Erase / Format */}
            <button
              type="button"
              onClick={onFormatVolume}
              disabled={isLoading}
              title="Erase and reformat disk.img cleanly"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-[#515154] hover:text-rose-700 border border-black/[0.09] hover:border-rose-200 text-[12px] font-medium transition-all disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Erase</span>
            </button>
          </div>
        </div>
      </header>

      {/* Non-shifting Floating HUD Toast */}
      {actionStatus && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[68px] left-1/2 -translate-x-1/2 z-40 pointer-events-none px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-xl border border-black/[0.08] shadow-apple-elevated text-[12px] font-medium text-[#1D1D1F] flex items-center gap-2 animate-fade-in max-w-[90dvw]"
        >
          <Activity
            className={`w-3.5 h-3.5 text-[#0071E3] shrink-0 ${isLoading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span className="truncate">{actionStatus}</span>
        </div>
      )}
    </>
  );
};

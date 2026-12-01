import React from "react";
import {
  Gauge,
  Activity,
  ArrowRightLeft,
  HardDrive,
  Trash2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { MetricsState, BlockState } from "../types/vfs";

interface TelemetryPanelProps {
  metrics: MetricsState | null;
  blocks: BlockState[];
  onRunFsck?: () => void;
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({
  metrics,
  blocks,
  onRunFsck,
}) => {
  const extFrag = metrics?.external_frag_percent ?? 0;
  const intFragBytes = metrics?.internal_frag_bytes ?? 0;
  const avgSeek = metrics?.avg_seek_distance ?? 0;
  const totalSeeks = metrics?.total_seek_operations ?? 0;
  const freeExtentsCount = metrics?.free_extents_count ?? 0;
  const largestExtent = metrics?.largest_free_extent ?? 0;
  const usedBlocks = metrics?.used_blocks ?? 10;
  const freeBlocks = 256 - usedBlocks;
  const isHealthy = metrics?.health_status !== "CORRUPTED";

  const counts = blocks.reduce(
    (acc, b) => {
      if (b.status === "SUPERBLOCK" || b.status === "BITMAP" || b.status === "INODE") {
        acc.meta++;
      } else if (b.status === "CONTIGUOUS") {
        acc.contig++;
      } else if (b.status === "LINKED") {
        acc.linked++;
      } else if (b.status === "INDEXED" || b.status === "INDEX_BLOCK") {
        acc.indexed++;
      } else if (b.status === "CORRUPTED") {
        acc.corrupt++;
      } else {
        acc.free++;
      }
      return acc;
    },
    { meta: 0, contig: 0, linked: 0, indexed: 0, corrupt: 0, free: 0 }
  );

  const getFragTextColor = (val: number) => {
    if (val < 15) return "text-emerald-700";
    if (val < 35) return "text-amber-700";
    return "text-rose-700";
  };

  const getFragBarColor = (val: number) => {
    if (val < 15) return "bg-emerald-500";
    if (val < 35) return "bg-amber-500";
    return "bg-rose-500";
  };

  return (
    <section className="bg-white border border-black/[0.07] rounded-[20px] shadow-apple-card p-5 flex flex-col gap-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-black/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#F2F2F7] border border-black/[0.06] flex items-center justify-center">
            <Activity className="w-3.5 h-3.5 text-[#0071E3]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-[13.5px] font-semibold text-[#1D1D1F] tracking-tight leading-tight">
              Live Telemetry
            </h2>
            <p className="text-[11px] text-[#6E6E73]">Kernel disk metrics</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Live WS</span>
        </span>
      </div>

      {/* 2x2 on narrow & 3-col desktop, 4-across on tablet/1024px */}
      <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-2 gap-3">
        {/* 1. External Fragmentation */}
        <div className="bg-[#F7F7FA] border border-black/[0.05] rounded-2xl p-3.5 flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11.5px] font-medium text-[#515154]">External Frag</span>
            <Gauge className="w-3.5 h-3.5 text-[#6E6E73] shrink-0" aria-hidden="true" />
          </div>
          <div className="my-1">
            <span className={`text-[21px] font-semibold font-mono tracking-tight tabular-nums ${getFragTextColor(extFrag)}`}>
              {extFrag.toFixed(1)}%
            </span>
          </div>
          <div className="w-full bg-black/[0.07] h-1.5 rounded-full overflow-hidden my-1.5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${getFragBarColor(extFrag)}`}
              style={{ width: `${Math.min(100, Math.max(3, extFrag))}%` }}
            />
          </div>
          <span className="text-[10.5px] text-[#6E6E73] tabular-nums leading-tight">
            {freeExtentsCount} holes · max {largestExtent}
          </span>
        </div>

        {/* 2. Internal Waste */}
        <div className="bg-[#F7F7FA] border border-black/[0.05] rounded-2xl p-3.5 flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11.5px] font-medium text-[#515154]">Internal Waste</span>
            <Trash2 className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
          </div>
          <div className="my-1 flex items-baseline gap-1">
            <span className="text-[21px] font-semibold font-mono tracking-tight tabular-nums text-[#1D1D1F]">
              {intFragBytes.toLocaleString()}
            </span>
            <span className="text-[11px] text-[#6E6E73] font-mono">B</span>
          </div>
          <div className="w-full bg-black/[0.07] h-1.5 rounded-full overflow-hidden my-1.5">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(4, (intFragBytes / 16384) * 100))}%` }}
            />
          </div>
          <span className="text-[10.5px] text-[#6E6E73] leading-tight">
            Slack across sectors
          </span>
        </div>

        {/* 3. Average Seek Distance */}
        <div className="bg-[#F7F7FA] border border-black/[0.05] rounded-2xl p-3.5 flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11.5px] font-medium text-[#515154]">Avg Seek</span>
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#0284C7] shrink-0" aria-hidden="true" />
          </div>
          <div className="my-1 flex items-baseline gap-1">
            <span className="text-[21px] font-semibold font-mono tracking-tight tabular-nums text-[#0369A1]">
              {avgSeek.toFixed(1)}
            </span>
            <span className="text-[11px] text-[#6E6E73] font-mono">blks</span>
          </div>
          <div className="w-full bg-black/[0.07] h-1.5 rounded-full overflow-hidden my-1.5">
            <div
              className="h-full rounded-full bg-[#0284C7] transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(5, (avgSeek / 30) * 100))}%` }}
            />
          </div>
          <span className="text-[10.5px] text-[#6E6E73] tabular-nums leading-tight">
            {totalSeeks} hops recorded
          </span>
        </div>

        {/* 4. Free Sectors */}
        <div className="bg-[#F7F7FA] border border-black/[0.05] rounded-2xl p-3.5 flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11.5px] font-medium text-[#515154]">Free Sectors</span>
            <HardDrive className="w-3.5 h-3.5 text-[#5856D6] shrink-0" aria-hidden="true" />
          </div>
          <div className="my-1 flex items-baseline gap-1">
            <span className="text-[21px] font-semibold font-mono tracking-tight tabular-nums text-[#1D1D1F]">
              {freeBlocks}
            </span>
            <span className="text-[11px] text-[#6E6E73] font-mono">/ 256</span>
          </div>
          <div className="w-full bg-black/[0.07] h-1.5 rounded-full overflow-hidden my-1.5">
            <div
              className="h-full rounded-full bg-[#0071E3] transition-all duration-500"
              style={{ width: `${Math.round((usedBlocks / 256) * 100)}%` }}
            />
          </div>
          <span className="text-[10.5px] text-[#6E6E73] tabular-nums leading-tight">
            Used: {usedBlocks} ({((usedBlocks * 512) / 1024).toFixed(0)} KB)
          </span>
        </div>
      </div>

      {/* macOS About This Mac-style Storage Breakdown */}
      <div className="bg-[#F7F7FA] border border-black/[0.05] p-4 rounded-2xl space-y-3">
        <div className="flex items-center justify-between text-[12px] text-[#1D1D1F] font-semibold">
          <span>Physical Storage Map</span>
          <span className="font-mono text-[10.5px] text-[#6E6E73] font-medium tabular-nums">
            128 KB Total
          </span>
        </div>

        {/* Multi-segment Stacked Apple Bar */}
        <div className="w-full h-3 rounded-full bg-[#E5E5EA] overflow-hidden flex gap-[1px] p-[1px]">
          {counts.meta > 0 && (
            <div
              style={{ width: `${(counts.meta / 256) * 100}%` }}
              className="bg-amber-500 rounded-l-full transition-all duration-500"
              title={`System Metadata: ${counts.meta} sectors`}
            />
          )}
          {counts.contig > 0 && (
            <div
              style={{ width: `${(counts.contig / 256) * 100}%` }}
              className="bg-emerald-500 transition-all duration-500"
              title={`Contiguous: ${counts.contig} sectors`}
            />
          )}
          {counts.linked > 0 && (
            <div
              style={{ width: `${(counts.linked / 256) * 100}%` }}
              className="bg-[#5856D6] transition-all duration-500"
              title={`Linked: ${counts.linked} sectors`}
            />
          )}
          {counts.indexed > 0 && (
            <div
              style={{ width: `${(counts.indexed / 256) * 100}%` }}
              className="bg-[#0284C7] transition-all duration-500"
              title={`Indexed: ${counts.indexed} sectors`}
            />
          )}
          {counts.corrupt > 0 && (
            <div
              style={{ width: `${(counts.corrupt / 256) * 100}%` }}
              className="bg-rose-500 transition-all duration-500"
              title={`Corrupted: ${counts.corrupt} sectors`}
            />
          )}
          {counts.free > 0 && (
            <div
              style={{ width: `${(counts.free / 256) * 100}%` }}
              className="bg-[#E5E5EA] rounded-r-full transition-all duration-500"
              title={`Free: ${counts.free} sectors`}
            />
          )}
        </div>

        {/* Spacious Structured Legend */}
        <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 pt-0.5 text-[11px] tabular-nums">
          <div className="flex items-center gap-1.5 text-[#515154]">
            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
            <span>Sys: <strong className="text-[#1D1D1F] font-mono">{counts.meta}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-[#515154]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span>Contig: <strong className="text-[#1D1D1F] font-mono">{counts.contig}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-[#515154]">
            <span className="w-2 h-2 rounded-full bg-[#5856D6] shrink-0" />
            <span>Linked: <strong className="text-[#1D1D1F] font-mono">{counts.linked}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-[#515154]">
            <span className="w-2 h-2 rounded-full bg-[#0284C7] shrink-0" />
            <span>Index: <strong className="text-[#1D1D1F] font-mono">{counts.indexed}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-[#515154]">
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            <span>Fault: <strong className="text-[#1D1D1F] font-mono">{counts.corrupt}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-[#515154]">
            <span className="w-2 h-2 rounded-full bg-[#D1D1D6] shrink-0" />
            <span>Free: <strong className="text-[#1D1D1F] font-mono">{counts.free}</strong></span>
          </div>
        </div>
      </div>

      {/* Integrity Status Tile */}
      <div
        className={`mt-auto p-3.5 rounded-2xl border flex items-center justify-between gap-2 text-[12px] ${
          isHealthy
            ? "bg-emerald-50/70 border-emerald-200/80 text-emerald-900"
            : "bg-rose-50 border-rose-300 text-rose-900"
        }`}
      >
        <div className="flex items-center gap-2">
          {isHealthy ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
          )}
          <span className="font-semibold">
            {isHealthy ? "Volume Integrity Verified" : "Inconsistencies Detected"}
          </span>
        </div>

        {!isHealthy && onRunFsck ? (
          <button
            type="button"
            onClick={onRunFsck}
            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold shadow-sm transition-colors shrink-0"
          >
            Repair Now
          </button>
        ) : (
          <span className="text-[10.5px] font-mono font-semibold uppercase tracking-wider opacity-80">
            {isHealthy ? "Clean" : "Run fsck"}
          </span>
        )}
      </div>
    </section>
  );
};

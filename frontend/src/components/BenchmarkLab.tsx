import React, { useState } from "react";
import { BarChart2, Play, BookOpen, Cpu } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import { BenchmarkResponse } from "../types/vfs";
import { api } from "../api/client";

interface BenchmarkLabProps {
  data?: BenchmarkResponse | null;
  onResult?: (res: BenchmarkResponse) => void;
}

export const BenchmarkLab: React.FC<BenchmarkLabProps> = ({
  data: externalData,
  onResult,
}) => {
  const [localData, setLocalData] = useState<BenchmarkResponse | null>(null);
  const data = externalData !== undefined ? externalData : localData;
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState("");

  const handleRunBenchmark = async () => {
    setIsRunning(true);
    setError("");
    try {
      const res = await api.runBenchmark();
      setLocalData(res);
      if (onResult) onResult(res);
    } catch (err: any) {
      setError(err.message || "Failed to execute benchmark.");
    } finally {
      setIsRunning(false);
    }
  };

  const chartData = data
    ? [
        {
          metric: "External Frag (%)",
          Contiguous: data.contiguous.external_frag_pct,
          Linked: data.linked.external_frag_pct,
          Indexed: data.indexed.external_frag_pct,
        },
        {
          metric: "Avg Seek (Blocks)",
          Contiguous: data.contiguous.avg_seek_distance,
          Linked: data.linked.avg_seek_distance,
          Indexed: data.indexed.avg_seek_distance,
        },
        {
          metric: "Failed Allocs",
          Contiguous: data.contiguous.failed_allocations,
          Linked: data.linked.failed_allocations,
          Indexed: data.indexed.failed_allocations,
        },
      ]
    : [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Header Card */}
      <section className="bg-white border border-black/[0.07] rounded-[20px] shadow-apple-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200/80 flex items-center justify-center">
              <BarChart2 className="w-4 h-4 text-[#0071E3]" aria-hidden="true" />
            </div>
            <h1 className="text-[19px] font-semibold text-[#1D1D1F] tracking-tight">
              3-Way Allocation Benchmark Lab
            </h1>
          </div>
          <p className="text-[13px] text-[#515154] max-w-2xl leading-relaxed">
            Runs an identical 25-step synthetic workload across three isolated binary disk images
            to empirically measure fragmentation, head seek travel, and allocation reliability.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunBenchmark}
          disabled={isRunning}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] active:scale-[0.98] text-white font-medium text-[13px] shadow-sm transition-all disabled:opacity-50 shrink-0"
        >
          <Play className={`w-4 h-4 ${isRunning ? "animate-spin" : ""}`} aria-hidden="true" />
          <span>{isRunning ? "Running 25 Operations..." : "Run Comparative Benchmark"}</span>
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-[13px]"
        >
          {error}
        </div>
      )}

      {/* 3 Strategy Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* CONTIGUOUS */}
        <article className="bg-white border border-black/[0.07] rounded-[20px] shadow-apple-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-[15px] font-semibold text-[#1D1D1F] tracking-tight">
                Contiguous Allocation
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                METHOD 0
              </span>
            </div>
            <p className="text-[12.5px] text-[#515154] mb-4 leading-relaxed">
              Assigns single consecutive runs of 512 B blocks using First-Fit and Best-Fit placement.
            </p>

            <div className="space-y-2 text-[12px] font-mono tabular-nums">
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">Random Access</span>
                <span className="text-emerald-700 font-semibold">O(1) Direct Offset</span>
              </div>
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">Execution Time</span>
                <span className="text-[#1D1D1F] font-semibold">
                  {data ? `${data.contiguous.exec_time_ms} ms` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">External Frag</span>
                <span className="text-amber-700 font-semibold">
                  {data ? `${data.contiguous.external_frag_pct}%` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">Failed Writes</span>
                <span className="text-rose-700 font-semibold">
                  {data ? `${data.contiguous.failed_allocations} (Frag Error)` : "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-black/[0.06] text-[11.5px] text-[#515154]">
            <strong className="text-emerald-700">Pro:</strong> Zero pointer overhead.{" "}
            <strong className="text-rose-700">Con:</strong> External fragmentation blocks writes.
          </div>
        </article>

        {/* LINKED */}
        <article className="bg-white border border-black/[0.07] rounded-[20px] shadow-apple-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-[15px] font-semibold text-[#1D1D1F] tracking-tight">
                Linked Allocation
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                METHOD 1
              </span>
            </div>
            <p className="text-[12.5px] text-[#515154] mb-4 leading-relaxed">
              Scatters 508 B payload segments with 4 B next-sector pointers (&lt;i&gt;) in sector tails.
            </p>

            <div className="space-y-2 text-[12px] font-mono tabular-nums">
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">Random Access</span>
                <span className="text-rose-700 font-semibold">O(N) Pointer Crawl</span>
              </div>
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">Execution Time</span>
                <span className="text-[#1D1D1F] font-semibold">
                  {data ? `${data.linked.exec_time_ms} ms` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">External Frag</span>
                <span className="text-emerald-700 font-semibold">0.0% (Zero)</span>
              </div>
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">Avg Seek Dist</span>
                <span className="text-indigo-700 font-semibold">
                  {data ? `${data.linked.avg_seek_distance} blocks` : "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-black/[0.06] text-[11.5px] text-[#515154]">
            <strong className="text-emerald-700">Pro:</strong> Zero external fragmentation.{" "}
            <strong className="text-rose-700">Con:</strong> High sequential seek jumps.
          </div>
        </article>

        {/* INDEXED */}
        <article className="bg-white border border-black/[0.07] rounded-[20px] shadow-apple-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-[15px] font-semibold text-[#1D1D1F] tracking-tight">
                Indexed Allocation
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                METHOD 2
              </span>
            </div>
            <p className="text-[12.5px] text-[#515154] mb-4 leading-relaxed">
              Allocates a dedicated index sector storing up to 256 signed 16-bit pointers (&lt;256h&gt;).
            </p>

            <div className="space-y-2 text-[12px] font-mono tabular-nums">
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">Random Access</span>
                <span className="text-sky-700 font-semibold">O(1) Direct Index</span>
              </div>
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">Execution Time</span>
                <span className="text-[#1D1D1F] font-semibold">
                  {data ? `${data.indexed.exec_time_ms} ms` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">External Frag</span>
                <span className="text-emerald-700 font-semibold">0.0% (Zero)</span>
              </div>
              <div className="flex items-center justify-between bg-[#F7F7FA] px-3 py-2.5 rounded-xl border border-black/[0.04]">
                <span className="text-[#515154] font-sans">Metadata Cost</span>
                <span className="text-purple-700 font-semibold">1 Index Block (512 B)</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-black/[0.06] text-[11.5px] text-[#515154]">
            <strong className="text-emerald-700">Pro:</strong> Balanced O(1) random access.{" "}
            <strong className="text-amber-700">Con:</strong> 1-block metadata overhead.
          </div>
        </article>
      </div>

      {/* Empirical Comparison BarChart */}
      {data && (
        <section className="bg-white border border-black/[0.07] rounded-[20px] p-6 shadow-apple-card">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-black/[0.06]">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#0071E3]" aria-hidden="true" />
              <h2 className="text-[14px] font-semibold text-[#1D1D1F] tracking-tight">
                Empirical Comparison (25-Step Workload)
              </h2>
            </div>
            <span className="text-[11.5px] text-[#6E6E73] font-medium">Lower values indicate higher efficiency</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 16, right: 24, left: 8, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5EA" vertical={false} />
                <XAxis dataKey="metric" stroke="#6E6E73" fontSize={12} tickLine={false} />
                <YAxis stroke="#6E6E73" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(0, 0, 0, 0.03)" }}
                  contentStyle={{
                    backgroundColor: "rgba(255, 255, 255, 0.96)",
                    borderColor: "rgba(0, 0, 0, 0.09)",
                    borderRadius: "12px",
                    boxShadow: "0 10px 28px rgba(0, 0, 0, 0.08)",
                    color: "#1D1D1F",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Bar dataKey="Contiguous" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Linked" fill="#5856D6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Indexed" fill="#0284C7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {data.verdict_text && (
            <div className="mt-4 pt-4 border-t border-black/[0.06] text-[12px] text-[#515154] whitespace-pre-line leading-relaxed bg-[#F7F7FA] p-4 rounded-xl border">
              {data.verdict_text}
            </div>
          )}
        </section>
      )}

      {/* Strategy Trade-Off Verdict */}
      <section className="bg-white border border-black/[0.07] rounded-[20px] p-6 shadow-apple-card">
        <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-black/[0.06]">
          <BookOpen className="w-4 h-4 text-[#0071E3]" aria-hidden="true" />
          <h2 className="text-[14px] font-semibold text-[#1D1D1F] tracking-tight">
            Storage Strategy Trade-Off Analysis
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[12.5px] text-[#515154] leading-relaxed">
          <div className="bg-[#F7F7FA] p-4 rounded-2xl border border-black/[0.05]">
            <h3 className="font-semibold text-emerald-800 mb-1.5">
              1. Why Contiguous Fails Under Aging
            </h3>
            <p>
              Even when total free sectors suffice, intermediate deletions split free space into
              isolated holes. Requiring <code className="font-mono text-[#1D1D1F]">N</code>{" "}
              strictly adjacent sectors causes an explicit{" "}
              <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-black/[0.08] text-amber-700 text-[11px]">
                ExternalFragmentationError
              </code>{" "}
              when the largest free run falls below <code className="font-mono text-[#1D1D1F]">N</code>.
            </p>
          </div>

          <div className="bg-[#F7F7FA] p-4 rounded-2xl border border-black/[0.05]">
            <h3 className="font-semibold text-indigo-800 mb-1.5">
              2. Linked Seek Latency Penalty
            </h3>
            <p>
              Linked allocation eliminates external fragmentation by harvesting non-adjacent sectors.
              However, random access to block <code className="font-mono text-[#1D1D1F]">k</code>{" "}
              forces <code className="font-mono text-[#1D1D1F]">O(N)</code> sequential pointer
              hops across offset 508, elevating head seek travel distance.
            </p>
          </div>

          <div className="bg-[#F7F7FA] p-4 rounded-2xl border border-black/[0.05]">
            <h3 className="font-semibold text-sky-800 mb-1.5">
              3. Indexed Architecture Balance
            </h3>
            <p>
              By packing an ordered table of block pointers (
              <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-black/[0.08] text-sky-700 text-[11px]">
                &lt;256h&gt;
              </code>
              ) inside a dedicated index sector, indexed allocation achieves 0% external
              fragmentation alongside <code className="font-mono text-[#1D1D1F]">O(1)</code>{" "}
              direct addressing—mirroring ext4 and NTFS (<code className="font-mono">$MFT</code>).
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

import React, { useState, useEffect, useCallback, useRef } from "react";
import { TopCommandBar } from "./components/TopCommandBar";
import { BlockMatrix } from "./components/BlockMatrix";
import { FileExplorer } from "./components/FileExplorer";
import { TelemetryPanel } from "./components/TelemetryPanel";
import { BenchmarkLab } from "./components/BenchmarkLab";
import { WebTerminal } from "./components/WebTerminal";
import {
  AppleDialog,
  AppleDialogHeader,
  AppleConfirmDialog,
} from "./components/AppleDialog";
import { api, createWebSocketClient } from "./api/client";
import {
  SystemStateResponse,
  InodeState,
  DefragResponse,
  FsckResponse,
  BenchmarkResponse,
} from "./types/vfs";
import {
  Sparkles,
  ShieldCheck,
  ArrowRight,
  BookOpen,
  AlertCircle,
  X,
} from "lucide-react";

export default function App() {
  const [state, setState] = useState<SystemStateResponse | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null);
  const [selectedInode, setSelectedInode] = useState<InodeState | null>(null);
  const [hoveredInode, setHoveredInode] = useState<InodeState | null>(null);
  const [showAllPointers, setShowAllPointers] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"workbench" | "benchmark" | "guide">("workbench");

  // Native Dialog & Banner States
  const [isFileModalOpen, setIsFileModalOpen] = useState(false);
  const [isMkdirModalOpen, setIsMkdirModalOpen] = useState(false);
  const [isFormatConfirmOpen, setIsFormatConfirmOpen] = useState(false);
  const [defragModalData, setDefragModalData] = useState<DefragResponse | null>(null);
  const [fsckModalData, setFsckModalData] = useState<FsckResponse | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [actionStatus, setActionStatus] = useState("");
  const [errorBanner, setErrorBanner] = useState("");
  const [benchmarkData, setBenchmarkData] = useState<BenchmarkResponse | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  const setTransientStatus = useCallback((msg: string, durationMs = 3200) => {
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
      statusTimerRef.current = null;
    }
    setActionStatus(msg);
    if (msg && durationMs > 0) {
      statusTimerRef.current = window.setTimeout(() => {
        setActionStatus("");
        statusTimerRef.current = null;
      }, durationMs);
    }
  }, []);

  const showError = useCallback((msg: string) => {
    setErrorBanner(msg);
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const data = await api.getState();
      setState(data);
    } catch (err) {
      console.error("Failed to fetch state:", err);
    }
  }, []);

  useEffect(() => {
    refreshState();

    const wsClient = createWebSocketClient(
      (newState) => {
        setState(newState);
      },
      (event) => {
        if (event === "INITIAL_STATE" || event === "STATE_UPDATE") return;
        setTransientStatus(`Sync: ${event.replace(/_/g, " ").toLowerCase()}`, 2600);
      }
    );

    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
      wsClient.close();
    };
  }, [refreshState, setTransientStatus]);

  useEffect(() => {
    if (selectedInode && state) {
      const updated = state.inodes.find((i) => i.inode_id === selectedInode.inode_id);
      setSelectedInode(updated || null);
    }
  }, [state]);

  const handleSimulateAging = async () => {
    setIsLoading(true);
    setErrorBanner("");
    setTransientStatus("Simulating aging & scattered fragmentation...", 0);
    try {
      const res = await api.simulateAging();
      setState(res.state);
      setTransientStatus("Aged volume: 14 files active, 5 deleted holes, 3 scattered.", 3500);
    } catch (err: any) {
      showError(`Simulation error: ${err.message}`);
      setTransientStatus("", 0);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDefrag = async () => {
    setIsLoading(true);
    setErrorBanner("");
    setTransientStatus("Compacting allocated blocks sequentially...", 0);
    try {
      const res = await api.defrag();
      setState(res.state);
      setDefragModalData(res);
      setTransientStatus("Defragmentation complete. Seek travel minimized.", 3500);
    } catch (err: any) {
      showError(`Defrag error: ${err.message}`);
      setTransientStatus("", 0);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInjectCorruption = async () => {
    setIsLoading(true);
    setErrorBanner("");
    setTransientStatus("Injecting bitmap leaks & superblock drift...", 0);
    try {
      const res = await api.injectCorruption();
      setState(res.state);
      setTransientStatus("Faults injected. Health status is now Corrupted.", 3500);
    } catch (err: any) {
      showError(`Fault injection error: ${err.message}`);
      setTransientStatus("", 0);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunFsck = async () => {
    setIsLoading(true);
    setErrorBanner("");
    setTransientStatus("Running fsck ground-truth audit...", 0);
    try {
      const res = await api.runFsck(true);
      setState(res.state);
      setFsckModalData(res);
      setTransientStatus("fsck scan and repair complete.", 3500);
    } catch (err: any) {
      showError(`fsck error: ${err.message}`);
      setTransientStatus("", 0);
    } finally {
      setIsLoading(false);
    }
  };

  const confirmFormatVolume = async () => {
    setIsFormatConfirmOpen(false);
    setIsLoading(true);
    setErrorBanner("");
    setTransientStatus("Zeroing sectors & formatting disk.img...", 0);
    try {
      const res = await api.formatVolume(0);
      setState(res.state);
      setSelectedBlockId(null);
      setSelectedInode(null);
      setTransientStatus("Volume cleanly formatted. Root inode #0 initialized.", 3200);
    } catch (err: any) {
      showError(`Format error: ${err.message}`);
      setTransientStatus("", 0);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectInodeById = useCallback(
    (inodeId: number) => {
      const target = state?.inodes.find((i) => i.inode_id === inodeId) || null;
      if (target) setSelectedInode(target);
    },
    [state]
  );

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] flex flex-col font-sans pb-16">
      {/* Top macOS Unified Toolbar */}
      <TopCommandBar
        state={state}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenFileModal={() => setIsFileModalOpen(true)}
        onOpenMkdirModal={() => setIsMkdirModalOpen(true)}
        onSimulateAging={handleSimulateAging}
        onDefrag={handleDefrag}
        onInjectCorruption={handleInjectCorruption}
        onRunFsck={handleRunFsck}
        onFormatVolume={() => setIsFormatConfirmOpen(true)}
        showAllPointers={showAllPointers}
        onTogglePointers={setShowAllPointers}
        isLoading={isLoading}
        actionStatus={actionStatus}
      />

      {/* Main Content Container */}
      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5 max-w-[1600px] mx-auto w-full">
        {/* Accessible Dismissible Error Banner */}
        {errorBanner && (
          <div
            role="alert"
            className="mb-4 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-[13px] flex items-center justify-between gap-3 shadow-sm animate-fade-in"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner("")}
              aria-label="Dismiss error banner"
              className="p-1 rounded-lg hover:bg-rose-100 text-rose-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TAB 1: WORKBENCH */}
        {activeTab === "workbench" && (
          <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[310px_minmax(0,1fr)_350px] 2xl:grid-cols-[330px_minmax(0,1fr)_370px] gap-5 items-start">
            {/* Left Sidebar: Volume Hierarchy */}
            <div>
              <FileExplorer
                inodes={state?.inodes || []}
                selectedInode={selectedInode}
                onSelectInode={setSelectedInode}
                onHoverInode={setHoveredInode}
                isFileModalOpen={isFileModalOpen}
                onCloseFileModal={() => setIsFileModalOpen(false)}
                isMkdirModalOpen={isMkdirModalOpen}
                onCloseMkdirModal={() => setIsMkdirModalOpen(false)}
                onRefresh={refreshState}
                onSelectBlock={setSelectedBlockId}
                onErrorNotice={showError}
              />
            </div>

            {/* Center Stage: 16x16 Physical Sector Matrix & Hex Inspector */}
            <div className="min-w-0">
              <BlockMatrix
                blocks={state?.blocks || []}
                inodes={state?.inodes || []}
                selectedBlockId={selectedBlockId}
                onSelectBlock={setSelectedBlockId}
                selectedInode={selectedInode}
                hoveredInode={hoveredInode}
                showAllPointers={showAllPointers}
                onSelectInodeById={handleSelectInodeById}
              />
            </div>

            {/* Right Sidebar (or full-width ribbon on 1024px–1279px): Telemetry */}
            <div className="lg:col-span-2 xl:col-span-1">
              <TelemetryPanel
                metrics={state?.metrics || null}
                blocks={state?.blocks || []}
                onRunFsck={handleRunFsck}
              />
            </div>
          </div>
        )}

        {/* TAB 2: BENCHMARK LAB */}
        {activeTab === "benchmark" && (
          <BenchmarkLab data={benchmarkData} onResult={setBenchmarkData} />
        )}

        {/* TAB 3: KERNEL ARCHITECTURE */}
        {activeTab === "guide" && (
          <article className="bg-white border border-black/[0.07] rounded-[20px] shadow-apple-card p-6 sm:p-8 max-w-4xl mx-auto space-y-7 animate-fade-in">
            <header className="flex items-center gap-3.5 pb-5 border-b border-black/[0.06]">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#0071E3] border border-blue-200/80 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-[20px] font-semibold text-[#1D1D1F] tracking-tight">
                  VaultFS Kernel Architecture Specification
                </h1>
                <p className="text-[13px] text-[#6E6E73]">
                  Little-endian binary disk layout, allocation mechanics, and crash consistency guarantees.
                </p>
              </div>
            </header>

            <div className="space-y-7 text-[13px] text-[#515154] leading-relaxed">
              {/* Section 1 */}
              <section className="space-y-3">
                <h2 className="text-[14px] font-semibold text-[#1D1D1F] tracking-tight">
                  1. Physical Disk Geometry &amp; Binary Layout
                </h2>
                <p>
                  VaultFS persists all metadata and payloads inside a contiguous raw binary image of{" "}
                  <strong className="text-[#1D1D1F]">131,072 bytes (128 KB)</strong>, divided into
                  256 fixed 512-byte sectors:
                </p>

                {/* Clean Apple Memory Map Visual Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1">
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/90">
                    <span className="text-[11px] font-mono font-semibold text-amber-800 block">
                      SECTOR 0
                    </span>
                    <span className="text-[12.5px] font-semibold text-[#1D1D1F]">Superblock</span>
                    <span className="text-[11px] font-mono text-[#6E6E73] block mt-0.5">
                      &lt;8s9IB467x (512 B)
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/90">
                    <span className="text-[11px] font-mono font-semibold text-amber-800 block">
                      SECTOR 1
                    </span>
                    <span className="text-[12.5px] font-semibold text-[#1D1D1F]">Free Bitmap</span>
                    <span className="text-[11px] font-mono text-[#6E6E73] block mt-0.5">
                      256 flags + padding
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/90">
                    <span className="text-[11px] font-mono font-semibold text-amber-800 block">
                      SECTORS 2–9
                    </span>
                    <span className="text-[12.5px] font-semibold text-[#1D1D1F]">Inode Table</span>
                    <span className="text-[11px] font-mono text-[#6E6E73] block mt-0.5">
                      64 inodes × 64 B
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200/90">
                    <span className="text-[11px] font-mono font-semibold text-[#0071E3] block">
                      SECTORS 10–255
                    </span>
                    <span className="text-[12.5px] font-semibold text-[#1D1D1F]">Data Cluster</span>
                    <span className="text-[11px] font-mono text-[#6E6E73] block mt-0.5">
                      246 data &amp; index blocks
                    </span>
                  </div>
                </div>
              </section>

              {/* Section 2 */}
              <section className="space-y-3">
                <h2 className="text-[14px] font-semibold text-[#1D1D1F] tracking-tight">
                  2. Allocation Strategy Mechanics
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div className="bg-[#F7F7FA] p-4 rounded-2xl border border-black/[0.05]">
                    <span className="font-semibold text-emerald-700 block mb-1">
                      Contiguous (0)
                    </span>
                    <p className="text-[12px] text-[#515154]">
                      512 B payload per block with O(1) direct offset reads. Checks largest free
                      contiguous run and raises{" "}
                      <code className="font-mono text-[11px] text-[#1D1D1F]">
                        ExternalFragmentationError
                      </code>{" "}
                      if holes prevent allocation.
                    </p>
                  </div>
                  <div className="bg-[#F7F7FA] p-4 rounded-2xl border border-black/[0.05]">
                    <span className="font-semibold text-indigo-700 block mb-1">
                      Linked (1)
                    </span>
                    <p className="text-[12px] text-[#515154]">
                      508 B payload + 4 B signed pointer (<code className="font-mono">&lt;i</code>)
                      at offset 508. Zero external fragmentation with O(N) sequential crawl.
                    </p>
                  </div>
                  <div className="bg-[#F7F7FA] p-4 rounded-2xl border border-black/[0.05]">
                    <span className="font-semibold text-sky-700 block mb-1">
                      Indexed (2)
                    </span>
                    <p className="text-[12px] text-[#515154]">
                      1 dedicated Index block storing{" "}
                      <code className="font-mono">&lt;256h</code> sector addresses pointing to
                      full 512 B data blocks. Zero external frag and O(1) random access.
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 3 */}
              <section className="space-y-3">
                <h2 className="text-[14px] font-semibold text-[#1D1D1F] tracking-tight">
                  3. Kernel Invariants &amp; Storage Reliability
                </h2>
                <div className="space-y-3">
                  <div className="bg-[#F7F7FA] p-4 rounded-2xl border border-black/[0.05]">
                    <h3 className="text-[#1D1D1F] font-semibold mb-1">
                      Binary Persistence &amp; Write-Through Synchronization
                    </h3>
                    <p className="text-[12.5px]">
                      Every mutation packs C-aligned structs directly into{" "}
                      <code className="font-mono text-[#0071E3]">disk.img</code> via Python&apos;s{" "}
                      <code className="font-mono text-[#0071E3]">struct.pack</code> and flushes
                      immediately. On startup, the engine parses Sector 0 to restore volume state.
                    </p>
                  </div>

                  <div className="bg-[#F7F7FA] p-4 rounded-2xl border border-black/[0.05]">
                    <h3 className="text-[#1D1D1F] font-semibold mb-1">
                      Crash Recovery &amp; Ground-Truth Traversal (fsck)
                    </h3>
                    <p className="text-[12.5px]">
                      <code className="font-mono text-[#0071E3]">fsck</code> inspects all 64
                      inodes, walks contiguous spans, linked pointer chains, and index tables to
                      derive an authoritative ownership set, then cross-checks Sector 1 (Bitmap) to
                      reclaim orphan leaks and fix unmarked sectors.
                    </p>
                  </div>

                  <div className="bg-[#F7F7FA] p-4 rounded-2xl border border-black/[0.05]">
                    <h3 className="text-[#1D1D1F] font-semibold mb-1">
                      Sequential Compaction &amp; Pointer Rewriting
                    </h3>
                    <p className="text-[12.5px]">
                      Defragmentation buffers active payloads, clears the data area, and writes each
                      file sequentially starting at Sector 10 while rewriting linked{" "}
                      <code className="font-mono">&lt;i</code> chains and{" "}
                      <code className="font-mono">&lt;256h</code> index arrays so head seek distance
                      drops to theoretical minimum.
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </article>
        )}
      </main>

      {/* DEFRAG BEFORE / AFTER NATIVE DIALOG */}
      <AppleDialog
        open={Boolean(defragModalData)}
        onClose={() => setDefragModalData(null)}
        titleId="defrag-report-title"
        maxWidthClass="max-w-xl"
      >
        {defragModalData && (
          <>
            <AppleDialogHeader
              titleId="defrag-report-title"
              title="Defragmentation Complete"
              subtitle={`Compacted ${defragModalData.moves.length} active file(s) sequentially starting at Sector 10.`}
              icon={
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0284C7] border border-sky-200/80 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                </div>
              }
              onClose={() => setDefragModalData(null)}
            />

            <div className="grid grid-cols-2 gap-3.5 mb-4 text-[12px] font-mono tabular-nums">
              <div className="bg-[#F7F7FA] p-3.5 rounded-xl border border-black/[0.06]">
                <span className="text-[#6E6E73] font-sans font-semibold text-[11px] uppercase block mb-2">
                  Before Defrag
                </span>
                <div className="space-y-1 text-[#1D1D1F]">
                  <div>
                    External Frag:{" "}
                    <strong className="text-rose-700">
                      {defragModalData.before.external_frag_percent}%
                    </strong>
                  </div>
                  <div>
                    Avg Seek:{" "}
                    <strong className="text-amber-700">
                      {defragModalData.before.avg_seek_distance} blks
                    </strong>
                  </div>
                  <div>
                    Largest Extent: <strong>{defragModalData.before.largest_free_extent} blks</strong>
                  </div>
                  <div>
                    Holes: <strong>{defragModalData.before.free_extents_count}</strong>
                  </div>
                </div>
              </div>

              <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-200">
                <span className="text-emerald-800 font-sans font-semibold text-[11px] uppercase block mb-2">
                  After Defrag
                </span>
                <div className="space-y-1 text-[#1D1D1F]">
                  <div>
                    External Frag:{" "}
                    <strong className="text-emerald-700">
                      {defragModalData.after.external_frag_percent}%
                    </strong>
                  </div>
                  <div>
                    Avg Seek:{" "}
                    <strong className="text-emerald-700">
                      {defragModalData.after.avg_seek_distance} blks
                    </strong>
                  </div>
                  <div>
                    Largest Extent:{" "}
                    <strong className="text-emerald-700">
                      {defragModalData.after.largest_free_extent} blks
                    </strong>
                  </div>
                  <div>
                    Holes:{" "}
                    <strong className="text-emerald-700">
                      {defragModalData.after.free_extents_count} (Single Run)
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#F7F7FA] p-3 rounded-xl border border-black/[0.06] text-[11.5px] font-mono max-h-48 tabular-nums">
              <span className="text-[10.5px] font-sans text-[#6E6E73] uppercase font-semibold block mb-1.5">
                Sector Compaction Trace
              </span>
              {defragModalData.moves.map((m, idx) => (
                <div
                  key={`move-${idx}`}
                  className="py-1.5 border-b border-black/[0.05] last:border-b-0 flex items-center justify-between gap-2"
                >
                  <span className="text-[#1D1D1F] font-medium truncate">
                    {m.file} ({m.alloc_method})
                  </span>
                  <div className="flex items-center gap-1.5 text-[#6E6E73] shrink-0">
                    <span>[{m.from_blocks.join(",")}]</span>
                    <ArrowRight className="w-3 h-3 text-[#0071E3]" aria-hidden="true" />
                    <span className="text-emerald-700 font-semibold">
                      [{m.to_blocks.join(",")}]
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-black/[0.06] flex justify-end">
              <button
                type="button"
                onClick={() => setDefragModalData(null)}
                className="px-4 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white font-medium text-[12.5px] shadow-sm"
              >
                Done
              </button>
            </div>
          </>
        )}
      </AppleDialog>

      {/* FSCK REPORT NATIVE DIALOG */}
      <AppleDialog
        open={Boolean(fsckModalData)}
        onClose={() => setFsckModalData(null)}
        titleId="fsck-report-title"
        maxWidthClass="max-w-xl"
      >
        {fsckModalData && (
          <>
            <AppleDialogHeader
              titleId="fsck-report-title"
              title="fsck Consistency Report"
              subtitle="Audited all 64 inodes against Bitmap Sector 1 and Superblock ground truth."
              icon={
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/80 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
              }
              onClose={() => setFsckModalData(null)}
            />

            {fsckModalData.anomalies.length === 0 ? (
              <div className="p-6 text-center bg-emerald-50/70 border border-emerald-200 rounded-xl my-2 text-emerald-800 text-[13px] font-medium">
                No anomalies detected. 100% block ownership consistency verified.
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-64 mb-4">
                {fsckModalData.anomalies.map((a, idx) => (
                  <div
                    key={`anom-${idx}`}
                    className="p-3.5 rounded-xl bg-[#F7F7FA] border border-black/[0.06] text-[12px]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1 font-mono">
                      <span className="text-amber-800 font-semibold">
                        [{a.severity}] {a.type}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                        {a.fixed ? "REPAIRED" : "UNREPAIRED"}
                      </span>
                    </div>
                    <p className="text-[#515154] text-[12px] leading-relaxed">{a.description}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-auto pt-3 border-t border-black/[0.06] flex items-center justify-between">
              <span className="text-[12px] text-[#515154]">
                Volume Status:{" "}
                <strong className="font-mono text-emerald-700">
                  {fsckModalData.state.metrics.health_status}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setFsckModalData(null)}
                className="px-4 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white font-medium text-[12.5px] shadow-sm"
              >
                Done
              </button>
            </div>
          </>
        )}
      </AppleDialog>

      {/* FORMAT / ERASE CONFIRMATION DIALOG */}
      <AppleConfirmDialog
        open={isFormatConfirmOpen}
        title="Erase & Reformat Volume?"
        description="All files, directories, and allocated blocks in disk.img will be zeroed. Only Root Directory Inode #0 will remain."
        confirmLabel="Erase Volume"
        destructive
        onConfirm={confirmFormatVolume}
        onCancel={() => setIsFormatConfirmOpen(false)}
      />

      {/* Collapsible Bottom Kernel Console */}
      <WebTerminal
        state={state}
        onRefresh={refreshState}
        onOpenDefragModal={setDefragModalData}
        onOpenFsckModal={setFsckModalData}
      />
    </div>
  );
}

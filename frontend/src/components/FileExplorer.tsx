import React, { useState, useMemo } from "react";
import {
  FileText,
  Folder,
  FolderPlus,
  FilePlus,
  Trash2,
  Eye,
  Check,
  AlertCircle,
  Search,
} from "lucide-react";
import { InodeState, FileDetailResponse } from "../types/vfs";
import { api } from "../api/client";
import {
  AppleDialog,
  AppleDialogHeader,
  AppleConfirmDialog,
} from "./AppleDialog";

interface FileExplorerProps {
  inodes: InodeState[];
  selectedInode: InodeState | null;
  onSelectInode: (inode: InodeState | null) => void;
  onHoverInode: (inode: InodeState | null) => void;
  isFileModalOpen: boolean;
  onCloseFileModal: () => void;
  isMkdirModalOpen: boolean;
  onCloseMkdirModal: () => void;
  onRefresh: () => void;
  onSelectBlock: (blockId: number | null) => void;
  onErrorNotice?: (msg: string) => void;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({
  inodes,
  selectedInode,
  onSelectInode,
  onHoverInode,
  isFileModalOpen,
  onCloseFileModal,
  isMkdirModalOpen,
  onCloseMkdirModal,
  onRefresh,
  onSelectBlock,
  onErrorNotice,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileContent, setFileContent] = useState("");
  const [fileSize, setFileSize] = useState(1024);
  const [allocMethod, setAllocMethod] = useState(0);
  const [fitStrategy, setFitStrategy] = useState("first_fit");
  const [parentInode, setParentInode] = useState(0);

  const [dirName, setDirName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [previewContent, setPreviewContent] = useState<FileDetailResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InodeState | null>(null);

  const activeInodes = useMemo(
    () => inodes.filter((i) => i.in_use === 1 && i.inode_id !== 0),
    [inodes]
  );

  const directories = useMemo(
    () => inodes.filter((i) => i.in_use === 1 && i.file_type === 1),
    [inodes]
  );

  const filteredInodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return activeInodes
        .filter(
          (i) =>
            i.name.toLowerCase().includes(q) ||
            i.alloc_label.toLowerCase().includes(q) ||
            String(i.inode_id).includes(q)
        )
        .map((inode) => ({ inode, depth: 0 }));
    }

    // Build clean hierarchical traversal (dirs before files at each depth)
    const byParent = new Map<number, InodeState[]>();
    for (const item of activeInodes) {
      const p = item.parent_inode ?? 0;
      const list = byParent.get(p) || [];
      list.push(item);
      byParent.set(p, list);
    }

    const ordered: { inode: InodeState; depth: number }[] = [];
    const visited = new Set<number>();

    const walk = (parentId: number, depth: number) => {
      const children = (byParent.get(parentId) || []).slice().sort((a, b) => {
        if (a.file_type !== b.file_type) return b.file_type - a.file_type;
        return a.inode_id - b.inode_id;
      });
      for (const child of children) {
        if (visited.has(child.inode_id)) continue;
        visited.add(child.inode_id);
        ordered.push({ inode: child, depth });
        if (child.file_type === 1) {
          walk(child.inode_id, Math.min(depth + 1, 3));
        }
      }
    };

    walk(0, 0);
    // Append any orphans just in case
    for (const item of activeInodes) {
      if (!visited.has(item.inode_id)) {
        ordered.push({ inode: item, depth: 0 });
      }
    }
    return ordered;
  }, [activeInodes, searchQuery]);

  const handleCreateFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileName.trim()) {
      setFormError("File name is required.");
      return;
    }
    setFormError("");
    setIsSubmitting(true);

    try {
      await api.createFile({
        name: fileName.trim(),
        content: fileContent,
        size_bytes: fileSize,
        alloc_method: allocMethod,
        parent_inode: parentInode,
        fit_strategy: fitStrategy,
      });
      setFileName("");
      setFileContent("");
      setFileSize(1024);
      setParentInode(0);
      onCloseFileModal();
      onRefresh();
    } catch (err: any) {
      setFormError(err.message || "Failed to create file.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMkdir = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirName.trim()) {
      setFormError("Directory name is required.");
      return;
    }
    setFormError("");
    setIsSubmitting(true);

    try {
      await api.mkdir(dirName.trim(), parentInode);
      setDirName("");
      setParentInode(0);
      onCloseMkdirModal();
      onRefresh();
    } catch (err: any) {
      setFormError(err.message || "Failed to create directory.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.inode_id;
    setDeleteTarget(null);
    try {
      await api.deleteFile(id);
      if (selectedInode?.inode_id === id) {
        onSelectInode(null);
      }
      onRefresh();
    } catch (err: any) {
      if (onErrorNotice) {
        onErrorNotice(`Delete Error: ${err.message}`);
      }
    }
  };

  const handleViewContent = async (inodeId: number) => {
    try {
      const detail = await api.getFile(inodeId);
      setPreviewContent(detail);
    } catch (err: any) {
      if (onErrorNotice) {
        onErrorNotice(`Read Error: ${err.message}`);
      }
    }
  };

  const getAllocBadge = (method: number) => {
    switch (method) {
      case 0:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80">
            Contiguous
          </span>
        );
      case 1:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/80">
            Linked
          </span>
        );
      case 2:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-sky-50 text-sky-700 border border-sky-200/80">
            Indexed
          </span>
        );
      default:
        return null;
    }
  };

  const closeFileModalClean = () => {
    setFormError("");
    onCloseFileModal();
  };

  const closeMkdirModalClean = () => {
    setFormError("");
    onCloseMkdirModal();
  };

  return (
    <section className="bg-white border border-black/[0.07] rounded-[20px] shadow-apple-card p-5 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 mb-3 border-b border-black/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#F2F2F7] border border-black/[0.06] flex items-center justify-center">
            <Folder className="w-3.5 h-3.5 text-[#0071E3]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-[13.5px] font-semibold text-[#1D1D1F] tracking-tight leading-tight">
              Volume Hierarchy
            </h2>
            <p className="text-[11px] text-[#6E6E73] tabular-nums">
              {activeInodes.length} of 63 Inodes allocated
            </p>
          </div>
        </div>
      </div>

      {/* Finder-style Search Bar */}
      {activeInodes.length > 0 && (
        <div className="relative mb-3">
          <Search
            className="w-3.5 h-3.5 text-[#6E6E73] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filter inodes by name or allocation type"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter files or strategy..."
            className="w-full bg-[#F2F2F7]/90 hover:bg-[#EAECEF] focus:bg-white border border-transparent focus:border-[#0071E3]/40 rounded-[10px] pl-8 pr-3 py-1.5 text-[12px] text-[#1D1D1F] placeholder-[#6E6E73] outline-none transition-all"
          />
        </div>
      )}

      {/* Inode Source List */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 max-h-[600px]">
        {/* Root Directory Card */}
        <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F7F7FA] border border-black/[0.05]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Folder className="w-4 h-4 text-[#0071E3] shrink-0" aria-hidden="true" />
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[12.5px] font-semibold text-[#1D1D1F] truncate">/ (Root)</span>
              <span className="text-[10px] font-mono text-[#6E6E73] bg-white px-1.5 py-0.5 rounded border border-black/[0.06]">
                #0
              </span>
            </div>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6E6E73]">
            System
          </span>
        </div>

        {activeInodes.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl bg-[#FAFAFC] border border-dashed border-black/[0.09]">
            <p className="text-[12.5px] font-medium text-[#515154]">No files on volume</p>
            <p className="text-[11px] text-[#6E6E73] mt-1">
              Click <strong>New File</strong> or <strong>Age</strong> in the toolbar to populate disk.img.
            </p>
          </div>
        ) : filteredInodes.length === 0 ? (
          <div className="text-center py-8 text-[#6E6E73] text-[12px]">
            No matching inodes for "{searchQuery}".
          </div>
        ) : (
          filteredInodes.map(({ inode, depth }) => {
            const isSelected = selectedInode?.inode_id === inode.inode_id;
            return (
              <div
                key={inode.inode_id}
                style={depth > 0 ? { marginLeft: `${depth * 14}px` } : undefined}
                onClick={() => onSelectInode(isSelected ? null : inode)}
                onMouseEnter={() => onHoverInode(inode)}
                onMouseLeave={() => onHoverInode(null)}
                className={`flex flex-col p-3 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#0071E3]/[0.06] border-[#0071E3]/45 shadow-sm"
                    : "bg-white border-black/[0.07] hover:border-black/[0.15] hover:bg-[#FAFAFC]"
                }`}
              >
                {/* Row 1: Identity + Inline Controls */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {inode.file_type === 1 ? (
                      <Folder className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                    ) : (
                      <FileText className="w-4 h-4 text-[#515154] shrink-0" aria-hidden="true" />
                    )}
                    <span className="text-[12.5px] font-semibold text-[#1D1D1F] truncate">
                      {inode.name}
                    </span>
                    <span className="text-[10.5px] font-mono text-[#6E6E73] tabular-nums shrink-0">
                      #{inode.inode_id}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {inode.file_type === 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewContent(inode.inode_id);
                        }}
                        aria-label={`Inspect content of ${inode.name}`}
                        className="p-1.5 rounded-lg text-[#6E6E73] hover:text-[#0071E3] hover:bg-[#0071E3]/10 transition-colors"
                        title="Inspect Decoded Content"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(inode);
                      }}
                      aria-label={`Delete ${inode.name}`}
                      className="p-1.5 rounded-lg text-[#6E6E73] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete Inode"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Row 2: Strategy Pill + Size & Seek */}
                <div className="mt-2 pt-2 border-t border-black/[0.05] flex items-center justify-between gap-2 text-[11px] tabular-nums">
                  <div className="flex items-center gap-1.5">
                    {inode.file_type === 1 ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-sky-50 text-sky-700 border border-sky-200">
                        Directory
                      </span>
                    ) : (
                      getAllocBadge(inode.alloc_method)
                    )}
                    <span className="font-mono text-[#515154] text-[10.5px]">
                      {inode.size_bytes.toLocaleString()} B · {inode.block_count} blks
                    </span>
                  </div>
                  <span className="font-mono text-[10.5px] text-[#6E6E73] shrink-0">
                    Seek <strong className="text-[#1D1D1F]">{inode.seek_distance}</strong>
                  </span>
                </div>

                {/* Row 3: Allocated Block Chain Pills */}
                {isSelected && inode.blocks_chain.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-[#0071E3]/15">
                    <span className="text-[10px] text-[#515154] block mb-1.5 font-semibold uppercase tracking-wider">
                      Sector Chain
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {inode.blocks_chain.map((bId, idx) => (
                        <button
                          key={`chain-pill-${inode.inode_id}-${bId}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBlock(bId);
                          }}
                          className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-mono tabular-nums transition-colors ${
                            bId === inode.index_block
                              ? "bg-purple-100 text-purple-800 border border-purple-300 font-semibold"
                              : "bg-white hover:bg-[#F2F2F7] text-[#1D1D1F] border border-black/[0.1]"
                          }`}
                        >
                          {bId === inode.index_block ? `Idx:${bId}` : `#${bId}`}
                          {idx < inode.blocks_chain.length - 1 && " →"}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* CREATE FILE NATIVE DIALOG */}
      <AppleDialog
        open={isFileModalOpen}
        onClose={closeFileModalClean}
        titleId="create-file-dialog-title"
        maxWidthClass="max-w-xl"
      >
        <AppleDialogHeader
          titleId="create-file-dialog-title"
          title="Create File on Raw Volume"
          subtitle="Allocates physical blocks and writes little-endian binary structs to disk.img."
          icon={
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0071E3] border border-blue-200/80 flex items-center justify-center">
              <FilePlus className="w-5 h-5" aria-hidden="true" />
            </div>
          }
          onClose={closeFileModalClean}
        />

        {formError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[12px] flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateFile} className="space-y-4 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="vaultfs-file-name"
                className="block text-[12px] font-medium text-[#1D1D1F] mb-1.5"
              >
                File Name
              </label>
              <input
                id="vaultfs-file-name"
                type="text"
                autoFocus
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="e.g., telemetry_dump.log"
                className="w-full bg-[#F7F7FA] focus:bg-white border border-black/[0.12] focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/15 rounded-xl px-3.5 py-2 text-[13px] text-[#1D1D1F] placeholder-[#8E8E93] outline-none transition-all"
                required
              />
            </div>

            <div>
              <label
                htmlFor="vaultfs-parent-dir"
                className="block text-[12px] font-medium text-[#1D1D1F] mb-1.5"
              >
                Parent Folder
              </label>
              <select
                id="vaultfs-parent-dir"
                value={parentInode}
                onChange={(e) => setParentInode(Number(e.target.value))}
                className="w-full bg-[#F7F7FA] focus:bg-white border border-black/[0.12] focus:border-[#0071E3] rounded-xl px-3 py-2 text-[13px] text-[#1D1D1F] outline-none"
              >
                {directories.map((dir) => (
                  <option key={dir.inode_id} value={dir.inode_id}>
                    {dir.name} (#{dir.inode_id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Allocation Strategy Selector */}
          <div>
            <span className="block text-[12px] font-medium text-[#1D1D1F] mb-1.5">
              Allocation Strategy
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                aria-pressed={allocMethod === 0}
                onClick={() => setAllocMethod(0)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  allocMethod === 0
                    ? "bg-emerald-50/90 border-emerald-500 ring-1 ring-emerald-500/30"
                    : "bg-[#F7F7FA] border-black/[0.08] hover:border-black/20"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[12px] font-semibold text-emerald-800">Contiguous (0)</span>
                  {allocMethod === 0 && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                </div>
                <p className="text-[11px] text-[#515154] leading-snug">
                  O(1) direct addressing. Fails under external fragmentation.
                </p>
              </button>

              <button
                type="button"
                aria-pressed={allocMethod === 1}
                onClick={() => setAllocMethod(1)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  allocMethod === 1
                    ? "bg-indigo-50/90 border-indigo-500 ring-1 ring-indigo-500/30"
                    : "bg-[#F7F7FA] border-black/[0.08] hover:border-black/20"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[12px] font-semibold text-indigo-800">Linked (1)</span>
                  {allocMethod === 1 && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                </div>
                <p className="text-[11px] text-[#515154] leading-snug">
                  Zero external fragmentation. O(N) pointer chain traversal.
                </p>
              </button>

              <button
                type="button"
                aria-pressed={allocMethod === 2}
                onClick={() => setAllocMethod(2)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  allocMethod === 2
                    ? "bg-sky-50/90 border-sky-500 ring-1 ring-sky-500/30"
                    : "bg-[#F7F7FA] border-black/[0.08] hover:border-black/20"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[12px] font-semibold text-sky-800">Indexed (2)</span>
                  {allocMethod === 2 && <Check className="w-3.5 h-3.5 text-sky-600" />}
                </div>
                <p className="text-[11px] text-[#515154] leading-snug">
                  O(1) index block lookup. Modern filesystem standard.
                </p>
              </button>
            </div>
          </div>

          {allocMethod === 0 && (
            <div className="bg-[#F7F7FA] p-3.5 rounded-xl border border-black/[0.06]">
              <span className="block text-[12px] font-medium text-[#1D1D1F] mb-2">
                Contiguous Fit Heuristic
              </span>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-[12px] text-[#1D1D1F] cursor-pointer">
                  <input
                    type="radio"
                    name="fit"
                    value="first_fit"
                    checked={fitStrategy === "first_fit"}
                    onChange={(e) => setFitStrategy(e.target.value)}
                    className="accent-[#0071E3]"
                  />
                  <span>First-Fit (First sufficient gap)</span>
                </label>
                <label className="flex items-center gap-2 text-[12px] text-[#1D1D1F] cursor-pointer">
                  <input
                    type="radio"
                    name="fit"
                    value="best_fit"
                    checked={fitStrategy === "best_fit"}
                    onChange={(e) => setFitStrategy(e.target.value)}
                    className="accent-[#0071E3]"
                  />
                  <span>Best-Fit (Tightest sufficient gap)</span>
                </label>
              </div>
            </div>
          )}

          {/* Target File Size Slider */}
          <div>
            <div className="flex items-center justify-between text-[12px] font-medium text-[#1D1D1F] mb-1.5 tabular-nums">
              <label htmlFor="vaultfs-file-size">
                Target File Size: <strong>{fileSize.toLocaleString()} Bytes</strong>
              </label>
              <span className="text-[#6E6E73] font-mono text-[11px]">
                {Math.ceil(fileSize / (allocMethod === 1 ? 508 : 512))}{" "}
                {allocMethod === 2 ? "+ 1 index block" : "data blocks"}
              </span>
            </div>
            <input
              id="vaultfs-file-size"
              type="range"
              min="128"
              max="8192"
              step="128"
              value={fileSize}
              onChange={(e) => setFileSize(Number(e.target.value))}
              className="w-full accent-[#0071E3] cursor-pointer"
            />
          </div>

          {/* Payload Textarea */}
          <div>
            <div className="flex items-center justify-between text-[12px] font-medium text-[#1D1D1F] mb-1.5">
              <label htmlFor="vaultfs-file-payload">Payload Content (Optional)</label>
              {fileContent && (
                <span className="text-[11px] font-mono text-[#6E6E73] tabular-nums">
                  {new TextEncoder().encode(fileContent).length} B typed
                </span>
              )}
            </div>
            <textarea
              id="vaultfs-file-payload"
              value={fileContent}
              onChange={(e) => setFileContent(e.target.value)}
              placeholder="Optional text payload. If size exceeds content length, content repeats up to target bytes."
              rows={3}
              className="w-full bg-[#F7F7FA] focus:bg-white border border-black/[0.12] focus:border-[#0071E3] rounded-xl px-3.5 py-2 text-[12px] text-[#1D1D1F] placeholder-[#8E8E93] outline-none font-mono resize-y"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-black/[0.06]">
            <button
              type="button"
              onClick={closeFileModalClean}
              className="px-4 py-2 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1D1D1F] text-[12.5px] font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-[12.5px] font-semibold shadow-sm transition-colors disabled:opacity-50"
            >
              {isSubmitting ? "Writing disk.img..." : "Create & Persist"}
            </button>
          </div>
        </form>
      </AppleDialog>

      {/* MKDIR NATIVE DIALOG */}
      <AppleDialog
        open={isMkdirModalOpen}
        onClose={closeMkdirModalClean}
        titleId="create-dir-dialog-title"
        maxWidthClass="max-w-md"
      >
        <AppleDialogHeader
          titleId="create-dir-dialog-title"
          title="Create Directory"
          subtitle="Allocates a new directory inode entry inside the hierarchy."
          icon={
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0284C7] border border-sky-200/80 flex items-center justify-center">
              <FolderPlus className="w-5 h-5" aria-hidden="true" />
            </div>
          }
          onClose={closeMkdirModalClean}
        />

        {formError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[12px] flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleMkdir} className="space-y-4">
          <div>
            <label
              htmlFor="vaultfs-dir-name"
              className="block text-[12px] font-medium text-[#1D1D1F] mb-1.5"
            >
              Directory Name
            </label>
            <input
              id="vaultfs-dir-name"
              type="text"
              autoFocus
              value={dirName}
              onChange={(e) => setDirName(e.target.value)}
              placeholder="e.g., system_logs"
              className="w-full bg-[#F7F7FA] focus:bg-white border border-black/[0.12] focus:border-[#0071E3] rounded-xl px-3.5 py-2 text-[13px] text-[#1D1D1F] placeholder-[#8E8E93] outline-none transition-all"
              required
            />
          </div>

          <div>
            <label
              htmlFor="vaultfs-mkdir-parent"
              className="block text-[12px] font-medium text-[#1D1D1F] mb-1.5"
            >
              Parent Folder
            </label>
            <select
              id="vaultfs-mkdir-parent"
              value={parentInode}
              onChange={(e) => setParentInode(Number(e.target.value))}
              className="w-full bg-[#F7F7FA] focus:bg-white border border-black/[0.12] focus:border-[#0071E3] rounded-xl px-3 py-2 text-[13px] text-[#1D1D1F] outline-none"
            >
              {directories.map((dir) => (
                <option key={dir.inode_id} value={dir.inode_id}>
                  {dir.name} (#{dir.inode_id})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-black/[0.06]">
            <button
              type="button"
              onClick={closeMkdirModalClean}
              className="px-4 py-2 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1D1D1F] text-[12.5px] font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-[12.5px] font-semibold shadow-sm transition-colors disabled:opacity-50"
            >
              {isSubmitting ? "Creating..." : "Create Directory"}
            </button>
          </div>
        </form>
      </AppleDialog>

      {/* INSPECT CONTENT NATIVE DIALOG */}
      <AppleDialog
        open={Boolean(previewContent)}
        onClose={() => setPreviewContent(null)}
        titleId="inspect-file-dialog-title"
        maxWidthClass="max-w-2xl"
      >
        {previewContent && (
          <>
            <AppleDialogHeader
              titleId="inspect-file-dialog-title"
              title={`${previewContent.name} (#${previewContent.inode_id})`}
              subtitle={`${previewContent.alloc_label} · ${previewContent.size_bytes.toLocaleString()} Bytes · ${previewContent.block_count} blocks`}
              icon={
                <div className="w-10 h-10 rounded-xl bg-[#F2F2F7] text-[#1D1D1F] border border-black/[0.08] flex items-center justify-center">
                  <FileText className="w-5 h-5" aria-hidden="true" />
                </div>
              }
              onClose={() => setPreviewContent(null)}
            />

            <div className="flex-1 overflow-y-auto bg-[#F7F7FA] border border-black/[0.06] rounded-xl p-4 font-mono text-[12px] text-[#1D1D1F] whitespace-pre-wrap select-text max-h-[45dvh]">
              {previewContent.content || "// (Empty file)"}
            </div>

            <div className="mt-4 pt-3 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-[#6E6E73]">
              <span className="font-mono tabular-nums">
                Chain: [{previewContent.blocks_chain.join(" → ")}]
              </span>
              <button
                type="button"
                onClick={() => setPreviewContent(null)}
                className="px-4 py-1.5 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-[12.5px] font-medium"
              >
                Done
              </button>
            </div>
          </>
        )}
      </AppleDialog>

      {/* DELETE CONFIRMATION DIALOG */}
      <AppleConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete "${deleteTarget.name}"?` : "Delete File?"}
        description={
          deleteTarget
            ? `Inode #${deleteTarget.inode_id} and its ${deleteTarget.block_count} allocated disk block(s) will be freed back to the volume bitmap.`
            : ""
        }
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
};

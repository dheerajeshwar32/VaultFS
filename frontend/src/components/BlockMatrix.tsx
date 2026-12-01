import React, { useMemo } from "react";
import { BlockState, InodeState } from "../types/vfs";
import { Layers, X, Hash, ArrowRight } from "lucide-react";

interface BlockMatrixProps {
  blocks: BlockState[];
  inodes: InodeState[];
  selectedBlockId: number | null;
  onSelectBlock: (blockId: number | null) => void;
  selectedInode: InodeState | null;
  hoveredInode: InodeState | null;
  showAllPointers: boolean;
  onSelectInodeById?: (inodeId: number) => void;
}

export const BlockMatrix: React.FC<BlockMatrixProps> = ({
  blocks,
  inodes,
  selectedBlockId,
  onSelectBlock,
  selectedInode,
  hoveredInode,
  showAllPointers,
  onSelectInodeById,
}) => {
  const activeFocusInode = hoveredInode || selectedInode;

  const selectedBlock = useMemo(() => {
    if (selectedBlockId === null) return null;
    return blocks.find((b) => b.block_id === selectedBlockId) || null;
  }, [blocks, selectedBlockId]);

  const getCoords = (blockId: number) => {
    const col = blockId % 16;
    const row = Math.floor(blockId / 16);
    return {
      x: col * 100 + 50,
      y: row * 100 + 50,
    };
  };

  // Vector overlay for Linked chains, Indexed hub-and-spokes, and Contiguous runs
  const pointerElements = useMemo(() => {
    const targetsToRender: InodeState[] = [];

    if (showAllPointers) {
      targetsToRender.push(
        ...inodes.filter((i) => i.file_type === 0 && i.blocks_chain.length > 0)
      );
    } else if (activeFocusInode && activeFocusInode.file_type === 0) {
      targetsToRender.push(activeFocusInode);
    }

    const lines: React.ReactNode[] = [];

    targetsToRender.forEach((inode) => {
      const chain = inode.blocks_chain;
      if (!chain || chain.length === 0) return;

      // 1. Linked Allocation: Smooth Apple Indigo pointer curves
      if (inode.alloc_method === 1 && chain.length > 1) {
        for (let i = 0; i < chain.length - 1; i++) {
          const from = getCoords(chain[i]);
          const to = getCoords(chain[i + 1]);

          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const curvature = Math.min(48, dist * 0.12);
          const cx = (from.x + to.x) / 2 - (dy / (dist || 1)) * curvature;
          const cy = (from.y + to.y) / 2 + (dx / (dist || 1)) * curvature;

          const pathD = `M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`;

          lines.push(
            <g key={`linked-ptr-${inode.inode_id}-${chain[i]}-${chain[i + 1]}`}>
              <path
                d={pathD}
                fill="none"
                stroke="#5856D6"
                strokeWidth="3.5"
                strokeDasharray="8 5"
                strokeOpacity="0.92"
                className="animate-dash"
                markerEnd="url(#arrow-indigo)"
              />
              <circle cx={from.x} cy={from.y} r="5.5" fill="#4338CA" />
            </g>
          );
        }
      }

      // 2. Indexed Allocation: Hub-and-spoke Sky Blue vectors from Purple Index Block
      if (inode.alloc_method === 2 && inode.index_block !== -1) {
        const hub = getCoords(inode.index_block);
        const dataTargets = chain.filter((b) => b !== inode.index_block);

        dataTargets.forEach((targetBlockId) => {
          const target = getCoords(targetBlockId);
          lines.push(
            <g key={`indexed-laser-${inode.inode_id}-${targetBlockId}`}>
              <line
                x1={hub.x}
                y1={hub.y}
                x2={target.x}
                y2={target.y}
                stroke="#0284C7"
                strokeWidth="2.8"
                strokeDasharray="6 4"
                strokeOpacity="0.85"
                className="animate-dash"
                markerEnd="url(#arrow-sky)"
              />
              <circle cx={target.x} cy={target.y} r="4.5" fill="#0369A1" />
            </g>
          );
        });

        lines.push(
          <circle
            key={`indexed-hub-${inode.inode_id}`}
            cx={hub.x}
            cy={hub.y}
            r="17"
            fill="none"
            stroke="#9333EA"
            strokeWidth="3.5"
            strokeDasharray="5 4"
            className="animate-spin"
            style={{ transformOrigin: `${hub.x}px ${hub.y}px`, animationDuration: "10s" }}
          />
        );
      }

      // 3. Contiguous Allocation: Crisp Emerald focus outline on active run
      if (inode.alloc_method === 0 && chain.length > 0) {
        chain.forEach((blockId) => {
          const c = getCoords(blockId);
          lines.push(
            <rect
              key={`contig-box-${inode.inode_id}-${blockId}`}
              x={c.x - 42}
              y={c.y - 42}
              width="84"
              height="84"
              rx="12"
              fill="none"
              stroke="#059669"
              strokeWidth="4"
              strokeOpacity="0.92"
            />
          );
        });
      }
    });

    return lines;
  }, [showAllPointers, activeFocusInode, inodes]);

  const getBlockStyle = (block: BlockState) => {
    const isSelected = selectedBlockId === block.block_id;
    const isOwnerFocused =
      activeFocusInode &&
      activeFocusInode.file_type === 0 &&
      activeFocusInode.blocks_chain.includes(block.block_id);

    let base =
      "border rounded-[7px] transition-all duration-150 cursor-pointer relative overflow-hidden flex flex-col justify-between p-[3px] sm:p-1 text-left ";

    if (isSelected) {
      base += "ring-2 ring-[#0071E3] ring-offset-1 ring-offset-[#F7F8FA] scale-[1.09] z-20 shadow-md ";
    } else if (isOwnerFocused) {
      base += "ring-2 ring-[#1D1D1F]/40 scale-[1.03] z-10 shadow-sm ";
    }

    switch (block.status) {
      case "SUPERBLOCK":
      case "BITMAP":
      case "INODE":
        return base + "bg-amber-50/90 border-amber-300/90 text-amber-800 hover:bg-amber-100/80";
      case "CONTIGUOUS":
        return base + "bg-emerald-50 border-emerald-300/90 text-emerald-800 hover:bg-emerald-100/80";
      case "LINKED":
        return base + "bg-indigo-50 border-indigo-300/90 text-indigo-800 hover:bg-indigo-100/80";
      case "INDEXED":
        return base + "bg-sky-50 border-sky-300/90 text-sky-800 hover:bg-sky-100/80";
      case "INDEX_BLOCK":
        return (
          base +
          "bg-purple-100 border-purple-400 text-purple-900 shadow-[inset_0_0_0_1px_rgba(147,51,234,0.2)] hover:bg-purple-200/70"
        );
      case "CORRUPTED":
        return base + "bg-rose-50 border-rose-400 text-rose-800 hover:bg-rose-100";
      case "FREE":
      default:
        return (
          base +
          "bg-white border-black/[0.07] text-[#8E8E93] hover:border-black/20 hover:bg-[#F2F2F7] hover:text-[#1D1D1F]"
        );
    }
  };

  const formattedHexLines = useMemo(() => {
    if (!selectedBlock) return [];
    const hexTokens = selectedBlock.hex_preview.split(" ");
    const asciiChars = selectedBlock.ascii_preview.split("");
    const lines = [];

    for (let row = 0; row < 4; row++) {
      const offset = (row * 16).toString(16).padStart(4, "0");
      const rowHex = hexTokens.slice(row * 16, row * 16 + 16);
      const rowAscii = asciiChars.slice(row * 16, row * 16 + 16).join("");

      const part1 = rowHex.slice(0, 8).join(" ");
      const part2 = rowHex.slice(8, 16).join(" ");
      const fullHexStr = `${part1.padEnd(23)}  ${part2.padEnd(23)}`;

      lines.push({
        offset,
        hex: fullHexStr,
        ascii: rowAscii,
      });
    }
    return lines;
  }, [selectedBlock]);

  const getStatusPillClass = (status: string) => {
    switch (status) {
      case "CONTIGUOUS":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "LINKED":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "INDEXED":
        return "bg-sky-50 text-sky-700 border-sky-200";
      case "INDEX_BLOCK":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "CORRUPTED":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "FREE":
        return "bg-[#F2F2F7] text-[#515154] border-black/[0.08]";
      default:
        return "bg-amber-50 text-amber-800 border-amber-200";
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Physical Sector Matrix Card */}
      <section className="bg-white border border-black/[0.07] rounded-[20px] shadow-apple-card p-5">
        {/* Title Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3.5 border-b border-black/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#F2F2F7] border border-black/[0.06] flex items-center justify-center">
              <Layers className="w-3.5 h-3.5 text-[#0071E3]" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[13.5px] font-semibold text-[#1D1D1F] tracking-tight leading-tight">
                Physical Sector Map
              </h2>
              <p className="text-[11px] text-[#6E6E73] tabular-nums">
                16×16 Matrix · 256 Sectors · 512 B / block
              </p>
            </div>
          </div>

          <div className="text-[11.5px]">
            {activeFocusInode ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0071E3]/10 text-[#004999] font-medium border border-[#0071E3]/20 tabular-nums max-w-[230px] truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0071E3] shrink-0" />
                <span className="truncate">{activeFocusInode.name}</span>
                <span className="opacity-70 shrink-0">({activeFocusInode.blocks_chain.length})</span>
              </span>
            ) : (
              <span className="text-[#6E6E73] text-[11px]">Click a sector to inspect hex</span>
            )}
          </div>
        </div>

        {/* Constrained Aspect-Square Plate */}
        <div className="relative w-full max-w-[600px] aspect-square mx-auto bg-[#F7F8FA] rounded-2xl p-2 sm:p-2.5 border border-black/[0.05]">
          {/* Interactive SVG Pointer Overlay */}
          <svg
            viewBox="0 0 1600 1600"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
          >
            <defs>
              <marker
                id="arrow-indigo"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#4338CA" />
              </marker>
              <marker
                id="arrow-sky"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0369A1" />
              </marker>
            </defs>
            {pointerElements}
          </svg>

          {/* 16x16 Interactive Sector Grid */}
          <div className="grid grid-cols-16 gap-[3px] sm:gap-1 w-full h-full relative z-10">
            {blocks.map((block) => {
              const occupancyPct = Math.min(100, Math.round((block.used_bytes / 512) * 100));
              const isSelected = selectedBlockId === block.block_id;

              return (
                <button
                  key={block.block_id}
                  type="button"
                  onClick={() => onSelectBlock(isSelected ? null : block.block_id)}
                  className={getBlockStyle(block)}
                  aria-label={`Sector ${block.block_id}, ${block.status}, owner ${block.owner_name}, ${block.used_bytes} of 512 bytes`}
                  aria-pressed={isSelected}
                  title={`Sector #${block.block_id} · ${block.status} · Owner: ${block.owner_name} (${block.used_bytes}/512 B)`}
                >
                  {/* Top Row: Clean Monospace Sector ID + Geometric Role Indicator */}
                  <div className="flex items-center justify-between w-full">
                    <span className="font-mono text-[8px] sm:text-[9px] font-medium tracking-tighter tabular-nums leading-none">
                      {String(block.block_id).padStart(3, "0")}
                    </span>
                    {block.status === "INDEX_BLOCK" && (
                      <span
                        className="w-1.5 h-1.5 rounded-[2px] bg-[#9333EA] shrink-0"
                        title="Index Pointer Block"
                      />
                    )}
                    {block.status === "CORRUPTED" && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0"
                        title="Corrupted Sector"
                      />
                    )}
                    {(block.status === "SUPERBLOCK" || block.status === "BITMAP") && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0"
                        title={block.status}
                      />
                    )}
                  </div>

                  {/* Bottom Occupancy Meter */}
                  <div className="w-full bg-black/[0.07] h-[3px] rounded-full overflow-hidden mt-auto">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        block.status === "FREE"
                          ? "bg-transparent"
                          : block.status === "CONTIGUOUS"
                          ? "bg-emerald-500"
                          : block.status === "LINKED"
                          ? "bg-[#5856D6]"
                          : block.status === "INDEXED"
                          ? "bg-[#0284C7]"
                          : block.status === "INDEX_BLOCK"
                          ? "bg-[#9333EA]"
                          : block.status === "CORRUPTED"
                          ? "bg-rose-500"
                          : "bg-amber-500"
                      }`}
                      style={{ width: `${occupancyPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Minimalist Legend */}
        <div className="mt-4 pt-3 border-t border-black/[0.06] flex items-center justify-center flex-wrap gap-x-4 gap-y-2 text-[11px] font-medium text-[#515154]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-amber-100 border border-amber-400" />
            <span>System (0–9)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-100 border border-emerald-400" />
            <span>Contiguous</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-indigo-100 border border-indigo-400" />
            <span>Linked</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-sky-100 border border-sky-400" />
            <span>Indexed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-purple-100 border border-purple-500" />
            <span>Index Block</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-white border border-black/15" />
            <span>Free</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-rose-100 border border-rose-500" />
            <span>Fault</span>
          </div>
        </div>
      </section>

      {/* Canonical Hexdump -C Sector Inspector */}
      {selectedBlock && (
        <section className="bg-white border border-black/[0.08] rounded-[20px] p-5 shadow-apple-card animate-fade-in relative">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3.5 pb-3 border-b border-black/[0.06]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#F2F2F7] border border-black/[0.06] text-[#0071E3] flex items-center justify-center shrink-0">
                <Hash className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-[13.5px] font-semibold text-[#1D1D1F] tabular-nums">
                    Sector #{selectedBlock.block_id}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${getStatusPillClass(
                      selectedBlock.status
                    )}`}
                  >
                    {selectedBlock.status}
                  </span>
                </div>
                <p className="text-[11.5px] text-[#6E6E73] mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span>Owner:</span>
                  {selectedBlock.owner_inode > 0 && onSelectInodeById ? (
                    <button
                      type="button"
                      onClick={() => onSelectInodeById(selectedBlock.owner_inode)}
                      className="text-[#0071E3] hover:underline font-medium inline-flex items-center gap-1"
                      title="Highlight owning file's sector chain"
                    >
                      <span>{selectedBlock.owner_name}</span>
                      <span className="font-mono text-[11px]">(#{selectedBlock.owner_inode})</span>
                    </button>
                  ) : (
                    <span className="text-[#1D1D1F] font-medium">
                      {selectedBlock.owner_name}
                      {selectedBlock.owner_inode !== -1 && (
                        <span className="font-mono text-[11px] ml-1">
                          (#{selectedBlock.owner_inode})
                        </span>
                      )}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center flex-wrap gap-2 pr-8 text-[11.5px] font-mono tabular-nums">
              <span className="px-2.5 py-1 rounded-lg bg-[#F7F7FA] border border-black/[0.06] text-[#1D1D1F]">
                <span className="text-[#6E6E73] mr-1">Payload:</span>
                <strong className="text-emerald-700">{selectedBlock.used_bytes}</strong>
                <span className="text-[#6E6E73]"> / 512 B</span>
              </span>
              {selectedBlock.waste_bytes > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-50/80 border border-amber-200/80 text-amber-800">
                  Slack: <strong>{selectedBlock.waste_bytes} B</strong>
                </span>
              )}
              {selectedBlock.next_block !== -1 && (
                <button
                  type="button"
                  onClick={() => onSelectBlock(selectedBlock.next_block)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors"
                >
                  <span>Next #{selectedBlock.next_block}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSelectBlock(null)}
              aria-label="Close sector inspector"
              className="absolute top-4 right-4 w-7 h-7 rounded-full bg-black/[0.05] hover:bg-black/[0.1] text-[#515154] hover:text-[#1D1D1F] flex items-center justify-center transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Hexdump -C Code Surface */}
          <div className="bg-[#F7F7FA] p-3.5 rounded-xl border border-black/[0.06] font-mono text-[11px] leading-relaxed overflow-x-auto select-text">
            <div className="text-[10px] font-semibold text-[#6E6E73] pb-1.5 mb-1.5 border-b border-black/[0.06] flex justify-between gap-6">
              <span>OFFSET</span>
              <span>HEX BYTES (00..07  08..0F)</span>
              <span>ASCII</span>
            </div>
            {formattedHexLines.map((line, idx) => (
              <div
                key={`hex-row-${idx}`}
                className="flex items-center justify-between gap-6 hover:bg-black/[0.03] px-1.5 py-0.5 rounded transition-colors tabular-nums"
              >
                <span className="text-[#6E6E73] shrink-0">{line.offset}</span>
                <span className="text-[#1E40AF] font-medium tracking-wide shrink-0">{line.hex}</span>
                <span className="text-[#047857] border-l border-black/[0.08] pl-3 shrink-0">
                  {line.ascii}
                </span>
              </div>
            ))}
          </div>

          {/* Indexed Targets Jump Pills */}
          {selectedBlock.status === "INDEX_BLOCK" && selectedBlock.indexed_targets.length > 0 && (
            <div className="mt-3 bg-purple-50/70 border border-purple-200/80 p-2.5 rounded-xl flex items-center gap-1.5 flex-wrap text-xs">
              <span className="font-semibold text-purple-800 text-[11px] mr-1">
                Indexed Data Pointers:
              </span>
              {selectedBlock.indexed_targets.map((tb) => (
                <button
                  key={`target-btn-${tb}`}
                  type="button"
                  onClick={() => onSelectBlock(tb)}
                  className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-white hover:bg-purple-100 text-purple-800 border border-purple-200 shadow-[0_1px_1px_rgba(0,0,0,0.03)] transition-colors tabular-nums"
                >
                  #{tb}
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

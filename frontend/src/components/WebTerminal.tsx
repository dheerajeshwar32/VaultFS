import React, { useState, useRef, useEffect } from "react";
import { Terminal as TerminalIcon, ChevronUp, ChevronDown } from "lucide-react";
import { SystemStateResponse } from "../types/vfs";
import { api } from "../api/client";

interface WebTerminalProps {
  state: SystemStateResponse | null;
  onRefresh: () => void;
  onOpenDefragModal?: (res: any) => void;
  onOpenFsckModal?: (res: any) => void;
}

interface LogEntry {
  type: "input" | "output" | "error" | "info";
  text: string;
}

export const WebTerminal: React.FC<WebTerminalProps> = ({
  state,
  onRefresh,
  onOpenDefragModal,
  onOpenFsckModal,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      type: "info",
      text: "VaultFS Kernel Console v1.0 (Little-Endian Binary Driver). Type 'help' or run a quick command above.",
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      inputRef.current?.focus();
    }
  }, [logs, isOpen]);

  const addLog = (type: LogEntry["type"], text: string) => {
    setLogs((prev) => [...prev, { type, text }]);
  };

  const executeCommand = async (cmdStr: string, ensureOpen = false) => {
    const trimmed = cmdStr.trim();
    if (!trimmed) return;
    if (ensureOpen && !isOpen) {
      setIsOpen(true);
    }

    addLog("input", `vaultfs> ${trimmed}`);
    setHistory((prev) => [...prev, trimmed]);
    setHistoryIdx(-1);

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    try {
      switch (cmd) {
        case "help":
          addLog(
            "info",
            "Supported Commands:\n" +
              "  ls                          List active inodes and block chains\n" +
              "  cat <name>                  Decode and print file payload\n" +
              "  stat <name>                 Inspect inode metadata and seek metrics\n" +
              "  touch <name> <bytes> [type] Write file (type: contig | linked | indexed)\n" +
              "  mkdir <name>                Create a subdirectory inode\n" +
              "  rm <name>                   Delete file and free sectors in bitmap\n" +
              "  df                          Show disk capacity and fragmentation telemetry\n" +
              "  age                         Run realistic write/delete aging workload\n" +
              "  defrag                      Compact allocated sectors starting at Block 10\n" +
              "  corrupt                     Inject bitmap leak and superblock mismatch\n" +
              "  fsck                        Verify against inode ground truth and repair\n" +
              "  format                      Zero and reformat disk.img\n" +
              "  clear                       Clear console history"
          );
          break;

        case "clear":
          setLogs([]);
          break;

        case "ls": {
          const inodes = state?.inodes || [];
          if (inodes.length <= 1) {
            addLog("output", "Volume contains only root directory '/'.");
          } else {
            const byId = new Map(inodes.map((n) => [n.inode_id, n]));
            const lines = inodes
              .filter((i) => i.in_use === 1)
              .map((i) => {
                const parent = i.inode_id === 0 || i.parent_inode === 0 ? "" : `${byId.get(i.parent_inode)?.name || `#${i.parent_inode}`}/`;
                const displayName = `${parent}${i.name}`;
                return `#${String(i.inode_id).padStart(2, "0")}  ${i.file_type === 1 ? "[DIR] " : "      "}${displayName.padEnd(22)}  ${String(i.size_bytes).padStart(6)} B  [${i.alloc_label}]  blocks: ${i.blocks_chain.join(",")}`;
              });
            addLog("output", lines.join("\n"));
          }
          break;
        }

        case "stat": {
          if (!args[0]) {
            addLog("error", "Usage: stat <filename>");
            break;
          }
          const target = state?.inodes.find((i) => i.name === args[0]);
          if (!target) {
            addLog("error", `File '${args[0]}' not found.`);
          } else {
            addLog(
              "output",
              `Inode: #${target.inode_id}\n` +
                `Name: ${target.name}\n` +
                `Type: ${target.file_type === 1 ? "DIRECTORY" : "FILE"}\n` +
                `Allocation: ${target.alloc_label} (${target.alloc_method})\n` +
                `Logical Size: ${target.size_bytes} Bytes\n` +
                `Physical Blocks: ${target.block_count}\n` +
                `Sector Chain: [${target.blocks_chain.join(" -> ")}]\n` +
                `Internal Waste: ${target.internal_waste_bytes} Bytes\n` +
                `Seek Travel: ${target.seek_distance} Blocks`
            );
          }
          break;
        }

        case "cat": {
          if (!args[0]) {
            addLog("error", "Usage: cat <filename>");
            break;
          }
          const target = state?.inodes.find((i) => i.name === args[0]);
          if (!target) {
            addLog("error", `File '${args[0]}' not found.`);
          } else {
            const detail = await api.getFile(target.inode_id);
            addLog("output", detail.content || "// (Empty file)");
          }
          break;
        }

        case "touch": {
          if (!args[0]) {
            addLog("error", "Usage: touch <name> <bytes> [contig|linked|indexed]");
            break;
          }
          const fname = args[0];
          const bytes = args[1] !== undefined ? Number(args[1]) : 512;
          if (!Number.isInteger(bytes) || bytes < 0 || bytes > 125952) {
            addLog("error", "Invalid byte size. Provide an integer between 0 and 125952.");
            break;
          }
          let method = 0;
          if (args[2]?.toLowerCase() === "linked") method = 1;
          if (args[2]?.toLowerCase() === "indexed") method = 2;

          const res = await api.createFile({
            name: fname,
            content: `// Created via CLI command: touch ${fname} ${bytes}`,
            size_bytes: bytes,
            alloc_method: method,
            parent_inode: 0,
            fit_strategy: "first_fit",
          });
          addLog("output", `File '${fname}' persisted with Inode #${res.inode_id}.`);
          onRefresh();
          break;
        }

        case "mkdir": {
          if (!args[0]) {
            addLog("error", "Usage: mkdir <name>");
            break;
          }
          const res = await api.mkdir(args[0], 0);
          addLog("output", `Directory '${args[0]}' created with Inode #${res.inode_id}.`);
          onRefresh();
          break;
        }

        case "rm": {
          if (!args[0]) {
            addLog("error", "Usage: rm <name>");
            break;
          }
          const target = state?.inodes.find((i) => i.name === args[0]);
          if (!target) {
            addLog("error", `File '${args[0]}' not found.`);
          } else {
            await api.deleteFile(target.inode_id);
            addLog("output", `Deleted '${args[0]}' (Inode #${target.inode_id}). Sectors freed.`);
            onRefresh();
          }
          break;
        }

        case "df": {
          const m = state?.metrics;
          const sb = state?.superblock;
          addLog(
            "output",
            `Disk Summary (disk.img):\n` +
              `Total Sectors: ${sb?.total_blocks} (128 KB)\n` +
              `Used Sectors: ${m?.used_blocks} (${(m?.used_blocks || 0) * 512} B)\n` +
              `Free Sectors: ${sb?.free_blocks}\n` +
              `External Fragmentation: ${m?.external_frag_percent}%\n` +
              `Free Extents: ${m?.free_extents_count} (Largest extent: ${m?.largest_free_extent} blocks)\n` +
              `Internal Slack Waste: ${m?.internal_frag_bytes} Bytes\n` +
              `Volume Health: ${m?.health_status}`
          );
          break;
        }

        case "age": {
          addLog("info", "Executing synthetic aging workload...");
          const res = await api.simulateAging();
          addLog("output", res.log.join("\n"));
          onRefresh();
          break;
        }

        case "defrag": {
          addLog("info", "Compacting sectors sequentially...");
          const res = await api.defrag();
          addLog(
            "output",
            `Compacted ${res.moves.length} files.\n` +
              `Avg Seek: ${res.before.avg_seek_distance} -> ${res.after.avg_seek_distance} blks\n` +
              `External Frag: ${res.before.external_frag_percent}% -> ${res.after.external_frag_percent}%`
          );
          if (onOpenDefragModal) onOpenDefragModal(res);
          onRefresh();
          break;
        }

        case "corrupt": {
          addLog("info", "Injecting bitmap leaks and superblock counter drift...");
          await api.injectCorruption();
          addLog("output", "Faults injected. Health status is now CORRUPTED.");
          onRefresh();
          break;
        }

        case "fsck": {
          addLog("info", "Running fsck audit against inode ground truth...");
          const res = await api.runFsck(true);
          if (res.anomalies.length === 0) {
            addLog("output", "fsck clean: 0 anomalies detected. Volume is HEALTHY.");
          } else {
            const report = res.anomalies
              .map(
                (a) =>
                  `[${a.severity}] ${a.type}: ${a.description} -> ${a.fixed ? "REPAIRED" : "UNFIXED"}`
              )
              .join("\n");
            addLog("output", `fsck Report:\n${report}\nVolume repaired successfully.`);
          }
          if (onOpenFsckModal) onOpenFsckModal(res);
          onRefresh();
          break;
        }

        case "format": {
          await api.formatVolume(0);
          addLog("output", "Volume reformatted cleanly. Root Inode #0 initialized.");
          onRefresh();
          break;
        }

        default:
          addLog("error", `Unknown command: '${cmd}'. Type 'help' for supported commands.`);
      }
    } catch (err: any) {
      addLog("error", `Error: ${err.message}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      executeCommand(input);
      setInput("");
    } else if (e.key === "ArrowUp") {
      if (history.length > 0) {
        const nextIdx = historyIdx + 1;
        if (nextIdx < history.length) {
          setHistoryIdx(nextIdx);
          setInput(history[history.length - 1 - nextIdx]);
        }
      }
    } else if (e.key === "ArrowDown") {
      if (historyIdx > 0) {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInput(history[history.length - 1 - nextIdx]);
      } else if (historyIdx === 0) {
        setHistoryIdx(-1);
        setInput("");
      }
    }
  };

  return (
    <aside
      aria-label="Kernel Console"
      className={`fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-2xl border-t border-black/[0.08] transition-all duration-300 shadow-[0_-6px_28px_rgba(0,0,0,0.06)] ${
        isOpen ? "h-80" : "h-11"
      }`}
    >
      {/* Top Drawer Bar */}
      <div className="h-11 px-4 sm:px-6 lg:px-8 max-w-[1600px] mx-auto flex items-center justify-between gap-3 border-b border-black/[0.05]">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className="flex items-center gap-2.5 text-left py-1 rounded-lg hover:text-[#0071E3] transition-colors"
        >
          <TerminalIcon className="w-4 h-4 text-[#0071E3] shrink-0" aria-hidden="true" />
          <span className="text-[12.5px] font-semibold text-[#1D1D1F] tracking-tight">
            Kernel Console
          </span>
          <span className="hidden sm:inline text-[11px] font-mono text-[#6E6E73]">
            Type &apos;help&apos; for shell commands
          </span>
        </button>

        {/* Quick Console Commands + Expand Chevron */}
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-1.5 text-[11px] font-mono">
            {(["ls", "df", "age", "defrag", "fsck"] as const).map((macro) => (
              <button
                key={macro}
                type="button"
                onClick={() => executeCommand(macro, true)}
                className="px-2.5 py-1 rounded-lg bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1D1D1F] border border-black/[0.06] font-medium transition-colors"
              >
                {macro}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Collapse kernel console" : "Expand kernel console"}
            className="p-1.5 rounded-lg text-[#515154] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors"
          >
            {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Console Output & Prompt */}
      {isOpen && (
        <div className="max-w-[1600px] mx-auto h-[calc(100%-44px)] flex flex-col font-mono text-[12px] bg-[#FAFAFC]">
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-3 space-y-1.5 select-text">
            {logs.map((log, idx) => (
              <div
                key={`term-log-${idx}`}
                className={`whitespace-pre-wrap leading-relaxed ${
                  log.type === "input"
                    ? "text-[#0071E3] font-semibold"
                    : log.type === "error"
                    ? "text-rose-800 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200"
                    : log.type === "info"
                    ? "text-[#0369A1]"
                    : "text-[#1D1D1F]"
                }`}
              >
                {log.text}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="flex items-center gap-2 px-4 sm:px-6 lg:px-8 py-2.5 border-t border-black/[0.07] bg-white">
            <span className="text-[#0071E3] font-semibold select-none">vaultfs&gt;</span>
            <input
              ref={inputRef}
              type="text"
              aria-label="Kernel console command input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. ls, stat kernel.sys, df, age, defrag, fsck"
              className="flex-1 bg-transparent text-[#1D1D1F] outline-none font-mono text-[12px] placeholder-[#8E8E93]"
            />
          </div>
        </div>
      )}
    </aside>
  );
};

"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Send,
  X,
  Trash2,
  ShieldAlert,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Terminal,
  ArrowUpRight,
} from "lucide-react";
import { useSendTransaction, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther, type Address, type Hash } from "viem";
import { useAppStore } from "@/stores/app-store";
import { useQmsNetworkHealth, useQmsWallet } from "@/hooks/use-qms";
import { AI_SUGGESTED_PROMPTS, KNOWLEDGE_BASE, aiToolCallSchema } from "@/lib/ai/tools";
import {
  estimateNativeTransferGas,
  fetchAddressTransactions,
  fetchLatestBlocks,
} from "@/lib/blockchain/explorer";
import { QMS_TESTNET_CHAIN_ID, getExplorerTxUrl } from "@/lib/blockchain/qms-chain";
import { simulateCircuit, CIRCUIT_PRESETS } from "@/lib/quantum/simulator";
import { createId, formatQms, shortenAddress, shortenHash } from "@/lib/utils";
import type { AIMessage, TransactionPreview } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";

function TxPreviewCard({
  messageId,
  preview,
}: {
  messageId: string;
  preview: TransactionPreview;
}) {
  const wallet = useQmsWallet();
  const updateAiMessageTx = useAppStore((s) => s.updateAiMessageTx);
  const { sendTransactionAsync, isPending: isSigning } = useSendTransaction();
  const [submitting, setSubmitting] = useState(false);

  const receiptQuery = useWaitForTransactionReceipt({
    hash: preview.txHash as Hash | undefined,
    chainId: QMS_TESTNET_CHAIN_ID,
    query: {
      enabled: Boolean(preview.txHash),
    },
  });

  useEffect(() => {
    if (!preview.txHash) return;
    if (receiptQuery.isSuccess && receiptQuery.data) {
      const nextStatus = receiptQuery.data.status === "success" ? "confirmed" : "failed";
      if (preview.status !== nextStatus && preview.status !== "finalized") {
        updateAiMessageTx(messageId, { status: nextStatus });
        wallet.refetchBalance();
      }
    }
  }, [receiptQuery.isSuccess, receiptQuery.data, preview.txHash, preview.status, messageId, updateAiMessageTx, wallet]);

  const handleApprove = async () => {
    if (submitting || isSigning) return;
    if (!wallet.isConnected || !wallet.address) {
      updateAiMessageTx(messageId, { error: "Connect your wallet before approving." });
      return;
    }
    if (wallet.isWrongNetwork) {
      updateAiMessageTx(messageId, { error: "Switch to QMS Testnet (19480) first." });
      return;
    }
    setSubmitting(true);
    updateAiMessageTx(messageId, { status: "awaiting_wallet", error: undefined });
    try {
      const hash = await sendTransactionAsync({
        to: preview.to as Address,
        value: BigInt(preview.amountWei),
        chainId: QMS_TESTNET_CHAIN_ID,
      });
      updateAiMessageTx(messageId, { status: "pending", txHash: hash });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Transaction cancelled in wallet.";
      updateAiMessageTx(messageId, {
        status: "cancelled",
        error: msg.slice(0, 140),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-2.5 rounded-xl border border-[#60A5FA]/30 bg-[#060D1B] p-3 text-xs space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-white flex items-center gap-1.5">
          <ArrowUpRight className="h-3.5 w-3.5 text-[#60A5FA]" />
          Transaction Preview
        </span>
        <Badge
          variant={
            preview.status === "confirmed" || preview.status === "finalized"
              ? "success"
              : preview.status === "failed"
                ? "error"
                : preview.status === "pending" || preview.status === "awaiting_wallet"
                  ? "warning"
                  : "emerald"
          }
        >
          {preview.status === "preview"
            ? "Awaiting Approval"
            : preview.status === "awaiting_wallet"
              ? "Confirm in Wallet"
              : preview.status}
        </Badge>
      </div>

      <div className="space-y-1 text-[11px] text-[#9FB2CC]">
        <div className="flex justify-between gap-2">
          <span>Network</span>
          <span className="text-white">{preview.networkName} ({preview.chainId})</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Recipient</span>
          <span className="font-mono text-white">{shortenAddress(preview.to, 6)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Amount</span>
          <span className="font-mono font-semibold text-[#60A5FA]">{preview.amountQms} QMS</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Est. Gas Fee</span>
          <span className="font-mono text-white">
            {preview.estimatedFeeQms ? `${Number(preview.estimatedFeeQms).toFixed(6)} QMS` : "Unavailable"}
          </span>
        </div>
      </div>

      {preview.error && (
        <p className="text-[11px] text-[#FCA5A5] bg-[#EF4444]/10 border border-[#EF4444]/25 rounded-lg p-2">
          {preview.error}
        </p>
      )}

      {preview.status === "preview" || preview.status === "cancelled" ? (
        <div className="space-y-2 pt-1">
          <div className="flex items-start gap-1.5 text-[10px] text-[#FDE68A]/90">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#F59E0B]" />
            <span>Transfers are irreversible. AI cannot sign — approve inside your wallet.</span>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              className="flex-1 h-8 text-xs"
              disabled={submitting || isSigning || !wallet.isConnected || wallet.isWrongNetwork}
              onClick={handleApprove}
            >
              Approve &amp; Sign
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="h-8 text-xs"
              onClick={() => updateAiMessageTx(messageId, { status: "cancelled" })}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {preview.txHash && (
        <div className="flex items-center justify-between pt-1.5 border-t border-[rgba(148,163,184,0.12)]">
          <span className="font-mono text-[11px] text-[#9FB2CC]">
            {shortenHash(preview.txHash, 5)}
          </span>
          <a
            href={getExplorerTxUrl(preview.txHash)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-[#60A5FA] hover:underline"
          >
            QMSScan
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </div>
  );
}

function FormattedText({ text }: { text: string }) {
  const parts = text.split("\n");
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-[#D8E2EC]">
      {parts.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        const isBullet = line.trim().startsWith("- ");
        const clean = isBullet ? line.trim().slice(2) : line;
        const segments = clean.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
        return (
          <p key={i} className={isBullet ? "pl-3 relative" : ""}>
            {isBullet && (
              <span className="absolute left-0 top-0 text-[#60A5FA]">•</span>
            )}
            {segments.map((seg, j) => {
              if (seg.startsWith("**") && seg.endsWith("**")) {
                return (
                  <strong key={j} className="font-semibold text-white">
                    {seg.slice(2, -2)}
                  </strong>
                );
              }
              if (seg.startsWith("`") && seg.endsWith("`")) {
                return (
                  <code
                    key={j}
                    className="rounded bg-[#050A14] px-1 py-0.5 font-mono text-[11px] text-[#60A5FA]"
                  >
                    {seg.slice(1, -1)}
                  </code>
                );
              }
              return <React.Fragment key={j}>{seg}</React.Fragment>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export function QubitAiDrawer() {
  const open = useAppStore((s) => s.aiDrawerOpen);
  const setOpen = useAppStore((s) => s.setAiDrawerOpen);
  const messages = useAppStore((s) => s.aiMessages);
  const addAiMessage = useAppStore((s) => s.addAiMessage);
  const clearAiMessages = useAppStore((s) => s.clearAiMessages);
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);

  const wallet = useQmsWallet();
  const networkQuery = useQmsNetworkHealth();

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ mode: "llm" | "local"; provider: string }>({
    mode: "local",
    provider: "Local Command Engine",
  });

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/ai")
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.provider) {
          setAiStatus({ mode: data.mode === "llm" ? "llm" : "local", provider: data.provider });
        }
      })
      .catch(() => {
        // default to local
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, busy]);

  const executeValidatedTool = async (rawTool: unknown, mode: "llm" | "local"): Promise<AIMessage> => {
    const parsed = aiToolCallSchema.safeParse(rawTool);
    if (!parsed.success) {
      return {
        id: createId("ai"),
        role: "assistant",
        timestamp: Date.now(),
        mode,
        content: `Tool validation failed: ${parsed.error.issues[0]?.message ?? "Invalid arguments."}`,
        toolCalls: [{ name: "validation", status: "error", summary: "Invalid tool arguments rejected" }],
      };
    }

    const call = parsed.data;
    switch (call.tool) {
      case "get_balance": {
        if (!wallet.isConnected || !wallet.address) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: "Connect your wallet to read your live native **QMS** balance on QMS Testnet (19480).",
            toolCalls: [{ name: "get_balance", status: "error", summary: "Wallet not connected" }],
          };
        }
        const refetched = await wallet.refetchBalance();
        const bal = refetched.data?.value ?? wallet.balanceWei;
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `**Wallet Balance (${shortenAddress(wallet.address)})**\n- Native QMS: **${formatQms(bal, 6)} QMS**\n- Network: QMS Testnet (Chain ID 19480)\n\nNote: Market fiat value is unavailable because no verified price oracle is configured.`,
          toolCalls: [{ name: "get_balance", status: "ok", summary: `${formatQms(bal, 4)} QMS` }],
        };
      }

      case "get_network_status": {
        const res = await networkQuery.refetch();
        const h = res.data;
        if (!h || !h.online) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: `QMS Testnet RPC is currently **unreachable or unverified**: ${h?.error ?? "Network timeout."}`,
            toolCalls: [{ name: "get_network_status", status: "error", summary: "RPC unreachable" }],
          };
        }
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `**QMS Testnet Live Status**\n- Verified Chain ID: \`${h.verifiedChainId}\` (Matches 19480)\n- Latest Block: **#${h.blockNumber?.toString() ?? "—"}**\n- Finalized Block: **${h.finalizedBlockNumber ? `#${h.finalizedBlockNumber.toString()}` : "Not exposed by RPC"}**\n- RPC Latency: **${h.latencyMs ?? "—"} ms**\n- QMSScan API: **${h.explorerApiOnline ? "Online" : "Unavailable"}**`,
          toolCalls: [{ name: "get_network_status", status: "ok", summary: `Block #${h.blockNumber?.toString() ?? "?"}` }],
        };
      }

      case "get_latest_block": {
        const res = await fetchLatestBlocks(1, customRpcUrl || undefined);
        if (!res.blocks.length) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: `Could not fetch the latest block: ${res.error ?? "RPC unavailable."}`,
            toolCalls: [{ name: "get_latest_block", status: "error", summary: "Fetch failed" }],
          };
        }
        const b = res.blocks[0];
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `**Latest Block #${b.number.toString()}**\n- Hash: \`${shortenHash(b.hash, 8)}\`\n- Transactions: **${b.transactionCount}**\n- Gas Used: **${b.gasUsed.toLocaleString()}** / ${b.gasLimit.toLocaleString()}\n- Finality Status: **${b.finalityStatus === "finalized" ? "Finalized" : b.finalityStatus === "unfinalized" ? "Unfinalized" : "Unknown via standard RPC"}**\n\n${KNOWLEDGE_BASE.latest_finalized_block}`,
          toolCalls: [{ name: "get_latest_block", status: "ok", summary: `#${b.number.toString()}` }],
        };
      }

      case "get_transactions": {
        if (!wallet.isConnected || !wallet.address) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: "Connect your wallet first so I can query your address history from QMSScan.",
            toolCalls: [{ name: "get_transactions", status: "error", summary: "Wallet not connected" }],
          };
        }
        const result = await fetchAddressTransactions(wallet.address);
        if (!result.available) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: result.message ?? "QMSScan transaction API is unavailable. Check the Transactions page for direct explorer links.",
            toolCalls: [{ name: "get_transactions", status: "error", summary: "Explorer API unavailable" }],
          };
        }
        if (result.transactions.length === 0) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: `No transactions found on QMSScan for \`${shortenAddress(wallet.address)}\`.`,
            toolCalls: [{ name: "get_transactions", status: "ok", summary: "0 transactions" }],
          };
        }
        const lines = result.transactions.slice(0, 5).map((tx) => {
          const dir = tx.from.toLowerCase() === wallet.address?.toLowerCase() ? "OUT" : "IN";
          return `- **${dir}** \`${formatEther(tx.value)} QMS\` (${shortenHash(tx.hash, 5)}) — ${tx.status}`;
        });
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `**Latest Transactions (${result.transactions.length} fetched)**\n${lines.join("\n")}`,
          toolCalls: [{ name: "get_transactions", status: "ok", summary: `${result.transactions.length} txs` }],
        };
      }

      case "run_quantum_circuit": {
        const preset = CIRCUIT_PRESETS.find((p) => p.id === call.args.preset) ?? CIRCUIT_PRESETS[1];
        const sim = simulateCircuit(preset.numQubits, preset.gates);
        const top = sim.probabilities
          .filter((p) => p.probability > 0.001)
          .slice(0, 4);
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `Executed local classical state-vector simulation: **${preset.name}** (${preset.numQubits} qubit${preset.numQubits > 1 ? "s" : ""}, ${preset.gates.length} gates).\n\n${preset.description}\n\nNote: Simulated locally in your browser — not on quantum hardware.`,
          toolCalls: [{ name: "run_quantum_circuit", status: "ok", summary: preset.name }],
          circuitSummary: {
            numQubits: preset.numQubits,
            gateCount: preset.gates.length,
            probabilities: top.map((p) => ({ label: p.label, probability: p.probability })),
          },
        };
      }

      case "prepare_send_qms": {
        if (!wallet.isConnected || !wallet.address) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: "Connect your wallet first before preparing a QMS transfer preview.",
            toolCalls: [{ name: "prepare_send_qms", status: "error", summary: "Wallet disconnected" }],
          };
        }
        if (wallet.isWrongNetwork) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: "Your wallet is on the wrong network. Switch to **QMS Testnet (19480)** before preparing a transfer.",
            toolCalls: [{ name: "prepare_send_qms", status: "error", summary: "Wrong network" }],
          };
        }

        const amountWei = parseEther(call.args.amount);
        if (wallet.balanceWei !== null && amountWei > wallet.balanceWei) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: `Insufficient balance. Requested **${call.args.amount} QMS**, available **${formatQms(wallet.balanceWei, 6)} QMS**.`,
            toolCalls: [{ name: "prepare_send_qms", status: "error", summary: "Insufficient balance" }],
          };
        }

        let estimatedGas: string | null = null;
        let gasPriceGwei: string | null = null;
        let estimatedFeeQms: string | null = null;
        try {
          const est = await estimateNativeTransferGas(
            wallet.address,
            call.args.to,
            amountWei,
            customRpcUrl || undefined
          );
          estimatedGas = est.gasLimit.toString();
          gasPriceGwei = est.gasPriceGwei;
          estimatedFeeQms = est.estimatedFeeQms;
        } catch {
          // Leave null honestly if estimation fails
        }

        const preview: TransactionPreview = {
          id: createId("txp"),
          from: wallet.address,
          to: call.args.to,
          amountQms: call.args.amount,
          amountWei: amountWei.toString(),
          chainId: QMS_TESTNET_CHAIN_ID,
          networkName: "QMS Testnet",
          estimatedGas,
          gasPriceGwei,
          estimatedFeeQms,
          createdAt: Date.now(),
          source: "ai",
          status: "preview",
        };

        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: "Prepared a **validated transfer preview**. Nothing has been submitted. Review the details below and click **Approve & Sign** to open your wallet.",
          toolCalls: [{ name: "prepare_send_qms", status: "pending_approval", summary: `${call.args.amount} QMS → ${shortenAddress(call.args.to)}` }],
          txPreview: preview,
        };
      }

      case "explain_topic": {
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: KNOWLEDGE_BASE[call.args.topic] ?? "Explanation unavailable.",
          toolCalls: [{ name: "explain_topic", status: "ok", summary: call.args.topic }],
        };
      }

      default:
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: "Open the full-screen **Qubit AI** command hub (`/ai`) to run this action.",
        };
    }
  };

  const handleSend = async (promptText?: string) => {
    const query = (promptText ?? input).trim();
    if (!query || busy) return;
    setInput("");

    addAiMessage({
      id: createId("usr"),
      role: "user",
      content: query,
      timestamp: Date.now(),
    });
    setBusy(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          context: {
            connected: wallet.isConnected,
            address: wallet.address,
            balanceQms: wallet.balanceWei !== null ? formatEther(wallet.balanceWei) : null,
            chainId: wallet.activeChainId ?? null,
            latestBlock: networkQuery.data?.blockNumber?.toString() ?? null,
            finalizedBlock: networkQuery.data?.finalizedBlockNumber?.toString() ?? null,
          },
        }),
      });
      const data = await res.json();
      const mode: "llm" | "local" = data?.mode === "llm" ? "llm" : "local";

      if (data?.tool && data.tool.tool !== "explain_topic") {
        const toolMsg = await executeValidatedTool(data.tool, mode);
        addAiMessage(toolMsg);
      } else if (data?.reply) {
        addAiMessage({
          id: createId("ai"),
          role: "assistant",
          content: data.reply,
          timestamp: Date.now(),
          mode,
        });
      } else {
        addAiMessage({
          id: createId("ai"),
          role: "assistant",
          content: data?.error ?? "Unable to process request right now.",
          timestamp: Date.now(),
          mode,
        });
      }
    } catch {
      addAiMessage({
        id: createId("ai"),
        role: "assistant",
        content: "Failed to reach the Qubit AI endpoint. Please try again.",
        timestamp: Date.now(),
        mode: aiStatus.mode,
      });
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <aside
      aria-label="Qubit AI Assistant"
      className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[390px] flex-col border-l border-[rgba(148,163,184,0.16)] bg-[#081020]/95 backdrop-blur-xl shadow-panel lg:z-40"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[rgba(148,163,184,0.14)] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#1D4ED8] text-white shadow-[0_10px_28px_-10px_rgba(37,99,235,0.65)]">
            <Sparkles className="h-4 w-4" />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#60A5FA] ring-2 ring-[#081020]" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Qubit AI</h2>
            <div className="flex items-center gap-1.5 text-[10px] text-[#9FB2CC]">
              <Terminal className="h-3 w-3 text-[#60A5FA]" />
              <span>
                {aiStatus.mode === "llm"
                  ? `Connected: ${aiStatus.provider}`
                  : "Local Command Mode (No API Key)"}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearAiMessages}
              className="rounded-lg p-1.5 text-[#7589A6] hover:bg-[#13223D] hover:text-white"
              title="Clear conversation"
              aria-label="Clear conversation"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1.5 text-[#7589A6] hover:bg-[#13223D] hover:text-white"
            aria-label="Close AI Assistant"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mode notice */}
      {aiStatus.mode === "local" && (
        <div className="mx-3 mt-3 rounded-xl border border-[#6366F1]/25 bg-[#6366F1]/10 px-3 py-2 text-[11px] text-[#C7D2FE] leading-snug">
          Running deterministic <strong>Local Command Mode</strong>. Configure{" "}
          <code className="text-[#60A5FA]">GEMINI_API_KEY</code> or{" "}
          <code className="text-[#60A5FA]">OPENAI_API_KEY</code> server-side for full LLM reasoning.
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3.5">
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[rgba(148,163,184,0.14)] bg-[#0B1528] p-4">
              <p className="text-xs font-semibold text-white mb-1">
                Safe, Tool-Validated Assistant
              </p>
              <p className="text-[11px] text-[#9FB2CC] leading-relaxed">
                Ask about QMS Testnet live data, post-quantum cryptography, quantum circuits, or prepare a validated transfer preview. Qubit AI can never sign or auto-send transactions.
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#7589A6] px-1">
                Suggested Commands
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {AI_SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="rounded-xl border border-[rgba(148,163,184,0.12)] bg-[#070F1F] px-3 py-2 text-left text-xs text-[#9FB2CC] hover:border-[#60A5FA]/40 hover:text-white transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 ${
                  m.role === "user"
                    ? "bg-gradient-to-r from-[#3B82F6] to-[#1D4ED8] text-white text-xs font-medium"
                    : "bg-[#0B1528] border border-[rgba(148,163,184,0.14)]"
                }`}
              >
                {m.toolCalls && m.toolCalls.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1">
                    {m.toolCalls.map((tc, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded-md bg-[#060D1B] border border-[rgba(148,163,184,0.14)] px-1.5 py-0.5 text-[10px] font-mono text-[#9FB2CC]"
                      >
                        {tc.status === "ok" ? (
                          <CheckCircle2 className="h-3 w-3 text-[#10B981]" />
                        ) : tc.status === "pending_approval" ? (
                          <AlertTriangle className="h-3 w-3 text-[#F59E0B]" />
                        ) : (
                          <AlertTriangle className="h-3 w-3 text-[#EF4444]" />
                        )}
                        {tc.name}: {tc.summary}
                      </span>
                    ))}
                  </div>
                )}

                {m.role === "user" ? (
                  <span>{m.content}</span>
                ) : (
                  <FormattedText text={m.content} />
                )}

                {m.circuitSummary && (
                  <div className="mt-2.5 rounded-xl bg-[#060D1B] border border-[rgba(148,163,184,0.12)] p-2.5 space-y-1.5">
                    {m.circuitSummary.probabilities.map((p) => (
                      <div key={p.label} className="space-y-0.5">
                        <div className="flex justify-between text-[10px] font-mono text-[#9FB2CC]">
                          <span>{p.label}</span>
                          <span className="text-[#60A5FA]">{(p.probability * 100).toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#13223D] overflow-hidden">
                          <div
                            className="h-full bg-quantum-btn rounded-full"
                            style={{ width: `${Math.min(100, p.probability * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {m.txPreview && <TxPreviewCard messageId={m.id} preview={m.txPreview} />}
              </div>
            </div>
          ))
        )}

        {busy && (
          <div className="flex items-center gap-2 text-xs text-[#9FB2CC] px-1">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#60A5FA]" />
            <span>Running validated tool…</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="border-t border-[rgba(148,163,184,0.14)] p-3 bg-[#0B1018]"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Qubit AI or run a command…"
            aria-label="Message Qubit AI"
            className="h-10 flex-1 rounded-xl bg-[#0B1528] border border-[rgba(148,163,184,0.18)] px-3 text-xs text-white placeholder:text-[#7589A6] focus:border-[#60A5FA]/60 focus:outline-none"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || busy}
            aria-label="Send message"
            className="h-10 w-10 shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </aside>
  );
}

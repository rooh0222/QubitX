"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatEther, isAddress } from "viem";
import {
  Send,
  Copy,
  Check,
  Loader2,
  ArrowRight,
  ExternalLink,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { useQmsNetworkHealth, useQmsWallet } from "@/hooks/use-qms";
import { KNOWLEDGE_BASE, aiToolCallSchema } from "@/lib/ai/tools";
import {
  fetchAddressTokenBalances,
  fetchAddressTransactions,
  fetchLatestBlocks,
  type WalletTokenBalance,
} from "@/lib/blockchain/explorer";
import { getExplorerTxUrl } from "@/lib/blockchain/qms-chain";
import { CIRCUIT_PRESETS, simulateCircuit } from "@/lib/quantum/simulator";
import { createId, formatQms, shortenAddress, shortenHash } from "@/lib/utils";
import type { AIMessage, ExplorerTransaction } from "@/types";
import { QubitXLogo } from "@/components/ui/qubitx-logo";
import { TokenIcon } from "@/components/ui/asset-icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import {
  InlineAddContactCard,
  InlineSendCard,
  InlineSwapCard,
} from "@/components/ai/inline-action-cards";

const QUICK_CHIPS = [
  { label: "Send Payment", prompt: "Send payment" },
  { label: "Swap 1 QMS for USDC", prompt: "Swap 1 QMS for USDC" },
  { label: "BTC & ETH Price", prompt: "BTC and ETH price" },
  { label: "Add contact", prompt: "Add contact" },
  { label: "Check my balance", prompt: "Check my balance" },
  { label: "Show my transaction history", prompt: "Show my transaction history" },
  { label: "View my portfolio", prompt: "View my portfolio" },
  { label: "Open my contacts", prompt: "Open my contacts" },
  { label: "Is my wallet quantum resistant?", prompt: "Is my wallet quantum resistant?" },
];

interface LiveCoinPrice {
  symbol: string;
  name: string;
  usd: number | null;
  inr: number | null;
  change24h: number | null;
  source: string;
  note?: string;
}

interface ChatMsg extends AIMessage {
  sendWidget?: { to?: string; amount?: string; autoPreview?: boolean };
  swapWidget?: { amount?: string; from?: string; to?: string };
  addContactWidget?: boolean;
  portfolioWidget?: { nativeQms: string; tokens: WalletTokenBalance[] };
  priceWidget?: { items: LiveCoinPrice[]; fetchedAt: string; notFound?: string[] };
  txListWidget?: ExplorerTransaction[];
  contactsWidget?: boolean;
  linkAction?: { label: string; href: string };
}

function FormattedCopy({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-[14px] leading-relaxed text-[#E2E8F0]">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        const isBullet = line.trim().startsWith("- ");
        const clean = isBullet ? line.trim().slice(2) : line;
        const parts = clean.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
        return (
          <p key={i} className={isBullet ? "pl-4 relative" : ""}>
            {isBullet && <span className="absolute left-0 top-0 text-[#60A5FA]">•</span>}
            {parts.map((seg, j) => {
              if (seg.startsWith("**") && seg.endsWith("**")) {
                return (
                  <strong key={j} className="font-semibold text-white">
                    {seg.slice(2, -2)}
                  </strong>
                );
              }
              if (seg.startsWith("`") && seg.endsWith("`")) {
                return (
                  <code key={j} className="rounded bg-[#04070F] px-1.5 py-0.5 font-mono text-xs text-[#60A5FA]">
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

const WELCOME_MSG: ChatMsg = {
  id: "welcome",
  role: "assistant",
  timestamp: Date.now(),
  content:
    "Hi! I can **send QMS directly**, **execute live QWAP swaps**, **check your real balances & ERC-20 portfolio**, pull up **transaction history**, and manage **contacts** right inside this chat. Tap a button below or type what you need.",
};

export default function QubitAiPage() {
  const wallet = useQmsWallet();
  const network = useQmsNetworkHealth();
  const contacts = useAppStore((s) => s.contacts);
  const addContact = useAppStore((s) => s.addContact);
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);
  const recordedTxs = useAppStore((s) => s.recordedTxs);
  const saveAiHistory = useAppStore((s) => s.preferences.saveAiHistory);

  const [messages, setMessages] = useState<ChatMsg[]>([WELCOME_MSG]);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  // Load persisted AI chat history across refreshes
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("qubitx.ai_page_history.v1");
      if (raw && saveAiHistory) {
        const parsed = JSON.parse(raw) as ChatMsg[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed.slice(-50));
        }
      }
    } catch {
      // Ignore corrupted cache
    } finally {
      setHistoryLoaded(true);
    }
  }, [saveAiHistory]);

  // Persist AI chat history across refreshes
  useEffect(() => {
    if (!historyLoaded || typeof window === "undefined" || !saveAiHistory) return;
    try {
      window.localStorage.setItem("qubitx.ai_page_history.v1", JSON.stringify(messages.slice(-50)));
    } catch {
      // Storage full / unavailable
    }
  }, [messages, historyLoaded, saveAiHistory]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  // Remembers amount if user typed e.g. "send 0.1 QMS" and pastes address next
  const [pendingSendAmount, setPendingSendAmount] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, busy]);

  const executeTool = async (rawTool: unknown, mode: "llm" | "local"): Promise<ChatMsg> => {
    const parsed = aiToolCallSchema.safeParse(rawTool);
    if (!parsed.success) {
      return {
        id: createId("ai"),
        role: "assistant",
        timestamp: Date.now(),
        mode,
        content: `Could not validate command: ${parsed.error.issues[0]?.message ?? "check your input."}`,
      };
    }

    const call = parsed.data;
    switch (call.tool) {
      case "prompt_send":
        setPendingSendAmount(call.args.amount || "0.1");
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: "Enter the recipient wallet address (or pick a saved contact) and confirm in MetaMask:",
          sendWidget: { to: call.args.to ?? "", amount: call.args.amount ?? "0.1" },
        };

      case "prepare_send_qms":
        setPendingSendAmount(null);
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `Ready to send **${call.args.amount} QMS** to \`${shortenAddress(call.args.to, 6)}\`. Click **Approve & Sign in Wallet** below to confirm in MetaMask:`,
          sendWidget: { to: call.args.to, amount: call.args.amount, autoPreview: true },
        };

      case "prepare_send_by_name": {
        const found = contacts.find(
          (c) => c.name.toLowerCase() === call.args.contactName.toLowerCase()
        );
        if (!found) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: `I couldn't find **${call.args.contactName}** in your saved contacts. Add them right here or paste their \`0x…\` address:`,
            addContactWidget: true,
          };
        }
        setPendingSendAmount(null);
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `Sending **${call.args.amount} QMS** to **${found.name}** (\`${shortenAddress(found.address, 6)}\`). Click **Approve & Sign in Wallet** below:`,
          sendWidget: { to: found.address, amount: call.args.amount, autoPreview: true },
        };
      }

      case "prompt_swap":
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: "Pick your tokens and amount below — quotes and execution run live on verified **QwapRouter**:",
          swapWidget: {
            amount: call.args?.amount ?? "1",
            from: call.args?.fromSymbol ?? "QMS",
            to: call.args?.toSymbol ?? "USDC",
          },
        };

      case "quote_swap":
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `Live **QwapRouter** swap ready for **${call.args.amount} ${call.args.fromSymbol} → ${call.args.toSymbol}**. Review slippage and click **Confirm Swap**:`,
          swapWidget: {
            amount: call.args.amount,
            from: call.args.fromSymbol,
            to: call.args.toSymbol,
          },
        };

      case "prompt_add_contact":
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: "Save a contact below — you can then send with commands like `Send 0.1 QMS to Alice`:",
          addContactWidget: true,
        };

      case "add_contact": {
        const res = addContact({ name: call.args.name, address: call.args.address });
        if (!res.ok) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: `Could not save contact: ${res.error}`,
          };
        }
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `Saved **${call.args.name}** (\`${shortenAddress(call.args.address, 6)}\`). Ready to send anytime!`,
          sendWidget: { to: call.args.address, amount: "0.1" },
        };
      }

      case "get_price": {
        try {
          const r = await fetch(`/api/price?coins=${encodeURIComponent(call.args.coins.join(","))}`, {
            cache: "no-store",
          });
          const data = (await r.json()) as {
            prices?: LiveCoinPrice[];
            fetchedAt?: string;
            notFound?: string[];
          };
          const items = Array.isArray(data.prices) ? data.prices : [];
          if (items.length === 0) {
            return {
              id: createId("ai"),
              role: "assistant",
              timestamp: Date.now(),
              mode,
              content: `I couldn't find a live price for **${call.args.coins.join(", ")}** right now. Try symbols like \`btc\`, \`eth\`, \`sol\`, \`bnb\`, \`doge\`, or \`qms\`.`,
            };
          }
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: `Latest **live market price${items.length > 1 ? "s" : ""}**:`,
            priceWidget: {
              items,
              fetchedAt: data.fetchedAt ?? new Date().toISOString(),
              notFound: data.notFound,
            },
          };
        } catch {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: "Live price feed is temporarily unreachable. Please try again in a moment.",
          };
        }
      }

      case "get_balance":
      case "open_portfolio": {
        if (!wallet.isConnected || !wallet.address) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: "Connect your wallet from the top-right button to load your live QMS and ERC-20 balances.",
          };
        }
        const [ref, tokRes] = await Promise.all([
          wallet.refetchBalance(),
          fetchAddressTokenBalances(wallet.address),
        ]);
        const bal = ref.data?.value ?? wallet.balanceWei;
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `**Live Balances (${shortenAddress(wallet.address, 6)})** on QMS Testnet:`,
          portfolioWidget: {
            nativeQms: formatQms(bal, 6),
            tokens: tokRes.tokens,
          },
          linkAction: { label: "Full Portfolio Page", href: "/portfolio" },
        };
      }

      case "get_transactions": {
        if (!wallet.isConnected || !wallet.address) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: "Connect your wallet first to view your live transaction history from QMSScan.",
          };
        }
        const myAddr = wallet.address.toLowerCase();
        const localMine: ExplorerTransaction[] = recordedTxs
          .filter((t) => t.from.toLowerCase() === myAddr || t.to?.toLowerCase() === myAddr)
          .map((t) => ({
            hash: t.hash,
            blockNumber: null,
            blockHash: null,
            from: t.from,
            to: t.to,
            value: BigInt(t.valueWei || "0"),
            gas: null,
            gasUsed: null,
            gasPrice: null,
            nonce: null,
            timestamp: t.timestamp,
            status: t.status,
            input: null,
            method: t.summary,
            finalityStatus: "unknown",
            source: "rpc",
          }));

        const res = await fetchAddressTransactions(wallet.address);
        const seen = new Set<string>();
        const merged: ExplorerTransaction[] = [];
        for (const tx of [...res.transactions, ...localMine]) {
          const key = tx.hash.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          merged.push(tx);
        }
        merged.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));

        if (merged.length === 0) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: res.available
              ? `No transactions found yet for \`${shortenAddress(wallet.address)}\`.`
              : (res.message ?? "QMSScan API is temporarily unavailable."),
          };
        }
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `**Your Wallet History (${shortenAddress(wallet.address, 5)})** — ${merged.length} real transaction${merged.length > 1 ? "s" : ""} (persisted across refresh):`,
          txListWidget: merged.slice(0, 10),
          linkAction: { label: "All Transactions", href: "/transactions" },
        };
      }

      case "open_contacts":
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content:
            contacts.length > 0
              ? `**Saved Contacts (${contacts.length})** — tap Send on any contact:`
              : "No saved contacts yet. Add one below:",
          contactsWidget: contacts.length > 0,
          addContactWidget: contacts.length === 0,
        };

      case "get_network_status": {
        const res = await network.refetch();
        const h = res.data;
        if (!h || !h.online) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: `QMS Testnet RPC unreachable: ${h?.error ?? "timeout"}`,
          };
        }
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `**QMS Testnet Status**\n- Verified Chain ID: \`${h.verifiedChainId}\`\n- Latest Block: **#${h.blockNumber?.toString() ?? "—"}**\n- Finalized Block: **#${h.finalizedBlockNumber?.toString() ?? "—"}**\n- Latency: **${h.latencyMs ?? "—"} ms**`,
          linkAction: { label: "Open Explorer", href: "/explorer" },
        };
      }

      case "get_latest_block": {
        const res = await fetchLatestBlocks(1, customRpcUrl || undefined);
        const b = res.blocks[0];
        if (!b) {
          return {
            id: createId("ai"),
            role: "assistant",
            timestamp: Date.now(),
            mode,
            content: `Failed to fetch latest block: ${res.error ?? "RPC unavailable."}`,
          };
        }
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `**Latest Block #${b.number.toString()}**\n- Transactions: **${b.transactionCount}**\n- Finality: **${b.finalityStatus}**\n- Hash: \`${shortenHash(b.hash, 8)}\``,
          linkAction: { label: "Inspect Block", href: `/explorer/block/${b.number.toString()}` },
        };
      }

      case "run_quantum_circuit": {
        const preset = CIRCUIT_PRESETS.find((p) => p.id === call.args.preset) ?? CIRCUIT_PRESETS[1];
        const sim = simulateCircuit(preset.numQubits, preset.gates);
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: `Simulated **${preset.name}** locally in your browser.`,
          circuitSummary: {
            numQubits: preset.numQubits,
            gateCount: preset.gates.length,
            probabilities: sim.probabilities
              .filter((p) => p.probability > 0.001)
              .slice(0, 4)
              .map((p) => ({ label: p.label, probability: p.probability })),
          },
          linkAction: { label: "Open Quantum Lab", href: "/quantum" },
        };
      }

      case "explain_topic":
        return {
          id: createId("ai"),
          role: "assistant",
          timestamp: Date.now(),
          mode,
          content: KNOWLEDGE_BASE[call.args.topic] ?? "Unavailable.",
        };
    }
  };

  const handleSend = async (raw?: string) => {
    const query = (raw ?? input).trim();
    if (!query || busy) return;
    setInput("");
    setMessages((prev) => [
      ...prev,
      { id: createId("usr"), role: "user", content: query, timestamp: Date.now() },
    ]);
    setBusy(true);

    try {
      // Multi-turn follow-up: if user previously started a Send and now pastes a raw 0x address
      if (pendingSendAmount && isAddress(query, { strict: false })) {
        const msg = await executeTool(
          { tool: "prepare_send_qms", args: { to: query, amount: pendingSendAmount } },
          "local"
        );
        setMessages((prev) => [...prev, msg]);
        return;
      }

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
            latestBlock: network.data?.blockNumber?.toString() ?? null,
            finalizedBlock: network.data?.finalizedBlockNumber?.toString() ?? null,
          },
        }),
      });
      const data = await res.json();
      const mode: "llm" | "local" = data?.mode === "llm" ? "llm" : "local";

      if (data?.tool && data.tool.tool !== "explain_topic") {
        const msg = await executeTool(data.tool, mode);
        setMessages((prev) => [...prev, msg]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: createId("ai"),
            role: "assistant",
            content: data?.reply ?? data?.error ?? "Unable to process request.",
            timestamp: Date.now(),
            mode,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: createId("ai"),
          role: "assistant",
          content: "Could not reach `/api/ai`. Please try again.",
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (id: string, content: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-4xl flex-col px-4 sm:px-6">
      {/* Scrollable Chat Canvas */}
      <div className="flex-1 overflow-y-auto py-6 space-y-5 pr-1">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex items-start gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {m.role === "assistant" && (
              <div className="mt-1 shrink-0">
                <QubitXLogo size={32} showText={false} />
              </div>
            )}

            <div
              className={`group relative max-w-[90%] sm:max-w-[80%] rounded-2xl ${
                m.role === "user"
                  ? "bg-gradient-to-r from-[#3B82F6] to-[#1D4ED8] px-5 py-3 text-white text-sm font-semibold shadow-[0_10px_28px_-10px_rgba(37,99,235,0.65)]"
                  : "border border-[rgba(148,163,184,0.16)] bg-[#091326]/90 pl-5 pr-10 py-3.5 backdrop-blur-md"
              }`}
            >
              {m.role === "assistant" && (
                <button
                  type="button"
                  onClick={() => handleCopy(m.id, m.content)}
                  className="absolute right-2.5 top-3 rounded-lg p-1 text-[#64748B] opacity-0 group-hover:opacity-100 hover:bg-white/5 hover:text-white transition-all"
                  aria-label="Copy message"
                >
                  {copiedId === m.id ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              )}

              {m.role === "user" ? <span>{m.content}</span> : <FormattedCopy text={m.content} />}

              {m.sendWidget && (
                <InlineSendCard
                  initialTo={m.sendWidget.to}
                  initialAmount={m.sendWidget.amount}
                  autoPreview={m.sendWidget.autoPreview}
                />
              )}

              {m.swapWidget && (
                <InlineSwapCard
                  initialAmount={m.swapWidget.amount}
                  initialFrom={m.swapWidget.from}
                  initialTo={m.swapWidget.to}
                />
              )}

              {m.addContactWidget && <InlineAddContactCard />}

              {m.priceWidget && (
                <div className="mt-3 space-y-2">
                  {m.priceWidget.items.map((coin) => {
                    const pos = (coin.change24h ?? 0) >= 0;
                    return (
                      <div
                        key={coin.symbol}
                        className="rounded-2xl border border-[#60A5FA]/30 bg-[#050B16] p-4 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <TokenIcon symbol={coin.symbol} size={26} />
                            <div>
                              <span className="text-sm font-bold text-white">{coin.name}</span>{" "}
                              <span className="font-mono text-[#7D8EA3]">({coin.symbol})</span>
                            </div>
                          </div>
                          {coin.change24h !== null && (
                            <Badge variant={pos ? "success" : "error"}>
                              {pos ? "+" : ""}{coin.change24h.toFixed(2)}% (24h)
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono">
                          <span className="text-xl font-bold text-[#60A5FA]">
                            {coin.usd !== null
                              ? `$${coin.usd >= 1 ? coin.usd.toLocaleString("en-US", { maximumFractionDigits: 2 }) : coin.usd.toFixed(6)}`
                              : "Unavailable"}
                          </span>
                          {coin.inr !== null && (
                            <span className="text-sm text-[#CBD5E1]">
                              ₹{coin.inr.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-[#64748B]">
                          <span>{coin.source}</span>
                          <span>{new Date(m.priceWidget!.fetchedAt).toLocaleTimeString()}</span>
                        </div>
                        {coin.note && (
                          <p className="text-[10px] text-[#FDE68A] pt-1">{coin.note}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {m.portfolioWidget && (
                <div className="mt-3 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#050B16] p-3.5 text-xs space-y-2">
                  <div className="flex items-center justify-between py-1 border-b border-[rgba(148,163,184,0.1)]">
                    <span className="inline-flex items-center gap-2 font-semibold text-white">
                      <TokenIcon symbol="QMS" size={18} />
                      QMS (Native)
                    </span>
                    <span className="font-mono font-bold text-[#60A5FA]">{m.portfolioWidget.nativeQms} QMS</span>
                  </div>
                  {m.portfolioWidget.tokens.map((t) => (
                    <div key={t.address} className="flex items-center justify-between py-1">
                      <span className="inline-flex items-center gap-2 text-[#CBD5E1]">
                        <TokenIcon symbol={t.symbol} size={18} />
                        {t.symbol}
                      </span>
                      <span className="font-mono text-white">{t.formatted} {t.symbol}</span>
                    </div>
                  ))}
                  {m.portfolioWidget.tokens.length === 0 && (
                    <p className="text-[11px] text-[#64748B]">No ERC-20 tokens found on QMSScan.</p>
                  )}
                </div>
              )}

              {m.txListWidget && (
                <div className="mt-3 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#050B16] p-3 text-xs divide-y divide-[rgba(148,163,184,0.08)]">
                  {m.txListWidget.map((tx) => {
                    const isOut = tx.from.toLowerCase() === wallet.address?.toLowerCase();
                    return (
                      <div key={tx.hash} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-white">
                            {isOut ? "Sent" : "Received"} · {formatQms(tx.value, 4)} QMS
                          </div>
                          <div className="font-mono text-[10px] text-[#64748B]">{shortenHash(tx.hash, 5)}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={tx.status === "success" ? "success" : tx.status === "failed" ? "error" : "default"}>
                            {tx.status}
                          </Badge>
                          <a href={getExplorerTxUrl(tx.hash)} target="_blank" rel="noopener noreferrer" className="text-[#60A5FA] hover:underline">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {m.contactsWidget && (
                <div className="mt-3 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#050B16] p-3 text-xs space-y-2">
                  {contacts.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#0A1428] px-3 py-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{c.name}</div>
                        <div className="font-mono text-[10px] text-[#94A3B8] truncate">{shortenAddress(c.address, 6)}</div>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleSend(`Send 0.1 QMS to ${c.name}`)}
                      >
                        Send
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {m.circuitSummary && (
                <div className="mt-3 rounded-xl bg-[#050B16] border border-[rgba(148,163,184,0.14)] p-3 space-y-1.5">
                  {m.circuitSummary.probabilities.map((p) => (
                    <div key={p.label} className="space-y-0.5">
                      <div className="flex justify-between text-[11px] font-mono text-[#94A3B8]">
                        <span>{p.label}</span>
                        <span className="text-[#60A5FA]">{(p.probability * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#13223D] overflow-hidden">
                        <div className="h-full bg-quantum-btn rounded-full" style={{ width: `${p.probability * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {m.linkAction && (
                <div className="mt-3 pt-2 border-t border-[rgba(148,163,184,0.1)]">
                  <Link href={m.linkAction.href} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#60A5FA] hover:underline">
                    {m.linkAction.label} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex items-center gap-2.5 text-xs text-[#94A3B8] pl-11">
            <Loader2 className="h-4 w-4 animate-spin text-[#60A5FA]" />
            <span>Working on it…</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestion Chips + Composer */}
      <div className="pb-5 pt-2 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => handleSend(chip.prompt)}
              className="rounded-full border border-[rgba(148,163,184,0.18)] bg-[#091326]/90 px-3.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#60A5FA]/55 hover:text-white hover:bg-[#10203E] transition-all"
            >
              {chip.label}
            </button>
          ))}
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setMessages([WELCOME_MSG]);
                setPendingSendAmount(null);
                if (typeof window !== "undefined") {
                  window.localStorage.removeItem("qubitx.ai_page_history.v1");
                }
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[rgba(148,163,184,0.14)] px-3 py-1.5 text-[11px] text-[#7589A6] hover:text-[#FCA5A5] hover:border-[#EF4444]/40 transition-colors"
            >
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-3"
        >
          <div className="relative flex-1">
            <Sparkles className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#60A5FA]/70" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                pendingSendAmount
                  ? `Paste recipient 0x address for ${pendingSendAmount} QMS…`
                  : "Tell Qubit AI what to do… e.g. Send 0.1 QMS to Alice or Swap 1 QMS for USDC"
              }
              aria-label="Command Qubit AI"
              className="h-12 w-full rounded-2xl border border-[rgba(148,163,184,0.2)] bg-[#091326]/95 pl-11 pr-4 py-3 text-sm text-white placeholder:text-[#64748B] focus:border-[#60A5FA]/60 focus:outline-none focus:ring-2 focus:ring-[#60A5FA]/20 shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
            />
          </div>
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || busy}
            aria-label="Send command"
            className="h-12 w-12 shrink-0 rounded-full shadow-[0_10px_28px_rgba(37,99,235,0.5)]"
          >
            <Send className="h-5 w-5" />
          </Button>
        </form>
      </div>
    </div>
  );
}

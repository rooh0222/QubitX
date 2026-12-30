"use client";

import React, { useEffect, useState } from "react";
import { useSendTransaction, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { formatUnits, parseEther, parseUnits, type Address, type Hash } from "viem";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Repeat,
  ShieldAlert,
  UserPlus,
} from "lucide-react";
import { useQmsWallet } from "@/hooks/use-qms";
import { useAppStore } from "@/stores/app-store";
import { validateSendInput } from "@/lib/validation/schemas";
import { estimateNativeTransferGas } from "@/lib/blockchain/explorer";
import {
  ERC20_ABI,
  QMS_SWAP_TOKENS,
  QWAP_CONTRACTS,
  QWAP_ROUTER_ABI,
  WQMS_ABI,
  calculateMinReceived,
  fetchQwapQuote,
  fetchTokenAllowance,
  fetchTokenBalance,
  type QwapQuoteResult,
} from "@/lib/blockchain/qwap";
import { QMS_TESTNET_CHAIN_ID, getExplorerTxUrl } from "@/lib/blockchain/qms-chain";
import { formatQms, shortenAddress, shortenHash } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { TokenIcon } from "@/components/ui/asset-icons";
import { Badge, Input } from "@/components/ui/primitives";

/* ============================================================================
   1. REAL INLINE SEND CARD (asks for address/amount if missing -> MetaMask sign)
   ============================================================================ */
export function InlineSendCard({
  initialTo = "",
  initialAmount = "0.1",
  autoPreview = false,
}: {
  initialTo?: string;
  initialAmount?: string;
  autoPreview?: boolean;
}) {
  const wallet = useQmsWallet();
  const contacts = useAppStore((s) => s.contacts);
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);
  const recordTx = useAppStore((s) => s.recordTx);
  const updateRecordedTxStatus = useAppStore((s) => s.updateRecordedTxStatus);
  const { sendTransactionAsync, isPending: isSigning } = useSendTransaction();

  const [to, setTo] = useState(initialTo);
  const [amount, setAmount] = useState(initialAmount);
  const [stage, setStage] = useState<"form" | "preview" | "signing" | "pending" | "confirmed" | "failed">("form");
  const [error, setError] = useState<string | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [txHash, setTxHash] = useState<Hash | undefined>(undefined);
  const [preview, setPreview] = useState<{
    to: Address;
    amount: string;
    valueWei: bigint;
    feeQms: string | null;
  } | null>(null);

  const receipt = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: QMS_TESTNET_CHAIN_ID,
    query: { enabled: Boolean(txHash) },
  });

  useEffect(() => {
    if (!txHash) return;
    if (receipt.isSuccess && receipt.data) {
      if (receipt.data.status === "success") {
        setStage("confirmed");
        updateRecordedTxStatus(txHash, "success");
      } else {
        setStage("failed");
        setError("Transaction reverted on-chain.");
        updateRecordedTxStatus(txHash, "failed");
      }
      wallet.refetchBalance();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receipt.isSuccess, receipt.data, txHash]);

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!wallet.isConnected || !wallet.address) {
      setError("Connect your wallet first.");
      return;
    }
    if (wallet.isWrongNetwork) {
      setError("Switch to QMS Testnet (19480) first.");
      return;
    }
    const parsed = validateSendInput(to, amount);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid address and amount.");
      return;
    }
    const valueWei = parseEther(parsed.data.amount);
    if (wallet.balanceWei !== null && valueWei > wallet.balanceWei) {
      setError(`Insufficient balance (${formatQms(wallet.balanceWei, 5)} QMS available).`);
      return;
    }
    setEstimating(true);
    let feeQms: string | null = null;
    try {
      const est = await estimateNativeTransferGas(
        wallet.address,
        parsed.data.to,
        valueWei,
        customRpcUrl || undefined
      );
      feeQms = est.estimatedFeeQms;
    } catch {
      // Optional estimate
    } finally {
      setEstimating(false);
    }
    setPreview({ to: parsed.data.to, amount: parsed.data.amount, valueWei, feeQms });
    setStage("preview");
  };

  // Auto-advance straight to ready-to-sign Preview when command included both address & amount
  useEffect(() => {
    if (!autoPreview || !initialTo || !initialAmount || !wallet.isConnected || wallet.isWrongNetwork) return;
    let cancelled = false;
    const parsed = validateSendInput(initialTo, initialAmount);
    if (!parsed.success) return;
    const valueWei = parseEther(parsed.data.amount);
    if (wallet.balanceWei !== null && valueWei > wallet.balanceWei) {
      setError(`Insufficient balance (${formatQms(wallet.balanceWei, 5)} QMS available).`);
      return;
    }
    setEstimating(true);
    estimateNativeTransferGas(wallet.address!, parsed.data.to, valueWei, customRpcUrl || undefined)
      .then((est) => {
        if (!cancelled) {
          setPreview({ to: parsed.data.to, amount: parsed.data.amount, valueWei, feeQms: est.estimatedFeeQms });
          setStage("preview");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreview({ to: parsed.data.to, amount: parsed.data.amount, valueWei, feeQms: null });
          setStage("preview");
        }
      })
      .finally(() => {
        if (!cancelled) setEstimating(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPreview]);

  const handleSign = async () => {
    if (!preview || isSigning) return;
    setError(null);
    setStage("signing");
    try {
      const hash = await sendTransactionAsync({
        to: preview.to,
        value: preview.valueWei,
        chainId: QMS_TESTNET_CHAIN_ID,
      });
      setTxHash(hash);
      setStage("pending");
      if (wallet.address) {
        recordTx({
          hash,
          from: wallet.address,
          to: preview.to,
          valueWei: preview.valueWei.toString(),
          timestamp: Math.floor(Date.now() / 1000),
          status: "pending",
          kind: "send",
          summary: `Send ${preview.amount} QMS`,
        });
      }
    } catch (err) {
      setStage("preview");
      setError(err instanceof Error ? err.message.slice(0, 150) : "Rejected in wallet.");
    }
  };

  return (
    <div className="mt-3 rounded-2xl border border-[#60A5FA]/30 bg-[#050B16] p-4 text-xs space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-white flex items-center gap-2">
          <TokenIcon symbol="QMS" size={18} />
          Send QMS
        </span>
        <Badge
          variant={
            stage === "confirmed"
              ? "success"
              : stage === "failed"
                ? "error"
                : stage === "signing" || stage === "pending"
                  ? "warning"
                  : "emerald"
          }
        >
          {stage === "form"
            ? "Enter Details"
            : stage === "preview"
              ? "Confirm"
              : stage === "signing"
                ? "Check Wallet"
                : stage}
        </Badge>
      </div>

      {stage === "form" && (
        <form onSubmit={handleReview} className="space-y-2.5">
          <div>
            <label className="text-[11px] text-[#94A3B8] mb-1 block">Recipient Address (0x…)</label>
            <Input
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="Paste 0x address or pick contact below"
              className="h-9 font-mono text-xs"
            />
            {contacts.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {contacts.slice(0, 5).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTo(c.address)}
                    className="rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#0A1428] px-2 py-0.5 text-[10px] text-[#CBD5E1] hover:border-[#60A5FA]/50 hover:text-white"
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="text-[11px] text-[#94A3B8] mb-1 block">Amount (QMS)</label>
            <Input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.1"
              inputMode="decimal"
              className="h-9 font-mono text-xs"
            />
          </div>

          {error && <p className="text-[11px] text-[#FCA5A5]">{error}</p>}

          <Button type="submit" size="sm" className="w-full" disabled={estimating}>
            {estimating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Estimating Gas…
              </>
            ) : (
              <>
                Review &amp; Send <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Button>
        </form>
      )}

      {stage === "preview" && preview && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl bg-[#0A1428] p-2.5">
              <div className="text-[#64748B]">To</div>
              <div className="font-mono text-white mt-0.5">{shortenAddress(preview.to, 6)}</div>
            </div>
            <div className="rounded-xl bg-[#0A1428] p-2.5">
              <div className="text-[#64748B]">Amount</div>
              <div className="font-mono font-bold text-[#60A5FA] mt-0.5">{preview.amount} QMS</div>
            </div>
          </div>
          <div className="flex justify-between text-[11px] text-[#94A3B8]">
            <span>QMS Testnet (19480)</span>
            <span className="font-mono">
              Est. Fee: {preview.feeQms ? `~${Number(preview.feeQms).toFixed(6)} QMS` : "—"}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-[#FDE68A]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" />
            <span>Irreversible on-chain transfer. Confirm directly in your wallet.</span>
          </div>
          {error && <p className="text-[11px] text-[#FCA5A5]">{error}</p>}
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setStage("form")}>
              Edit
            </Button>
            <Button size="sm" className="flex-1" onClick={handleSign}>
              Approve &amp; Sign in Wallet
            </Button>
          </div>
        </div>
      )}

      {(stage === "signing" || stage === "pending") && (
        <div className="flex items-center gap-2 text-[11px] text-[#CBD5E1] py-2">
          <Loader2 className="h-4 w-4 animate-spin text-[#60A5FA]" />
          <span>
            {stage === "signing"
              ? "Confirm the transaction popup in MetaMask / your wallet…"
              : "Broadcasted! Waiting for on-chain receipt…"}
          </span>
        </div>
      )}

      {stage === "confirmed" && txHash && (
        <div className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 p-3 flex items-center justify-between gap-2 text-[11px] text-[#A7F3D0]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
            Sent! ({shortenHash(txHash, 5)})
          </span>
          <a
            href={getExplorerTxUrl(txHash)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#60A5FA] hover:underline inline-flex items-center gap-1"
          >
            QMSScan <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}

      {stage === "failed" && (
        <div className="space-y-2">
          <p className="text-[11px] text-[#FCA5A5]">{error ?? "Transaction failed."}</p>
          <Button size="sm" variant="secondary" onClick={() => setStage("form")}>
            Try Again
          </Button>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   2. REAL INLINE SWAP CARD (live QwapRouter quote + Approve + Execute in chat!)
   ============================================================================ */
export function InlineSwapCard({
  initialAmount = "1",
  initialFrom = "QMS",
  initialTo = "USDC",
}: {
  initialAmount?: string;
  initialFrom?: string;
  initialTo?: string;
}) {
  const wallet = useQmsWallet();
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);
  const recordTx = useAppStore((s) => s.recordTx);
  const updateRecordedTxStatus = useAppStore((s) => s.updateRecordedTxStatus);
  const { writeContractAsync } = useWriteContract();

  const [amount, setAmount] = useState(initialAmount);
  const [fromSym, setFromSym] = useState(initialFrom);
  const [toSym, setToSym] = useState(initialTo);
  const [slippage, setSlippage] = useState(1.0);
  const [quote, setQuote] = useState<QwapQuoteResult | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteErr, setQuoteErr] = useState<string | null>(null);
  const [balIn, setBalIn] = useState<bigint | null>(null);
  const [allowance, setAllowance] = useState<bigint | null>(null);
  const [stage, setStage] = useState<"idle" | "approving" | "swapping" | "pending" | "confirmed" | "failed">("idle");
  const [pendingKind, setPendingKind] = useState<"approve" | "swap" | null>(null);
  const [txHash, setTxHash] = useState<Hash | undefined>(undefined);
  const [txErr, setTxErr] = useState<string | null>(null);

  const tokenIn = QMS_SWAP_TOKENS.find((t) => t.symbol === fromSym) ?? QMS_SWAP_TOKENS[0];
  const tokenOut = QMS_SWAP_TOKENS.find((t) => t.symbol === toSym) ?? QMS_SWAP_TOKENS[2];

  const loadBal = async () => {
    if (!wallet.address) {
      setBalIn(null);
      setAllowance(null);
      return;
    }
    try {
      const b = await fetchTokenBalance(tokenIn, wallet.address, customRpcUrl || undefined);
      setBalIn(b);
      if (!tokenIn.isNative && tokenIn.address !== "NATIVE") {
        const a = await fetchTokenAllowance(tokenIn.address, wallet.address, QWAP_CONTRACTS.router, customRpcUrl || undefined);
        setAllowance(a);
      } else {
        setAllowance(null);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadBal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet.address, fromSym, customRpcUrl]);

  useEffect(() => {
    const trimmed = amount.trim();
    if (!trimmed || !/^\d+(\.\d+)?$/.test(trimmed) || Number(trimmed) <= 0) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    setQuoteLoading(true);
    setQuoteErr(null);
    const t = setTimeout(async () => {
      try {
        const q = await fetchQwapQuote(tokenIn, tokenOut, trimmed, customRpcUrl || undefined);
        if (!cancelled) setQuote(q);
      } catch (err) {
        if (!cancelled) {
          setQuote(null);
          setQuoteErr(err instanceof Error ? err.message.slice(0, 120) : "Quote failed.");
        }
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [amount, tokenIn, tokenOut, customRpcUrl]);

  const receipt = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: QMS_TESTNET_CHAIN_ID,
    query: { enabled: Boolean(txHash) },
  });

  useEffect(() => {
    if (!txHash) return;
    if (receipt.isSuccess && receipt.data) {
      if (receipt.data.status === "success") {
        updateRecordedTxStatus(txHash, "success");
        if (pendingKind === "approve") {
          setStage("idle");
          setPendingKind(null);
          setTxHash(undefined);
          loadBal();
        } else {
          setStage("confirmed");
          loadBal();
          wallet.refetchBalance();
        }
      } else {
        updateRecordedTxStatus(txHash, "failed");
        setStage("failed");
        setTxErr("Swap reverted on-chain.");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receipt.isSuccess, receipt.data, txHash, pendingKind]);

  const amountWei = (() => {
    try {
      return amount.trim() && Number(amount) > 0 ? parseUnits(amount.trim(), tokenIn.decimals) : 0n;
    } catch {
      return 0n;
    }
  })();

  const insufficient = balIn !== null && amountWei > 0n && amountWei > balIn;
  const needsApproval =
    quote?.kind === "swap" &&
    !tokenIn.isNative &&
    tokenIn.address !== "NATIVE" &&
    allowance !== null &&
    amountWei > 0n &&
    allowance < amountWei;

  const minOutWei = quote
    ? quote.kind === "swap"
      ? calculateMinReceived(quote.amountOutWei, slippage)
      : quote.amountOutWei
    : 0n;

  const handleApprove = async () => {
    if (!wallet.address || tokenIn.address === "NATIVE") return;
    setTxErr(null);
    setStage("approving");
    setPendingKind("approve");
    try {
      const hash = await writeContractAsync({
        address: tokenIn.address,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [QWAP_CONTRACTS.router, amountWei],
        chainId: QMS_TESTNET_CHAIN_ID,
      });
      setTxHash(hash);
      setStage("pending");
      recordTx({
        hash,
        from: wallet.address,
        to: tokenIn.address,
        valueWei: "0",
        timestamp: Math.floor(Date.now() / 1000),
        status: "pending",
        kind: "approve",
        summary: `Approve ${fromSym}`,
      });
    } catch (err) {
      setStage("idle");
      setPendingKind(null);
      setTxErr(err instanceof Error ? err.message.slice(0, 140) : "Approval rejected.");
    }
  };

  const handleSwap = async () => {
    if (!wallet.address || !quote) return;
    setTxErr(null);
    setStage("swapping");
    setPendingKind("swap");
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 1200);
    try {
      let hash: Hash;
      if (quote.kind === "wrap") {
        hash = await writeContractAsync({
          address: QWAP_CONTRACTS.wqms,
          abi: WQMS_ABI,
          functionName: "deposit",
          value: amountWei,
          chainId: QMS_TESTNET_CHAIN_ID,
        });
      } else if (quote.kind === "unwrap") {
        hash = await writeContractAsync({
          address: QWAP_CONTRACTS.wqms,
          abi: WQMS_ABI,
          functionName: "withdraw",
          args: [amountWei],
          chainId: QMS_TESTNET_CHAIN_ID,
        });
      } else if (tokenIn.isNative) {
        hash = await writeContractAsync({
          address: QWAP_CONTRACTS.router,
          abi: QWAP_ROUTER_ABI,
          functionName: "swapExactETHForTokens",
          args: [minOutWei, quote.path, wallet.address, deadline],
          value: amountWei,
          chainId: QMS_TESTNET_CHAIN_ID,
        });
      } else if (tokenOut.isNative) {
        hash = await writeContractAsync({
          address: QWAP_CONTRACTS.router,
          abi: QWAP_ROUTER_ABI,
          functionName: "swapExactTokensForETH",
          args: [amountWei, minOutWei, quote.path, wallet.address, deadline],
          chainId: QMS_TESTNET_CHAIN_ID,
        });
      } else {
        hash = await writeContractAsync({
          address: QWAP_CONTRACTS.router,
          abi: QWAP_ROUTER_ABI,
          functionName: "swapExactTokensForTokens",
          args: [amountWei, minOutWei, quote.path, wallet.address, deadline],
          chainId: QMS_TESTNET_CHAIN_ID,
        });
      }
      setTxHash(hash);
      setStage("pending");
      recordTx({
        hash,
        from: wallet.address,
        to: QWAP_CONTRACTS.router,
        valueWei: tokenIn.isNative ? amountWei.toString() : "0",
        timestamp: Math.floor(Date.now() / 1000),
        status: "pending",
        kind: quote.kind === "wrap" || quote.kind === "unwrap" ? "wrap" : "swap",
        summary: `Swap ${amount} ${fromSym} → ${toSym}`,
      });
    } catch (err) {
      setStage("idle");
      setPendingKind(null);
      setTxErr(err instanceof Error ? err.message.slice(0, 140) : "Swap rejected in wallet.");
    }
  };

  const outShort = quote ? Number(quote.amountOutFormatted).toFixed(6).replace(/\.?0+$/, "") : "—";
  const busy = stage === "approving" || stage === "swapping" || stage === "pending";

  return (
    <div className="mt-3 rounded-2xl border border-[#60A5FA]/30 bg-[#050B16] p-4 text-xs space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-white flex items-center gap-1.5">
          <Repeat className="h-4 w-4 text-[#60A5FA]" />
          Live Swap
        </span>
        <Badge variant="emerald">QwapRouter Verified</Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="rounded-xl bg-[#0A1428] p-2.5 space-y-1">
          <div className="flex justify-between text-[10px] text-[#64748B]">
            <span>Pay</span>
            <span className="font-mono">Bal: {balIn !== null ? Number(formatUnits(balIn, tokenIn.decimals)).toFixed(4) : "—"}</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setStage("idle");
                setTxErr(null);
              }}
              className="w-full bg-transparent font-mono text-base font-bold text-white focus:outline-none"
            />
            <div className="flex items-center gap-1.5 rounded-lg bg-[#050B16] border border-[rgba(148,163,184,0.2)] pl-1.5 pr-1 py-1 shrink-0">
              <TokenIcon symbol={fromSym} size={16} />
              <select
                value={fromSym}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === toSym) setToSym(fromSym);
                  setFromSym(v);
                }}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none"
              >
                {QMS_SWAP_TOKENS.map((t) => (
                  <option key={t.symbol} value={t.symbol} className="bg-[#0E172A]">{t.symbol}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-[#0A1428] p-2.5 space-y-1">
          <div className="text-[10px] text-[#64748B]">Receive (Est.)</div>
          <div className="flex items-center gap-2">
            <div className="w-full font-mono text-base font-bold text-[#60A5FA] truncate">
              {quoteLoading ? "…" : outShort}
            </div>
            <div className="flex items-center gap-1.5 rounded-lg bg-[#050B16] border border-[rgba(148,163,184,0.2)] pl-1.5 pr-1 py-1 shrink-0">
              <TokenIcon symbol={toSym} size={16} />
              <select
                value={toSym}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === fromSym) setFromSym(toSym);
                  setToSym(v);
                }}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none"
              >
                {QMS_SWAP_TOKENS.map((t) => (
                  <option key={t.symbol} value={t.symbol} className="bg-[#0E172A]">{t.symbol}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {quote && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
          <span className="font-mono">{quote.rateFormatted}</span>
          <div className="flex items-center gap-1">
            <span>Slippage:</span>
            {[0.5, 1, 2].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSlippage(s)}
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  slippage === s ? "bg-[#60A5FA]/20 text-[#60A5FA]" : "bg-[#0A1428] text-[#94A3B8]"
                }`}
              >
                {s}%
              </button>
            ))}
          </div>
        </div>
      )}

      {quoteErr && <p className="text-[11px] text-[#FDE68A]">{quoteErr}</p>}
      {txErr && <p className="text-[11px] text-[#FCA5A5]">{txErr}</p>}

      {stage === "confirmed" && txHash && (
        <div className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 p-2.5 flex items-center justify-between text-[11px] text-[#A7F3D0]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
            Swapped! ({shortenHash(txHash, 5)})
          </span>
          <a href={getExplorerTxUrl(txHash)} target="_blank" rel="noopener noreferrer" className="text-[#60A5FA] hover:underline inline-flex items-center gap-1">
            QMSScan <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}

      {!wallet.isConnected ? (
        <Button size="sm" className="w-full" disabled>Connect Wallet to Swap</Button>
      ) : wallet.isWrongNetwork ? (
        <Button size="sm" className="w-full" onClick={() => wallet.switchToQms()}>Switch to QMS Testnet</Button>
      ) : insufficient ? (
        <Button size="sm" className="w-full" disabled>Insufficient {fromSym} Balance</Button>
      ) : needsApproval ? (
        <Button size="sm" className="w-full" disabled={busy} onClick={handleApprove}>
          {busy ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Confirming Approval…</> : `Approve ${fromSym}`}
        </Button>
      ) : (
        <Button size="sm" className="w-full" disabled={!quote || quoteLoading || busy || amountWei <= 0n} onClick={handleSwap}>
          {busy ? (
            <><Loader2 className="h-3.5 w-3.5 animate-spin" /> {stage === "swapping" ? "Confirm in Wallet…" : "Confirming On-Chain…"}</>
          ) : (
            `Confirm Swap ${amount || ""} ${fromSym} → ${toSym}`
          )}
        </Button>
      )}
    </div>
  );
}

/* ============================================================================
   3. REAL INLINE ADD CONTACT CARD
   ============================================================================ */
export function InlineAddContactCard({
  onSaved,
}: {
  onSaved?: (name: string, address: string) => void;
}) {
  const addContact = useAppStore((s) => s.addContact);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ name: string; address: string } | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const res = addContact({ name, address });
    if (!res.ok) {
      setErr(res.error ?? "Invalid contact.");
      return;
    }
    setSaved({ name: name.trim(), address: address.trim() });
    onSaved?.(name.trim(), address.trim());
  };

  if (saved) {
    return (
      <div className="mt-3 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 p-3 text-xs text-[#A7F3D0] flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
        Saved <strong>{saved.name}</strong> ({shortenAddress(saved.address, 6)}). Now say &ldquo;Send 0.1 QMS to {saved.name}&rdquo;!
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="mt-3 rounded-2xl border border-[#60A5FA]/30 bg-[#050B16] p-4 text-xs space-y-2.5">
      <div className="font-semibold text-white flex items-center gap-1.5">
        <UserPlus className="h-4 w-4 text-[#60A5FA]" />
        Add Contact
      </div>
      <Input
        placeholder="Name (e.g. Alice)"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="h-9 text-xs"
      />
      <Input
        placeholder="Wallet Address (0x…)"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        className="h-9 font-mono text-xs"
      />
      {err && <p className="text-[11px] text-[#FCA5A5]">{err}</p>}
      <Button type="submit" size="sm" className="w-full">
        Save Contact
      </Button>
    </form>
  );
}

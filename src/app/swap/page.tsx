"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSendTransaction, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { formatUnits, parseUnits, type Address, type Hash } from "viem";
import {
  ArrowUpDown,
  Settings2,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  Repeat,
  ArrowRight,
} from "lucide-react";
import { useQmsWallet } from "@/hooks/use-qms";
import { useAppStore } from "@/stores/app-store";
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
  type SwapToken,
} from "@/lib/blockchain/qwap";
import {
  QMS_TESTNET_CHAIN_ID,
  getExplorerAddressUrl,
  getExplorerTxUrl,
} from "@/lib/blockchain/qms-chain";
import { shortenAddress, shortenHash } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { TokenIcon, QmsNetworkIcon } from "@/components/ui/asset-icons";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

type SwapStage = "idle" | "approving" | "swapping" | "pending" | "confirmed" | "failed";

function formatTokenBal(val: bigint | null, decimals: number): string {
  if (val === null) return "—";
  const str = formatUnits(val, decimals);
  const [w, f = ""] = str.split(".");
  const trimF = f.slice(0, 6).replace(/0+$/, "");
  return trimF ? `${Number(w).toLocaleString("en-US")}.${trimF}` : Number(w).toLocaleString("en-US");
}

export default function SwapPage() {
  const wallet = useQmsWallet();
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);
  const recordTx = useAppStore((s) => s.recordTx);
  const updateRecordedTxStatus = useAppStore((s) => s.updateRecordedTxStatus);

  const [tokenInSymbol, setTokenInSymbol] = useState("QMS");
  const [tokenOutSymbol, setTokenOutSymbol] = useState("USDC");
  const [amountIn, setAmountIn] = useState("");
  const [slippage, setSlippage] = useState(1.0);
  const [deadlineMin, setDeadlineMin] = useState(20);
  const [showSettings, setShowSettings] = useState(false);

  const [balIn, setBalIn] = useState<bigint | null>(null);
  const [balOut, setBalOut] = useState<bigint | null>(null);
  const [allowance, setAllowance] = useState<bigint | null>(null);

  const [quote, setQuote] = useState<QwapQuoteResult | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [stage, setStage] = useState<SwapStage>("idle");
  const [activeTxHash, setActiveTxHash] = useState<Hash | undefined>(undefined);
  const [pendingKind, setPendingKind] = useState<"approve" | "swap" | null>(null);
  const [txError, setTxError] = useState<string | null>(null);

  const { writeContractAsync } = useWriteContract();
  const { sendTransactionAsync } = useSendTransaction();

  const tokenIn = useMemo(
    () => QMS_SWAP_TOKENS.find((t) => t.symbol === tokenInSymbol) ?? QMS_SWAP_TOKENS[0],
    [tokenInSymbol]
  );
  const tokenOut = useMemo(
    () => QMS_SWAP_TOKENS.find((t) => t.symbol === tokenOutSymbol) ?? QMS_SWAP_TOKENS[2],
    [tokenOutSymbol]
  );

  // Load real balances & allowance
  const refreshBalances = async () => {
    if (!wallet.address) {
      setBalIn(null);
      setBalOut(null);
      setAllowance(null);
      return;
    }
    try {
      const [bIn, bOut] = await Promise.all([
        fetchTokenBalance(tokenIn, wallet.address, customRpcUrl || undefined),
        fetchTokenBalance(tokenOut, wallet.address, customRpcUrl || undefined),
      ]);
      setBalIn(bIn);
      setBalOut(bOut);

      if (!tokenIn.isNative && tokenIn.address !== "NATIVE") {
        const allow = await fetchTokenAllowance(
          tokenIn.address,
          wallet.address,
          QWAP_CONTRACTS.router,
          customRpcUrl || undefined
        );
        setAllowance(allow);
      } else {
        setAllowance(null);
      }
    } catch {
      // Leave previous values honestly
    }
  };

  useEffect(() => {
    refreshBalances();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet.address, tokenInSymbol, tokenOutSymbol, customRpcUrl]);

  // Debounced live on-chain quote from QwapRouter.getAmountsOut
  useEffect(() => {
    const trimmed = amountIn.trim();
    if (!trimmed || !/^\d+(\.\d+)?$/.test(trimmed) || Number(trimmed) <= 0) {
      setQuote(null);
      setQuoteError(null);
      return;
    }
    let cancelled = false;
    setQuoteLoading(true);
    setQuoteError(null);

    const timer = setTimeout(async () => {
      try {
        const q = await fetchQwapQuote(tokenIn, tokenOut, trimmed, customRpcUrl || undefined);
        if (!cancelled) setQuote(q);
      } catch (err) {
        if (!cancelled) {
          setQuote(null);
          setQuoteError(err instanceof Error ? err.message.slice(0, 140) : "Unable to fetch live quote.");
        }
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [amountIn, tokenIn, tokenOut, customRpcUrl]);

  // Receipt watcher
  const receipt = useWaitForTransactionReceipt({
    hash: activeTxHash,
    chainId: QMS_TESTNET_CHAIN_ID,
    query: { enabled: Boolean(activeTxHash) },
  });

  useEffect(() => {
    if (!activeTxHash) return;
    if (receipt.isSuccess && receipt.data) {
      if (receipt.data.status === "success") {
        updateRecordedTxStatus(activeTxHash, "success");
        if (pendingKind === "approve") {
          setStage("idle");
          setPendingKind(null);
          setActiveTxHash(undefined);
          refreshBalances();
        } else {
          setStage("confirmed");
          refreshBalances();
          wallet.refetchBalance();
        }
      } else {
        updateRecordedTxStatus(activeTxHash, "failed");
        setStage("failed");
        setTxError("Transaction reverted on-chain.");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receipt.isSuccess, receipt.data, activeTxHash, pendingKind]);

  const handleFlip = () => {
    setTokenInSymbol(tokenOutSymbol);
    setTokenOutSymbol(tokenInSymbol);
    setAmountIn("");
    setQuote(null);
    setStage("idle");
    setTxError(null);
  };

  const amountInWei = useMemo(() => {
    try {
      if (!amountIn.trim() || Number(amountIn) <= 0) return 0n;
      return parseUnits(amountIn.trim(), tokenIn.decimals);
    } catch {
      return 0n;
    }
  }, [amountIn, tokenIn.decimals]);

  const needsApproval =
    quote?.kind === "swap" &&
    !tokenIn.isNative &&
    tokenIn.address !== "NATIVE" &&
    amountInWei > 0n &&
    allowance !== null &&
    allowance < amountInWei;

  const insufficientBalance =
    balIn !== null && amountInWei > 0n && amountInWei > balIn;

  const minReceivedWei = quote
    ? quote.kind === "swap"
      ? calculateMinReceived(quote.amountOutWei, slippage)
      : quote.amountOutWei
    : 0n;

  const handleApprove = async () => {
    if (!wallet.address || !tokenIn.address || tokenIn.address === "NATIVE" || amountInWei <= 0n) return;
    setTxError(null);
    setStage("approving");
    setPendingKind("approve");
    try {
      const hash = await writeContractAsync({
        address: tokenIn.address,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [QWAP_CONTRACTS.router, amountInWei],
        chainId: QMS_TESTNET_CHAIN_ID,
      });
      setActiveTxHash(hash);
      setStage("pending");
      recordTx({
        hash,
        from: wallet.address,
        to: tokenIn.address,
        valueWei: "0",
        timestamp: Math.floor(Date.now() / 1000),
        status: "pending",
        kind: "approve",
        summary: `Approve ${tokenIn.symbol}`,
      });
    } catch (err) {
      setStage("idle");
      setPendingKind(null);
      setTxError(err instanceof Error ? err.message.slice(0, 180) : "Approval rejected in wallet.");
    }
  };

  const handleSwap = async () => {
    if (!wallet.address || !quote || amountInWei <= 0n) return;
    setTxError(null);
    setStage("swapping");
    setPendingKind("swap");
    const deadline = BigInt(Math.floor(Date.now() / 1000) + Math.max(5, deadlineMin) * 60);

    try {
      let hash: Hash;
      if (quote.kind === "wrap") {
        hash = await writeContractAsync({
          address: QWAP_CONTRACTS.wqms,
          abi: WQMS_ABI,
          functionName: "deposit",
          value: amountInWei,
          chainId: QMS_TESTNET_CHAIN_ID,
        });
      } else if (quote.kind === "unwrap") {
        hash = await writeContractAsync({
          address: QWAP_CONTRACTS.wqms,
          abi: WQMS_ABI,
          functionName: "withdraw",
          args: [amountInWei],
          chainId: QMS_TESTNET_CHAIN_ID,
        });
      } else if (tokenIn.isNative) {
        hash = await writeContractAsync({
          address: QWAP_CONTRACTS.router,
          abi: QWAP_ROUTER_ABI,
          functionName: "swapExactETHForTokens",
          args: [minReceivedWei, quote.path, wallet.address, deadline],
          value: amountInWei,
          chainId: QMS_TESTNET_CHAIN_ID,
        });
      } else if (tokenOut.isNative) {
        hash = await writeContractAsync({
          address: QWAP_CONTRACTS.router,
          abi: QWAP_ROUTER_ABI,
          functionName: "swapExactTokensForETH",
          args: [amountInWei, minReceivedWei, quote.path, wallet.address, deadline],
          chainId: QMS_TESTNET_CHAIN_ID,
        });
      } else {
        hash = await writeContractAsync({
          address: QWAP_CONTRACTS.router,
          abi: QWAP_ROUTER_ABI,
          functionName: "swapExactTokensForTokens",
          args: [amountInWei, minReceivedWei, quote.path, wallet.address, deadline],
          chainId: QMS_TESTNET_CHAIN_ID,
        });
      }
      setActiveTxHash(hash);
      setStage("pending");
      recordTx({
        hash,
        from: wallet.address,
        to: QWAP_CONTRACTS.router,
        valueWei: tokenIn.isNative ? amountInWei.toString() : "0",
        timestamp: Math.floor(Date.now() / 1000),
        status: "pending",
        kind: quote.kind === "wrap" || quote.kind === "unwrap" ? "wrap" : "swap",
        summary: `Swap ${amountIn} ${tokenIn.symbol} → ${tokenOut.symbol}`,
      });
    } catch (err) {
      setStage("idle");
      setPendingKind(null);
      setTxError(err instanceof Error ? err.message.slice(0, 180) : "Swap cancelled in wallet.");
    }
  };

  // Prevent unused import lint warning for sendTransactionAsync
  void sendTransactionAsync;

  const isBusy = stage === "approving" || stage === "swapping" || stage === "pending";

  const handleSelectIn = (sym: string) => {
    if (sym === tokenOutSymbol) setTokenOutSymbol(tokenInSymbol);
    setTokenInSymbol(sym);
  };

  const handleSelectOut = (sym: string) => {
    if (sym === tokenInSymbol) setTokenInSymbol(tokenOutSymbol);
    setTokenOutSymbol(sym);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Repeat className="h-6 w-6 text-[#60A5FA]" />
            QMS Swap
          </h1>
          <p className="text-sm text-[#A5B4C5]">
            Live on-chain token swaps via verified <strong>QwapRouter</strong> on QMS Testnet.
          </p>
        </div>
        <Badge variant="emerald">
          <QmsNetworkIcon size={13} />
          Live · Verified Router
        </Badge>
      </div>

      {/* Supported Token Logo Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {QMS_SWAP_TOKENS.map((t) => (
          <button
            key={t.symbol}
            type="button"
            onClick={() => handleSelectIn(t.symbol)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
              tokenInSymbol === t.symbol
                ? "border-[#60A5FA]/70 bg-[#2563EB]/20 text-white"
                : "border-white/10 bg-[#0E172A]/80 text-[#CBD5E1] hover:border-[#60A5FA]/40 hover:text-white"
            }`}
          >
            <TokenIcon symbol={t.symbol} size={16} />
            <span>{t.symbol}</span>
          </button>
        ))}
      </div>

      {/* Main Swap Card */}
      <Card className="gradient-border overflow-hidden">
        <CardHeader className="relative z-10 flex flex-row items-center justify-between">
          <div>
            <CardTitle>Exchange Tokens</CardTitle>
            <CardDescription>Real-time quotes via QwapRouter.getAmountsOut</CardDescription>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              size="icon"
              variant="ghost"
              onClick={refreshBalances}
              aria-label="Refresh balances"
              title="Refresh balances"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant={showSettings ? "secondary" : "ghost"}
              onClick={() => setShowSettings((s) => !s)}
              aria-label="Slippage settings"
              title="Slippage settings"
            >
              <Settings2 className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="relative z-10 space-y-3">
          {/* Slippage & Deadline Drawer */}
          {showSettings && (
            <div className="rounded-xl bg-[#0D131D] border border-[rgba(148,163,184,0.16)] p-3.5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#A5B4C5] font-medium">Slippage Tolerance</span>
                <div className="flex items-center gap-1.5">
                  {[0.5, 1.0, 2.0].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSlippage(v)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-[11px] border ${
                        slippage === v
                          ? "border-[#00D4AA] bg-[#00D4AA]/15 text-[#00D4AA]"
                          : "border-[rgba(148,163,184,0.16)] text-[#A5B4C5]"
                      }`}
                    >
                      {v}%
                    </button>
                  ))}
                  <input
                    type="number"
                    min="0.1"
                    max="15"
                    step="0.1"
                    value={slippage}
                    onChange={(e) => setSlippage(Math.max(0.1, Math.min(15, Number(e.target.value) || 0.5)))}
                    aria-label="Custom slippage percent"
                    className="w-16 rounded-lg bg-[#151C27] border border-[rgba(148,163,184,0.2)] px-2 py-1 text-right font-mono text-[11px] text-white"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A5B4C5] font-medium">Deadline (minutes)</span>
                <input
                  type="number"
                  min="5"
                  max="60"
                  value={deadlineMin}
                  onChange={(e) => setDeadlineMin(Math.max(5, Math.min(60, Number(e.target.value) || 20)))}
                  aria-label="Transaction deadline minutes"
                  className="w-16 rounded-lg bg-[#151C27] border border-[rgba(148,163,184,0.2)] px-2 py-1 text-right font-mono text-[11px] text-white"
                />
              </div>
            </div>
          )}

          {/* You Pay */}
          <div className="rounded-2xl bg-[#0D131D] border border-[rgba(148,163,184,0.16)] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#718096]">
              <span>You Pay</span>
              <span className="flex items-center gap-2 font-mono">
                <span>Balance: {formatTokenBal(balIn, tokenIn.decimals)}</span>
                {balIn !== null && balIn > 0n && (
                  <button
                    type="button"
                    onClick={() => setAmountIn(formatUnits(balIn, tokenIn.decimals))}
                    className="text-[#00D4AA] hover:underline font-sans font-semibold"
                  >
                    MAX
                  </button>
                )}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.0"
                value={amountIn}
                onChange={(e) => {
                  setAmountIn(e.target.value);
                  setStage("idle");
                  setTxError(null);
                }}
                aria-label="Amount to pay"
                className="w-full bg-transparent text-2xl sm:text-3xl font-mono font-semibold text-white placeholder:text-[#718096] focus:outline-none"
              />
              <TokenSelect value={tokenInSymbol} onChange={handleSelectIn} />
            </div>
          </div>

          {/* Flip button */}
          <div className="flex justify-center -my-2 relative z-20">
            <button
              type="button"
              onClick={handleFlip}
              aria-label="Swap token direction"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[rgba(148,163,184,0.25)] bg-[#16223B] text-[#60A5FA] hover:bg-[#1E2E4F] hover:border-[#60A5FA]/60 transition-all shadow-lg"
            >
              <ArrowUpDown className="h-4 w-4" />
            </button>
          </div>

          {/* You Receive */}
          <div className="rounded-2xl bg-[#0D131D] border border-[rgba(148,163,184,0.16)] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#718096]">
              <span>You Receive (Estimated)</span>
              <span className="font-mono">Balance: {formatTokenBal(balOut, tokenOut.decimals)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="w-full text-2xl sm:text-3xl font-mono font-semibold text-white truncate">
                {quoteLoading ? (
                  <span className="text-base text-[#718096] inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#00D4AA]" /> Quoting…
                  </span>
                ) : quote ? (
                  (() => {
                    const [w, f = ""] = quote.amountOutFormatted.split(".");
                    const trimF = f.slice(0, 6).replace(/0+$/, "");
                    return trimF ? `${Number(w).toLocaleString("en-US")}.${trimF}` : Number(w).toLocaleString("en-US");
                  })()
                ) : (
                  <span className="text-[#718096]">0.0</span>
                )}
              </div>
              <TokenSelect value={tokenOutSymbol} onChange={handleSelectOut} />
            </div>
          </div>

          {/* Live Quote Details */}
          {quote && (
            <div className="rounded-xl bg-[#101722] border border-[rgba(148,163,184,0.14)] p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#718096]">Rate</span>
                <span className="font-mono text-white">{quote.rateFormatted}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Route</span>
                <span className="inline-flex items-center gap-1 font-mono text-[#60A5FA]">
                  {quote.pathSymbols.map((s, idx) => (
                    <React.Fragment key={`${s}-${idx}`}>
                      {idx > 0 && <ArrowRight className="h-3 w-3 text-[#718096]" />}
                      <TokenIcon symbol={s} size={14} />
                      <span>{s}</span>
                    </React.Fragment>
                  ))}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Min. Received ({slippage}% slippage)</span>
                <span className="font-mono text-white">
                  {formatTokenBal(minReceivedWei, tokenOut.decimals)} {tokenOut.symbol}
                </span>
              </div>
              {quote.pairAddress && (
                <div className="flex justify-between">
                  <span className="text-[#718096]">Contract / LP Pair</span>
                  <a
                    href={getExplorerAddressUrl(quote.pairAddress)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[#00D4AA] hover:underline inline-flex items-center gap-1"
                  >
                    {shortenAddress(quote.pairAddress, 5)}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
          )}

          {quoteError && (
            <div className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 text-xs text-[#FDE68A] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#F59E0B]" />
              <span>{quoteError}</span>
            </div>
          )}

          {txError && (
            <div className="rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]">
              {txError}
            </div>
          )}

          {stage === "confirmed" && activeTxHash && (
            <div className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 p-3.5 text-xs text-[#A7F3D0] flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                Swap confirmed on QMS Testnet ({shortenHash(activeTxHash, 5)})
              </span>
              <a
                href={getExplorerTxUrl(activeTxHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00D4AA] hover:underline inline-flex items-center gap-1 font-medium"
              >
                QMSScan <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}

          {/* Action Button */}
          {!wallet.isConnected ? (
            <Button size="lg" className="w-full" disabled>
              Connect Wallet to Swap
            </Button>
          ) : wallet.isWrongNetwork ? (
            <Button size="lg" className="w-full" onClick={() => wallet.switchToQms()}>
              Switch to QMS Testnet (19480)
            </Button>
          ) : insufficientBalance ? (
            <Button size="lg" className="w-full" disabled>
              Insufficient {tokenIn.symbol} Balance
            </Button>
          ) : needsApproval ? (
            <Button size="lg" className="w-full" disabled={isBusy} onClick={handleApprove}>
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {stage === "approving" ? "Approve in Wallet…" : "Confirming Approval…"}
                </>
              ) : (
                `Approve ${tokenIn.symbol} for QwapRouter`
              )}
            </Button>
          ) : (
            <Button
              size="lg"
              className="w-full"
              disabled={!quote || quoteLoading || isBusy || amountInWei <= 0n}
              onClick={handleSwap}
            >
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {stage === "swapping" ? "Confirm in Wallet…" : "Confirming On-Chain…"}
                </>
              ) : quote?.kind === "wrap" ? (
                `Wrap ${amountIn || ""} QMS → WQMS`
              ) : quote?.kind === "unwrap" ? (
                `Unwrap ${amountIn || ""} WQMS → QMS`
              ) : (
                `Swap ${tokenIn.symbol} → ${tokenOut.symbol}`
              )}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Verified On-Chain Contract Metadata */}
      <Card className="p-4 text-xs space-y-2">
        <div className="flex items-center gap-2 text-white font-semibold">
          <ShieldCheck className="h-4 w-4 text-[#60A5FA]" />
          Verified QWAP Smart Contracts (QMS Testnet)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
          <div className="rounded-lg bg-[#0D131D] border border-[rgba(148,163,184,0.12)] px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-[#718096] font-sans">QwapRouter</span>
            <a
              href={getExplorerAddressUrl(QWAP_CONTRACTS.router)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#60A5FA] hover:underline inline-flex items-center gap-1"
            >
              {shortenAddress(QWAP_CONTRACTS.router, 5)} <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <div className="rounded-lg bg-[#0D131D] border border-[rgba(148,163,184,0.12)] px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-[#718096] font-sans">QwapFactory</span>
            <a
              href={getExplorerAddressUrl(QWAP_CONTRACTS.factory)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#60A5FA] hover:underline inline-flex items-center gap-1"
            >
              {shortenAddress(QWAP_CONTRACTS.factory, 5)} <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
        <p className="text-[11px] text-[#718096]">
          Contract source verification confirmed on QMSScan. All swaps require explicit approval in your connected wallet and enforce your slippage limit via <code className="text-[#A5B4C5]">amountOutMin</code>.
        </p>
      </Card>
    </div>
  );
}

function TokenSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (symbol: string) => void;
}) {
  const token: SwapToken = QMS_SWAP_TOKENS.find((t) => t.symbol === value) ?? QMS_SWAP_TOKENS[0];
  return (
    <div className="relative shrink-0">
      <div className="flex items-center gap-2 rounded-xl border border-[rgba(148,163,184,0.22)] bg-[#151C27] pl-2 pr-2 py-1.5 hover:border-[#60A5FA]/50 transition-colors">
        <TokenIcon symbol={token.symbol} size={22} />
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Select token"
          className="bg-transparent text-sm font-semibold text-white focus:outline-none cursor-pointer pr-1"
        >
          {QMS_SWAP_TOKENS.map((t) => (
            <option key={t.symbol} value={t.symbol} className="bg-[#0E172A] text-white">
              {t.symbol}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

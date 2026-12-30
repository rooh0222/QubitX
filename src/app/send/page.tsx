"use client";

import React, { useEffect, useState } from "react";
import { useSendTransaction, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther, type Address, type Hash } from "viem";
import {
  Send,
  ShieldAlert,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Loader2,
  Users,
  ArrowRight,
} from "lucide-react";
import { useQmsWallet } from "@/hooks/use-qms";
import { useAppStore } from "@/stores/app-store";
import { validateSendInput } from "@/lib/validation/schemas";
import { estimateNativeTransferGas } from "@/lib/blockchain/explorer";
import { QMS_TESTNET_CHAIN_ID, getExplorerTxUrl } from "@/lib/blockchain/qms-chain";
import { formatQms, shortenAddress, shortenHash } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { TokenIcon } from "@/components/ui/asset-icons";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";

type TxStage =
  | "idle"
  | "preview"
  | "awaiting_wallet"
  | "pending"
  | "confirmed"
  | "failed";

export default function SendPage() {
  const wallet = useQmsWallet();
  const contacts = useAppStore((s) => s.contacts);
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);
  const recordTx = useAppStore((s) => s.recordTx);
  const updateRecordedTxStatus = useAppStore((s) => s.updateRecordedTxStatus);

  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [stage, setStage] = useState<TxStage>("idle");
  const [txHash, setTxHash] = useState<Hash | undefined>(undefined);
  const [txError, setTxError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<{
    to: Address;
    amount: string;
    valueWei: bigint;
    gasLimit: string | null;
    gasPriceGwei: string | null;
    estimatedFeeQms: string | null;
  } | null>(null);

  const { sendTransactionAsync, isPending: isSigning } = useSendTransaction();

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
        setTxError("Transaction reverted on-chain.");
        updateRecordedTxStatus(txHash, "failed");
      }
      wallet.refetchBalance();
    } else if (receipt.isError) {
      setStage("failed");
      setTxError("Could not confirm receipt yet. Check QMSScan for final status.");
    }
  }, [receipt.isSuccess, receipt.isError, receipt.data, txHash, wallet]);

  const handlePreparePreview = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setTxError(null);

    if (!wallet.isConnected || !wallet.address) {
      setFormError("Connect your wallet before sending QMS.");
      return;
    }
    if (wallet.isWrongNetwork) {
      setFormError("Switch your wallet to QMS Testnet (Chain ID 19480) first.");
      return;
    }

    const parsed = validateSendInput(to, amount);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid transfer details.");
      return;
    }

    const valueWei = parseEther(parsed.data.amount);
    if (wallet.balanceWei !== null && valueWei > wallet.balanceWei) {
      setFormError(
        `Insufficient balance. Available: ${formatQms(wallet.balanceWei, 6)} QMS.`
      );
      return;
    }

    setEstimating(true);
    let gasLimit: string | null = null;
    let gasPriceGwei: string | null = null;
    let estimatedFeeQms: string | null = null;

    try {
      const est = await estimateNativeTransferGas(
        wallet.address,
        parsed.data.to,
        valueWei,
        customRpcUrl || undefined
      );
      gasLimit = est.gasLimit.toString();
      gasPriceGwei = est.gasPriceGwei;
      estimatedFeeQms = est.estimatedFeeQms;

      if (wallet.balanceWei !== null && valueWei + est.estimatedFeeWei > wallet.balanceWei) {
        setFormError(
          `Insufficient balance to cover amount plus estimated gas fee (~${Number(estimatedFeeQms).toFixed(6)} QMS).`
        );
        setEstimating(false);
        return;
      }
    } catch (err) {
      // Allow preview with honest "Unavailable" fee notice if RPC estimation failed
      const msg = err instanceof Error ? err.message : "Gas estimation unavailable.";
      if (msg.toLowerCase().includes("chain id mismatch")) {
        setFormError(msg);
        setEstimating(false);
        return;
      }
    } finally {
      setEstimating(false);
    }

    setPreviewData({
      to: parsed.data.to,
      amount: parsed.data.amount,
      valueWei,
      gasLimit,
      gasPriceGwei,
      estimatedFeeQms,
    });
    setStage("preview");
  };

  const handleConfirmSend = async () => {
    if (!previewData || isSigning || stage === "awaiting_wallet" || stage === "pending") {
      return;
    }
    setTxError(null);
    setStage("awaiting_wallet");
    try {
      const hash = await sendTransactionAsync({
        to: previewData.to,
        value: previewData.valueWei,
        chainId: QMS_TESTNET_CHAIN_ID,
      });
      setTxHash(hash);
      setStage("pending");
      if (wallet.address) {
        recordTx({
          hash,
          from: wallet.address,
          to: previewData.to,
          valueWei: previewData.valueWei.toString(),
          timestamp: Math.floor(Date.now() / 1000),
          status: "pending",
          kind: "send",
          summary: `Send ${previewData.amount} QMS`,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Transaction rejected in wallet.";
      setTxError(msg.slice(0, 200));
      setStage("preview");
    }
  };

  const resetFlow = () => {
    setStage("idle");
    setPreviewData(null);
    setTxHash(undefined);
    setTxError(null);
    setAmount("");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
          <TokenIcon symbol="QMS" size={26} />
          Send QMS
        </h1>
        <p className="text-sm text-[#A5B4C5] mt-1">
          Validated native transfer on QMS Testnet (Chain ID {QMS_TESTNET_CHAIN_ID}). Receipt verified before reporting success.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Transfer Details</CardTitle>
            {wallet.isConnected && (
              <span className="text-xs font-mono text-[#A5B4C5]">
                Balance: <strong className="text-white">{formatQms(wallet.balanceWei, 6)} QMS</strong>
              </span>
            )}
          </div>
          <CardDescription>
            Every transfer shows a complete preview and requires explicit wallet confirmation.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {stage === "idle" && (
            <form onSubmit={handlePreparePreview} className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="recipient" className="text-xs font-medium text-[#A5B4C5]">
                    Recipient Address
                  </label>
                  {contacts.length > 0 && (
                    <span className="text-[11px] text-[#718096] inline-flex items-center gap-1">
                      <Users className="h-3 w-3" /> Select contact below
                    </span>
                  )}
                </div>
                <Input
                  id="recipient"
                  placeholder="0x..."
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="font-mono"
                  autoComplete="off"
                />
                {contacts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {contacts.slice(0, 6).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setTo(c.address)}
                        className="rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#101722] px-2.5 py-1 text-[11px] text-[#A5B4C5] hover:border-[#00D4AA]/45 hover:text-white transition-colors"
                      >
                        {c.name} ({shortenAddress(c.address, 3)})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="amount" className="text-xs font-medium text-[#A5B4C5]">
                    Amount (QMS)
                  </label>
                  {wallet.balanceWei !== null && wallet.balanceWei > 0n && (
                    <button
                      type="button"
                      onClick={() => setAmount(formatEther(wallet.balanceWei!))}
                      className="text-[11px] text-[#00D4AA] hover:underline"
                    >
                      Use Balance
                    </button>
                  )}
                </div>
                <Input
                  id="amount"
                  placeholder="0.1"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="font-mono"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]"
                >
                  {formError}
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={estimating || !wallet.isConnected || wallet.isWrongNetwork}
              >
                {estimating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Estimating Gas…
                  </>
                ) : (
                  <>
                    Review Transfer
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
              {!wallet.isConnected && (
                <p className="text-center text-xs text-[#718096]">
                  Connect your wallet from the header to enable sending.
                </p>
              )}
            </form>
          )}

          {stage !== "idle" && previewData && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">Transaction Summary</span>
                <Badge
                  variant={
                    stage === "confirmed"
                      ? "success"
                      : stage === "failed"
                        ? "error"
                        : stage === "pending" || stage === "awaiting_wallet"
                          ? "warning"
                          : "emerald"
                  }
                >
                  {stage === "preview"
                    ? "Preview"
                    : stage === "awaiting_wallet"
                      ? "Confirm in Wallet"
                      : stage === "pending"
                        ? "Pending Confirmation"
                        : stage === "confirmed"
                          ? "Confirmed"
                          : "Failed"}
                </Badge>
              </div>

              <div className="rounded-xl bg-[#0D131D] border border-[rgba(148,163,184,0.14)] p-4 space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#718096]">Network</span>
                  <span className="text-white font-medium">
                    QMS Testnet ({QMS_TESTNET_CHAIN_ID})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#718096]">From</span>
                  <span className="font-mono text-white">{shortenAddress(wallet.address, 6)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#718096]">To</span>
                  <span className="font-mono text-white">{shortenAddress(previewData.to, 6)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#718096]">Amount</span>
                  <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#60A5FA] text-sm">
                    <TokenIcon symbol="QMS" size={16} />
                    {previewData.amount} QMS
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-2 border-t border-[rgba(148,163,184,0.1)]">
                  <span className="text-[#718096]">Est. Gas Limit</span>
                  <span className="font-mono text-white">
                    {previewData.gasLimit ?? "Unavailable"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#718096]">Gas Price</span>
                  <span className="font-mono text-white">
                    {previewData.gasPriceGwei ? `${previewData.gasPriceGwei} Gwei` : "Unavailable"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#718096]">Est. Network Fee</span>
                  <span className="font-mono text-white">
                    {previewData.estimatedFeeQms
                      ? `~${Number(previewData.estimatedFeeQms).toFixed(6)} QMS`
                      : "Unavailable"}
                  </span>
                </div>
                {txHash && (
                  <div className="flex justify-between gap-2 pt-2 border-t border-[rgba(148,163,184,0.1)]">
                    <span className="text-[#718096]">Tx Hash</span>
                    <a
                      href={getExplorerTxUrl(txHash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[#00D4AA] hover:underline inline-flex items-center gap-1"
                    >
                      {shortenHash(txHash, 6)}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>

              {txError && (
                <div className="rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]">
                  {txError}
                </div>
              )}

              {stage === "preview" && (
                <>
                  <div className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 flex items-start gap-2.5 text-xs text-[#FDE68A]">
                    <ShieldAlert className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
                    <span>
                      Blockchain transfers are irreversible. Verify the recipient address carefully before signing in your wallet.
                    </span>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="secondary" onClick={() => setStage("idle")} className="flex-1">
                      Edit
                    </Button>
                    <Button onClick={handleConfirmSend} className="flex-1">
                      <Send className="h-4 w-4" />
                      Confirm &amp; Sign
                    </Button>
                  </div>
                </>
              )}

              {(stage === "awaiting_wallet" || stage === "pending") && (
                <div className="rounded-xl bg-[#101722] border border-[rgba(148,163,184,0.14)] p-4 flex items-center gap-3 text-xs text-[#A5B4C5]">
                  <Loader2 className="h-5 w-5 animate-spin text-[#00D4AA] shrink-0" />
                  <span>
                    {stage === "awaiting_wallet"
                      ? "Waiting for signature in your connected wallet…"
                      : "Transaction broadcast. Waiting for on-chain receipt verification…"}
                  </span>
                </div>
              )}

              {stage === "confirmed" && txHash && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 p-3.5 flex items-start gap-2.5 text-xs text-[#A7F3D0]">
                    <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>
                      Receipt verified on-chain (Block #{receipt.data?.blockNumber?.toString() ?? "—"}).
                    </span>
                  </div>
                  <div className="flex gap-3">
                    <Button onClick={resetFlow} className="flex-1">
                      Send Another
                    </Button>
                    <a
                      href={getExplorerTxUrl(txHash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1"
                    >
                      <Button variant="outline" className="w-full">
                        View on QMSScan <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </a>
                  </div>
                </div>
              )}

              {stage === "failed" && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-3.5 flex items-start gap-2.5 text-xs text-[#FCA5A5]">
                    <XCircle className="h-4 w-4 text-[#EF4444] shrink-0 mt-0.5" />
                    <span>{txError ?? "Transaction failed."}</span>
                  </div>
                  <Button variant="secondary" onClick={resetFlow} className="w-full">
                    Start Over
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

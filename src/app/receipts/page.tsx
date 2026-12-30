"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  Copy,
  Check,
  Printer,
  ExternalLink,
  Search,
  Wallet,
} from "lucide-react";
import { useQmsWallet } from "@/hooks/use-qms";
import { fetchAddressTransactions, fetchTransactionDetail } from "@/lib/blockchain/explorer";
import { QMS_TESTNET_CHAIN_ID, getExplorerTxUrl } from "@/lib/blockchain/qms-chain";
import { formatGwei, formatQms, formatTimestamp, shortenAddress, shortenHash } from "@/lib/utils";
import type { ExplorerTransaction } from "@/types";
import { ConnectWalletButton } from "@/components/wallet/wallet-controls";
import { Button } from "@/components/ui/button";
import { TokenIcon } from "@/components/ui/asset-icons";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Skeleton } from "@/components/ui/primitives";

function buildReceiptText(tx: ExplorerTransaction): string {
  return [
    "==========================================",
    "          QUBITX VERIFIED RECEIPT         ",
    "==========================================",
    `Network:       QMS Testnet (Chain ID ${QMS_TESTNET_CHAIN_ID})`,
    `Tx Hash:       ${tx.hash}`,
    `Status:        ${tx.status.toUpperCase()}`,
    `Finality:      ${tx.finalityStatus}`,
    `Block Number:  ${tx.blockNumber !== null ? `#${tx.blockNumber.toString()}` : "Pending"}`,
    `Timestamp:     ${formatTimestamp(tx.timestamp)}`,
    `From:          ${tx.from}`,
    `To:            ${tx.to ?? "Contract Creation"}`,
    `Value:         ${formatQms(tx.value, 18)} QMS`,
    `Gas Price:     ${formatGwei(tx.gasPrice)}`,
    `Gas Used:      ${tx.gasUsed?.toLocaleString() ?? "Pending"}`,
    `Explorer:      ${getExplorerTxUrl(tx.hash)}`,
    "==========================================",
  ].join("\n");
}

export default function ReceiptsPage() {
  const wallet = useQmsWallet();
  const [lookupHash, setLookupHash] = useState("");
  const [selectedTx, setSelectedTx] = useState<ExplorerTransaction | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const txQuery = useQuery({
    queryKey: ["receipt-vault-txs", wallet.address],
    queryFn: () => fetchAddressTransactions(wallet.address!),
    enabled: Boolean(wallet.address),
  });

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    if (!lookupHash.trim()) return;
    setLookupBusy(true);
    const res = await fetchTransactionDetail(lookupHash.trim());
    setLookupBusy(false);
    if (res.error || !res.tx) {
      setLookupError(res.error ?? "Transaction not found.");
      return;
    }
    setSelectedTx(res.tx);
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDownload = (tx: ExplorerTransaction) => {
    const content = buildReceiptText(tx);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qubitx-receipt-${tx.hash.slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeReceipt = selectedTx ?? txQuery.data?.transactions?.[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.03em] text-white flex items-center gap-2.5">
          <TokenIcon symbol="QMS" size={26} />
          Receipt Vault
        </h1>
        <p className="text-sm text-[#9FB2CC] mt-1">
          Exportable, printable on-chain payment receipts generated directly from verified QMS Testnet transactions.
        </p>
      </div>

      {/* Lookup by Hash */}
      <form onSubmit={handleLookup} className="space-y-1.5 max-w-2xl">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#7589A6] absolute left-3.5 top-3" />
            <Input
              value={lookupHash}
              onChange={(e) => setLookupHash(e.target.value)}
              placeholder="Generate receipt from any QMS Testnet tx hash (0x…)"
              className="pl-10 font-mono text-xs"
            />
          </div>
          <Button type="submit" disabled={lookupBusy}>
            {lookupBusy ? "Loading…" : "Generate"}
          </Button>
        </div>
        {lookupError && <p className="text-xs text-[#FCA5A5]">{lookupError}</p>}
      </form>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        {/* Left list */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Your Transactions</CardTitle>
            <CardDescription>Select a transaction to inspect &amp; export its receipt.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[460px] overflow-y-auto">
            {!wallet.isConnected ? (
              <div className="p-4 text-center space-y-3">
                <Wallet className="h-8 w-8 text-[#60A5FA] mx-auto" />
                <p className="text-xs text-[#9FB2CC]">Connect wallet to load your receipts, or look up any tx hash above.</p>
                <div className="flex justify-center">
                  <ConnectWalletButton compact />
                </div>
              </div>
            ) : txQuery.isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
              </div>
            ) : !txQuery.data?.transactions.length ? (
              <p className="text-xs text-[#7589A6] p-4 text-center">
                No transactions found for this wallet yet.
              </p>
            ) : (
              txQuery.data.transactions.map((tx) => {
                const isSelected = activeReceipt?.hash === tx.hash;
                return (
                  <button
                    key={tx.hash}
                    type="button"
                    onClick={() => setSelectedTx(tx)}
                    className={`w-full text-left rounded-xl border p-3 transition-all ${
                      isSelected
                        ? "border-[#60A5FA]/60 bg-[#60A5FA]/10"
                        : "border-[rgba(148,163,184,0.12)] bg-[#070F1F] hover:border-[#60A5FA]/30"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-white font-semibold">
                        {shortenHash(tx.hash, 5)}
                      </span>
                      <Badge variant={tx.status === "success" ? "success" : tx.status === "failed" ? "error" : "default"}>
                        {tx.status}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[11px] text-[#7589A6] font-mono">
                      <span>{formatQms(tx.value, 4)} QMS</span>
                      <span>{tx.blockNumber ? `#${tx.blockNumber.toString()}` : "Pending"}</span>
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Right printable receipt card */}
        <Card className="xl:col-span-3 gradient-border">
          <CardHeader className="relative z-10 flex flex-row items-center justify-between">
            <div>
              <CardTitle>Verified On-Chain Receipt</CardTitle>
              <CardDescription>QMS Testnet · Chain ID {QMS_TESTNET_CHAIN_ID}</CardDescription>
            </div>
            {activeReceipt && (
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="secondary" onClick={() => handleCopy(activeReceipt.hash, buildReceiptText(activeReceipt))}>
                  {copiedId === activeReceipt.hash ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy
                </Button>
                <Button size="sm" variant="secondary" onClick={() => handleDownload(activeReceipt)}>
                  <Download className="h-3.5 w-3.5" />
                  Export
                </Button>
                <Button size="sm" variant="outline" onClick={() => window.print()}>
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="relative z-10">
            {!activeReceipt ? (
              <div className="rounded-xl bg-[#060D1B] border border-[rgba(148,163,184,0.12)] p-10 text-center text-xs text-[#7589A6]">
                Select a transaction or paste any QMS Testnet transaction hash to generate a shareable receipt.
              </div>
            ) : (
              <div className="rounded-2xl bg-[#060D1B] border border-[rgba(148,163,184,0.16)] p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-dashed border-[rgba(148,163,184,0.2)] pb-4">
                  <div>
                    <div className="text-[11px] uppercase tracking-widest text-[#7589A6]">Amount</div>
                    <div className="text-2xl font-bold font-mono text-quantum-gradient">
                      {formatQms(activeReceipt.value, 6)} QMS
                    </div>
                  </div>
                  <Badge variant={activeReceipt.status === "success" ? "success" : activeReceipt.status === "failed" ? "error" : "warning"}>
                    {activeReceipt.status}
                  </Badge>
                </div>

                <div className="space-y-2.5 text-xs">
                  {[
                    ["Transaction Hash", activeReceipt.hash],
                    ["From", activeReceipt.from],
                    ["To", activeReceipt.to ?? "Contract Creation"],
                    ["Block Height", activeReceipt.blockNumber ? `#${activeReceipt.blockNumber.toString()}` : "Pending"],
                    ["Timestamp", formatTimestamp(activeReceipt.timestamp)],
                    ["Gas Price", formatGwei(activeReceipt.gasPrice)],
                    ["Gas Used", activeReceipt.gasUsed?.toLocaleString() ?? "Pending"],
                    ["Finality Status", activeReceipt.finalityStatus],
                  ].map(([k, v]) => (
                    <div key={k} className="flex flex-col sm:flex-row sm:justify-between gap-1">
                      <span className="text-[#7589A6]">{k}</span>
                      <span className="font-mono text-white break-all sm:text-right">{v}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-dashed border-[rgba(148,163,184,0.2)] flex items-center justify-between text-[11px]">
                  <span className="text-[#7589A6]">
                    Source: {shortenAddress(activeReceipt.from, 4)} · {activeReceipt.source}
                  </span>
                  <a
                    href={getExplorerTxUrl(activeReceipt.hash)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#60A5FA] hover:underline inline-flex items-center gap-1"
                  >
                    Verify on QMSScan <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  RefreshCw,
  ExternalLink,
  ArrowUpRight,
  ArrowDownLeft,
  AlertCircle,
  Wallet,
} from "lucide-react";
import { useQmsWallet } from "@/hooks/use-qms";
import { useAppStore } from "@/stores/app-store";
import { fetchAddressTransactions } from "@/lib/blockchain/explorer";
import type { ExplorerTransaction } from "@/types";
import { getExplorerAddressUrl, getExplorerTxUrl } from "@/lib/blockchain/qms-chain";
import { formatQms, formatTimestamp, shortenAddress, shortenHash } from "@/lib/utils";
import { ConnectWalletButton } from "@/components/wallet/wallet-controls";
import { Button } from "@/components/ui/button";
import { TokenIcon } from "@/components/ui/asset-icons";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Skeleton } from "@/components/ui/primitives";

export default function TransactionsPage() {
  const wallet = useQmsWallet();
  const recordedTxs = useAppStore((s) => s.recordedTxs);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "in" | "out" | "failed">("all");

  const txQuery = useQuery({
    queryKey: ["wallet-transactions", wallet.address],
    queryFn: () => fetchAddressTransactions(wallet.address!),
    enabled: Boolean(wallet.address),
    staleTime: 15_000,
  });

  const filtered = useMemo(() => {
    const myAddr = wallet.address?.toLowerCase();
    const localItems: ExplorerTransaction[] = myAddr
      ? recordedTxs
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
          }))
      : [];

    const apiItems = txQuery.data?.transactions ?? [];
    const seen = new Set<string>();
    const items: ExplorerTransaction[] = [];
    for (const tx of [...apiItems, ...localItems]) {
      const key = tx.hash.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      items.push(tx);
    }
    items.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));

    const q = query.trim().toLowerCase();
    return items.filter((tx) => {
      const isOut = tx.from.toLowerCase() === myAddr;
      if (filter === "in" && isOut) return false;
      if (filter === "out" && !isOut) return false;
      if (filter === "failed" && tx.status !== "failed") return false;
      if (!q) return true;
      return (
        tx.hash.toLowerCase().includes(q) ||
        tx.from.toLowerCase().includes(q) ||
        (tx.to?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [txQuery.data?.transactions, recordedTxs, query, filter, wallet.address]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.03em] text-white flex items-center gap-2.5">
            <TokenIcon symbol="QMS" size={26} />
            Transactions
          </h1>
          <p className="text-sm text-[#9FB2CC] mt-1">
            Real on-chain history queried from QMSScan (Blockscout-compatible API).
          </p>
        </div>
        {wallet.isConnected && (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={txQuery.isFetching}
              onClick={() => txQuery.refetch()}
            >
              <RefreshCw className={`h-4 w-4 ${txQuery.isFetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <a
              href={getExplorerAddressUrl(wallet.address!)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="outline" size="sm">
                QMSScan <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </a>
          </div>
        )}
      </div>

      {!wallet.isConnected ? (
        <Card className="p-10 text-center space-y-4">
          <Wallet className="h-10 w-10 text-[#60A5FA] mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">Connect Your Wallet</h2>
            <p className="text-xs text-[#9FB2CC]">
              Historical transactions are never fabricated. Connect your wallet to query QMSScan.
            </p>
          </div>
          <div className="flex justify-center">
            <ConnectWalletButton />
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle>Activity for {shortenAddress(wallet.address, 6)}</CardTitle>
                <CardDescription>
                  Source: {txQuery.data?.source ?? "QMSScan API"}
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "in", "out", "failed"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                      filter === f
                        ? "bg-[#60A5FA]/15 text-[#60A5FA] border border-[#60A5FA]/35"
                        : "bg-[#070F1F] text-[#9FB2CC] border border-[rgba(148,163,184,0.14)] hover:text-white"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative">
              <Search className="h-4 w-4 text-[#7589A6] absolute left-3.5 top-3" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by tx hash or address…"
                className="pl-10 font-mono text-xs"
              />
            </div>
          </CardHeader>

          <CardContent>
            {txQuery.isLoading ? (
              <div className="space-y-2.5">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : !txQuery.data?.available && filtered.length === 0 ? (
              <div className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-4 flex items-start gap-3 text-xs">
                <AlertCircle className="h-5 w-5 text-[#F59E0B] shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p className="font-semibold text-white">QMSScan API Unavailable</p>
                  <p className="text-[#FDE68A]/90">{txQuery.data?.message}</p>
                  <a
                    href={getExplorerAddressUrl(wallet.address!)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#60A5FA] hover:underline"
                  >
                    View transactions directly on QMSScan <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-xl bg-[#070F1F] border border-[rgba(148,163,184,0.12)] p-8 text-center text-xs text-[#9FB2CC]">
                No matching transactions found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[rgba(148,163,184,0.12)] text-[#7589A6]">
                      <th className="py-2.5 pr-3 font-medium">Type</th>
                      <th className="py-2.5 px-3 font-medium">Tx Hash</th>
                      <th className="py-2.5 px-3 font-medium">From / To</th>
                      <th className="py-2.5 px-3 font-medium">Value</th>
                      <th className="py-2.5 px-3 font-medium">Status</th>
                      <th className="py-2.5 px-3 font-medium hidden md:table-cell">Time</th>
                      <th className="py-2.5 pl-3 font-medium text-right">Explorer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(148,163,184,0.08)]">
                    {filtered.map((tx) => {
                      const isOut = tx.from.toLowerCase() === wallet.address?.toLowerCase();
                      return (
                        <tr key={tx.hash} className="hover:bg-[#13223D]/40 transition-colors">
                          <td className="py-3 pr-3">
                            <span className="inline-flex items-center gap-1.5 font-medium text-white">
                              {isOut ? (
                                <ArrowUpRight className="h-3.5 w-3.5 text-[#6366F1]" />
                              ) : (
                                <ArrowDownLeft className="h-3.5 w-3.5 text-[#10B981]" />
                              )}
                              {isOut ? "OUT" : "IN"}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono">
                            <Link
                              href={`/explorer/tx/${tx.hash}`}
                              className="text-[#60A5FA] hover:underline"
                            >
                              {shortenHash(tx.hash, 5)}
                            </Link>
                          </td>
                          <td className="py-3 px-3 font-mono text-[#9FB2CC]">
                            <div>{shortenAddress(tx.from, 4)}</div>
                            <div className="text-[#7589A6]">
                              → {tx.to ? shortenAddress(tx.to, 4) : "Contract Create"}
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono font-semibold text-white whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              <TokenIcon symbol="QMS" size={14} />
                              {formatQms(tx.value, 5)} QMS
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <Badge
                              variant={
                                tx.status === "success"
                                  ? "success"
                                  : tx.status === "failed"
                                    ? "error"
                                    : tx.status === "pending"
                                      ? "warning"
                                      : "default"
                              }
                            >
                              {tx.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-3 text-[#7589A6] hidden md:table-cell whitespace-nowrap">
                            {formatTimestamp(tx.timestamp)}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <a
                              href={getExplorerTxUrl(tx.hash)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#60A5FA] hover:underline"
                            >
                              Scan <ExternalLink className="h-3 w-3" />
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

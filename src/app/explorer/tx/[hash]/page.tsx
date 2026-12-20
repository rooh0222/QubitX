"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, AlertCircle } from "lucide-react";
import { fetchTransactionDetail } from "@/lib/blockchain/explorer";
import { getExplorerTxUrl } from "@/lib/blockchain/qms-chain";
import { useAppStore } from "@/stores/app-store";
import { formatGwei, formatQms, formatTimestamp, shortenHash } from "@/lib/utils";
import { Badge, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/components/ui/primitives";

export default function TxDetailPage() {
  const params = useParams<{ hash: string }>();
  const hash = params?.hash ?? "";
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);

  const query = useQuery({
    queryKey: ["tx-detail", hash, customRpcUrl],
    queryFn: () => fetchTransactionDetail(hash, customRpcUrl || undefined),
    enabled: Boolean(hash),
  });

  const tx = query.data?.tx;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/explorer"
          className="inline-flex items-center gap-1.5 text-xs text-[#A5B4C5] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Explorer
        </Link>
        {tx && (
          <a
            href={getExplorerTxUrl(tx.hash)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-[#00D4AA] hover:underline"
          >
            View on QMSScan <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      <h1 className="text-2xl font-bold tracking-tight text-white">
        Transaction {shortenHash(hash, 8)}
      </h1>

      {query.isLoading ? (
        <Skeleton className="h-72 w-full rounded-2xl" />
      ) : query.data?.error || !tx ? (
        <Card className="p-6 flex items-start gap-3 text-xs text-[#FDE68A]">
          <AlertCircle className="h-5 w-5 text-[#F59E0B] shrink-0" />
          <div>{query.data?.error ?? "Transaction not found."}</div>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Transaction Receipt &amp; Details</CardTitle>
            <div className="flex gap-2">
              <Badge
                variant={
                  tx.status === "success"
                    ? "success"
                    : tx.status === "failed"
                      ? "error"
                      : "warning"
                }
              >
                {tx.status}
              </Badge>
              <Badge
                variant={
                  tx.finalityStatus === "finalized"
                    ? "emerald"
                    : "default"
                }
              >
                {tx.finalityStatus}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-[rgba(148,163,184,0.08)] text-xs">
            {[
              ["Transaction Hash", tx.hash],
              ["Block", tx.blockNumber !== null ? `#${tx.blockNumber.toString()}` : "Pending"],
              ["Timestamp", formatTimestamp(tx.timestamp)],
              ["From", tx.from],
              ["To", tx.to ?? "Contract Creation"],
              ["Value", `${formatQms(tx.value, 18)} QMS`],
              ["Gas Used / Limit", `${tx.gasUsed?.toLocaleString() ?? "Pending"} / ${tx.gas?.toLocaleString() ?? "—"}`],
              ["Gas Price", formatGwei(tx.gasPrice)],
              ["Nonce", tx.nonce !== null ? String(tx.nonce) : "—"],
              ["Method / Input", tx.method ?? "—"],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-2.5">
                <span className="text-[#718096]">{label}</span>
                <span className="sm:col-span-2 font-mono text-white break-all">{value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

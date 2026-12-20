"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, AlertCircle } from "lucide-react";
import { fetchBlockDetail } from "@/lib/blockchain/explorer";
import { getExplorerBlockUrl } from "@/lib/blockchain/qms-chain";
import { useAppStore } from "@/stores/app-store";
import { formatQms, formatTimestamp, shortenAddress, shortenHash } from "@/lib/utils";
import { Badge, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/components/ui/primitives";

export default function BlockDetailPage() {
  const params = useParams<{ id: string }>();
  const blockId = params?.id ?? "";
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);

  const query = useQuery({
    queryKey: ["block-detail", blockId, customRpcUrl],
    queryFn: () => fetchBlockDetail(blockId, customRpcUrl || undefined),
    enabled: Boolean(blockId),
  });

  const block = query.data?.block;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/explorer"
          className="inline-flex items-center gap-1.5 text-xs text-[#A5B4C5] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Explorer
        </Link>
        {block && (
          <a
            href={getExplorerBlockUrl(block.number)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-[#00D4AA] hover:underline"
          >
            View on QMSScan <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      <h1 className="text-2xl font-bold tracking-tight text-white">
        Block {block ? `#${block.number.toLocaleString()}` : blockId}
      </h1>

      {query.isLoading ? (
        <Skeleton className="h-80 w-full rounded-2xl" />
      ) : query.data?.error || !block ? (
        <Card className="p-6 flex items-start gap-3 text-xs text-[#FDE68A]">
          <AlertCircle className="h-5 w-5 text-[#F59E0B] shrink-0" />
          <div>{query.data?.error ?? "Block not found."}</div>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Block Details</CardTitle>
              <Badge
                variant={
                  block.finalityStatus === "finalized"
                    ? "success"
                    : block.finalityStatus === "unfinalized"
                      ? "warning"
                      : "default"
                }
              >
                {block.finalityStatus}
              </Badge>
            </CardHeader>
            <CardContent className="divide-y divide-[rgba(148,163,184,0.08)] text-xs">
              {[
                ["Block Height", `#${block.number.toString()}`],
                ["Timestamp", formatTimestamp(block.timestamp)],
                ["Block Hash", block.hash ?? "Unavailable"],
                ["Parent Hash", block.parentHash ?? "Unavailable"],
                ["Transactions", String(block.transactionCount)],
                ["Gas Used / Limit", `${block.gasUsed.toLocaleString()} / ${block.gasLimit.toLocaleString()}`],
                ["Miner / Proposer", block.miner ?? "Unavailable"],
                ["Block Reward", block.reward ?? "Unavailable via RPC (see QMSScan)"],
                ["PoUW Useful-Work Metadata", block.usefulWorkInfo ?? "Not exposed by standard JSON-RPC"],
                ["Data Source", block.source],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-2.5">
                  <span className="text-[#718096]">{label}</span>
                  <span className="sm:col-span-2 font-mono text-white break-all">{value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Included Transactions ({block.transactions?.length ?? 0})</CardTitle>
            </CardHeader>
            <CardContent>
              {!block.transactions?.length ? (
                <p className="text-xs text-[#718096]">No transactions in this block.</p>
              ) : (
                <div className="divide-y divide-[rgba(148,163,184,0.08)] text-xs font-mono">
                  {block.transactions.map((tx) => (
                    <div key={tx.hash} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <Link href={`/explorer/tx/${tx.hash}`} className="text-[#00D4AA] hover:underline">
                        {shortenHash(tx.hash, 8)}
                      </Link>
                      <span className="text-[#A5B4C5]">
                        {shortenAddress(tx.from, 4)} → {tx.to ? shortenAddress(tx.to, 4) : "Contract"}
                      </span>
                      <span className="text-white">{formatQms(tx.value, 5)} QMS</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

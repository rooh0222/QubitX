"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  Info,
} from "lucide-react";
import { useQmsNetworkHealth } from "@/hooks/use-qms";
import { fetchLatestBlocks } from "@/lib/blockchain/explorer";
import { QMS_OFFICIAL_ENDPOINTS, getExplorerBlockUrl } from "@/lib/blockchain/qms-chain";
import { useAppStore } from "@/stores/app-store";
import { formatGwei, formatRelativeTime, shortenHash } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { QmsNetworkIcon } from "@/components/ui/asset-icons";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Skeleton } from "@/components/ui/primitives";

export default function ExplorerPage() {
  const router = useRouter();
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);
  const network = useQmsNetworkHealth();
  const [search, setSearch] = useState("");
  const [searchErr, setSearchErr] = useState<string | null>(null);

  const blocksQuery = useQuery({
    queryKey: ["explorer-blocks", customRpcUrl],
    queryFn: () => fetchLatestBlocks(12, customRpcUrl || undefined),
    refetchInterval: 15_000,
    staleTime: 8_000,
  });

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchErr(null);
    const val = search.trim();
    if (!val) return;
    if (/^\d+$/.test(val)) {
      router.push(`/explorer/block/${val}`);
    } else if (/^0x[a-fA-F0-9]{64}$/.test(val)) {
      router.push(`/explorer/tx/${val}`);
    } else if (/^0x[a-fA-F0-9]{40}$/.test(val)) {
      router.push(`/explorer/address/${val}`);
    } else {
      setSearchErr("Enter a block number, 66-character tx hash, or 42-character address.");
    }
  };

  const net = network.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.03em] text-white flex items-center gap-2.5">
            <QmsNetworkIcon size={26} />
            QMS Block &amp; Finality Explorer
          </h1>
          <p className="text-sm text-[#9FB2CC] mt-1">
            Live JSON-RPC data verified against Chain ID 19480, with honest finality indicators.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              network.refetch();
              blocksQuery.refetch();
            }}
            disabled={blocksQuery.isFetching}
          >
            <RefreshCw className={`h-4 w-4 ${blocksQuery.isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <a
            href={QMS_OFFICIAL_ENDPOINTS.explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button size="sm" variant="outline">
              QMSScan <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </a>
        </div>
      </div>

      {/* Search bar */}
      <form onSubmit={handleLookup} className="space-y-1.5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#7589A6] absolute left-3.5 top-3" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by block number, transaction hash (0x…), or address (0x…)"
              className="pl-10 font-mono text-xs"
            />
          </div>
          <Button type="submit">Lookup</Button>
        </div>
        {searchErr && <p className="text-xs text-[#FCA5A5]">{searchErr}</p>}
      </form>

      {/* Network Stats Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <div className="text-[11px] text-[#7589A6]">Latest Block</div>
          <div className="font-mono text-xl font-bold text-white mt-1">
            {net?.blockNumber !== null && net?.blockNumber !== undefined
              ? `#${net.blockNumber.toLocaleString()}`
              : network.isLoading
                ? "…"
                : "Unavailable"}
          </div>
        </Card>
        <Card className="p-4 border-[#60A5FA]/35 bg-gradient-to-br from-[#0E2044]/90 to-[#081226]/90">
          <div className="text-[11px] text-[#93C5FD]">Finalized Head</div>
          <div className="font-mono text-xl font-bold text-[#60A5FA] mt-1">
            {blocksQuery.data?.finalizedHead !== null && blocksQuery.data?.finalizedHead !== undefined
              ? `#${blocksQuery.data.finalizedHead.toLocaleString()}`
              : "Not Exposed"}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-[#7589A6]">Gas Price</div>
          <div className="font-mono text-xl font-bold text-white mt-1">
            {formatGwei(net?.gasPrice)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-[#7589A6]">RPC Latency</div>
          <div className="font-mono text-xl font-bold text-white mt-1">
            {net?.latencyMs !== null && net?.latencyMs !== undefined
              ? `${net.latencyMs} ms`
              : "—"}
          </div>
        </Card>
      </div>

      {/* Honesty notice */}
      <div className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#070F1F] p-3.5 flex items-start gap-2.5 text-xs text-[#9FB2CC]">
        <Info className="h-4 w-4 text-[#60A5FA] shrink-0 mt-0.5" />
        <span>
          Standard EVM JSON-RPC does not expose QMS-specific ML-DSA-44/Ed25519 signature payloads or PoUW useful-work proofs. Unavailable fields are labeled honestly; inspect full protocol metadata on{" "}
          <a
            href={QMS_OFFICIAL_ENDPOINTS.explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#60A5FA] hover:underline"
          >
            testnet.qmsscan.io
          </a>
          .
        </span>
      </div>

      {/* Latest Blocks Table */}
      <Card>
        <CardHeader>
          <CardTitle>Latest Blocks</CardTitle>
          <CardDescription>
            Fetched directly from {net?.rpcUrl ?? QMS_OFFICIAL_ENDPOINTS.rpcUrl}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {blocksQuery.isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : blocksQuery.data?.error ? (
            <div className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-4 flex items-start gap-3 text-xs">
              <AlertCircle className="h-5 w-5 text-[#F59E0B] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-white">Unable to load blocks from RPC</p>
                <p className="text-[#FDE68A]/90">{blocksQuery.data.error}</p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[rgba(148,163,184,0.12)] text-[#7589A6]">
                    <th className="py-2.5 pr-3 font-medium">Block</th>
                    <th className="py-2.5 px-3 font-medium">Hash</th>
                    <th className="py-2.5 px-3 font-medium">Txs</th>
                    <th className="py-2.5 px-3 font-medium">Gas Used</th>
                    <th className="py-2.5 px-3 font-medium">Finality</th>
                    <th className="py-2.5 px-3 font-medium hidden md:table-cell">Age</th>
                    <th className="py-2.5 pl-3 font-medium text-right">External</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(148,163,184,0.08)]">
                  {blocksQuery.data?.blocks.map((b) => (
                    <tr key={b.number.toString()} className="hover:bg-[#13223D]/40 transition-colors">
                      <td className="py-3 pr-3 font-mono font-semibold">
                        <Link
                          href={`/explorer/block/${b.number.toString()}`}
                          className="text-[#60A5FA] hover:underline"
                        >
                          #{b.number.toString()}
                        </Link>
                      </td>
                      <td className="py-3 px-3 font-mono text-[#9FB2CC]">
                        {shortenHash(b.hash, 6)}
                      </td>
                      <td className="py-3 px-3 font-mono text-white">
                        {b.transactionCount}
                      </td>
                      <td className="py-3 px-3 font-mono text-[#9FB2CC]">
                        {b.gasUsed.toLocaleString()}
                      </td>
                      <td className="py-3 px-3">
                        <Badge
                          variant={
                            b.finalityStatus === "finalized"
                              ? "success"
                              : b.finalityStatus === "unfinalized"
                                ? "warning"
                                : "default"
                          }
                        >
                          {b.finalityStatus}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-[#7589A6] hidden md:table-cell">
                        {formatRelativeTime(b.timestamp)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <a
                          href={getExplorerBlockUrl(b.number)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#60A5FA] hover:underline"
                        >
                          Scan <ExternalLink className="h-3 w-3" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

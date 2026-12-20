"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, AlertCircle } from "lucide-react";
import { isAddress, type Address } from "viem";
import { getQmsPublicClient } from "@/lib/blockchain/client";
import { fetchAddressTransactions } from "@/lib/blockchain/explorer";
import { getExplorerAddressUrl, getExplorerTxUrl } from "@/lib/blockchain/qms-chain";
import { useAppStore } from "@/stores/app-store";
import { formatQms, shortenAddress, shortenHash } from "@/lib/utils";
import { Badge, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/components/ui/primitives";

export default function AddressDetailPage() {
  const params = useParams<{ address: string }>();
  const addr = params?.address ?? "";
  const valid = isAddress(addr, { strict: false });
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);

  const balQuery = useQuery({
    queryKey: ["addr-balance", addr, customRpcUrl],
    queryFn: async () => {
      const client = getQmsPublicClient(customRpcUrl || undefined);
      return client.getBalance({ address: addr as Address });
    },
    enabled: valid,
  });

  const txQuery = useQuery({
    queryKey: ["addr-txs", addr],
    queryFn: () => fetchAddressTransactions(addr as Address),
    enabled: valid,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/explorer"
          className="inline-flex items-center gap-1.5 text-xs text-[#A5B4C5] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Explorer
        </Link>
        {valid && (
          <a
            href={getExplorerAddressUrl(addr)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-[#00D4AA] hover:underline"
          >
            View on QMSScan <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {!valid ? (
        <Card className="p-6 flex items-center gap-3 text-xs text-[#FCA5A5]">
          <AlertCircle className="h-5 w-5" />
          Invalid EVM address format.
        </Card>
      ) : (
        <>
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold font-mono text-white break-all">
              {shortenAddress(addr, 10)}
            </h1>
            <p className="font-mono text-xs text-[#718096] break-all">{addr}</p>
          </div>

          <Card className="p-5">
            <div className="text-xs text-[#A5B4C5]">Native QMS Balance</div>
            <div className="font-mono text-2xl font-bold text-white mt-1">
              {balQuery.isLoading ? (
                <Skeleton className="h-8 w-32" />
              ) : balQuery.isError ? (
                "Unavailable"
              ) : (
                `${formatQms(balQuery.data, 6)} QMS`
              )}
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              {txQuery.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : !txQuery.data?.available ? (
                <p className="text-xs text-[#FDE68A]">{txQuery.data?.message}</p>
              ) : txQuery.data.transactions.length === 0 ? (
                <p className="text-xs text-[#718096]">No transactions returned by QMSScan.</p>
              ) : (
                <div className="divide-y divide-[rgba(148,163,184,0.08)] text-xs font-mono">
                  {txQuery.data.transactions.map((tx) => (
                    <div key={tx.hash} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <Link href={`/explorer/tx/${tx.hash}`} className="text-[#00D4AA] hover:underline">
                        {shortenHash(tx.hash, 6)}
                      </Link>
                      <Badge variant={tx.status === "success" ? "success" : tx.status === "failed" ? "error" : "default"}>
                        {tx.status}
                      </Badge>
                      <span className="text-white">{formatQms(tx.value, 5)} QMS</span>
                      <a
                        href={getExplorerTxUrl(tx.hash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#A5B4C5] hover:text-[#00D4AA]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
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

"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PieChart, Wallet, AlertCircle, ShieldCheck, ExternalLink, Repeat } from "lucide-react";
import { useQmsWallet } from "@/hooks/use-qms";
import { fetchAddressTokenBalances } from "@/lib/blockchain/explorer";
import { QMS_TESTNET_CHAIN_ID, getExplorerAddressUrl } from "@/lib/blockchain/qms-chain";
import { formatQms, shortenAddress } from "@/lib/utils";
import { ConnectWalletButton } from "@/components/wallet/wallet-controls";
import { Button } from "@/components/ui/button";
import { TokenIcon } from "@/components/ui/asset-icons";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from "@/components/ui/primitives";

export default function PortfolioPage() {
  const wallet = useQmsWallet();

  const tokenQuery = useQuery({
    queryKey: ["portfolio-erc20", wallet.address],
    queryFn: () => fetchAddressTokenBalances(wallet.address!),
    enabled: Boolean(wallet.address),
    staleTime: 20_000,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Portfolio</h1>
          <p className="text-sm text-[#A5B4C5]">
            Live native QMS &amp; ERC-20 token holdings indexed from QMS Testnet (Chain ID {QMS_TESTNET_CHAIN_ID}).
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <Badge>Price Oracle Not Configured</Badge>
          <Link href="/swap">
            <Button size="sm" variant="secondary">
              <Repeat className="h-3.5 w-3.5" /> Swap Tokens
            </Button>
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#101722] p-4 flex items-start gap-3 text-xs text-[#A5B4C5]">
        <AlertCircle className="h-4 w-4 text-[#00D4AA] shrink-0 mt-0.5" />
        <span>
          Market fiat values and 24h performance charts are honestly marked unavailable because no verified QMS pricing oracle is configured. Token quantities below are real on-chain balances.
        </span>
      </div>

      {!wallet.isConnected ? (
        <Card className="p-10 text-center space-y-4">
          <Wallet className="h-10 w-10 text-[#00D4AA] mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">Connect Your Wallet</h2>
            <p className="text-xs text-[#A5B4C5]">
              Connect a wallet to load native QMS and ERC-20 balances.
            </p>
          </div>
          <div className="flex justify-center">
            <ConnectWalletButton />
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-4 w-4 text-[#00D4AA]" />
                Asset Breakdown
              </CardTitle>
              <CardDescription>Verified native QMS + ERC-20 balances from QMSScan</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[rgba(148,163,184,0.12)] text-[#718096]">
                      <th className="py-2.5 pr-3 font-medium">Asset</th>
                      <th className="py-2.5 px-3 font-medium">Contract</th>
                      <th className="py-2.5 px-3 font-medium text-right">Balance</th>
                      <th className="py-2.5 pl-3 font-medium text-right">Market Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(148,163,184,0.08)]">
                    <tr>
                      <td className="py-4 pr-3">
                        <div className="flex items-center gap-2.5">
                          <TokenIcon symbol="QMS" size={32} />
                          <div>
                            <div className="font-semibold text-white">QMS</div>
                            <div className="text-[11px] text-[#718096]">Native Gas Token</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-3">
                        <Badge variant="emerald">Native</Badge>
                      </td>
                      <td className="py-4 px-3 text-right font-mono font-semibold text-white">
                        {wallet.balanceLoading ? (
                          <Skeleton className="h-4 w-20 ml-auto" />
                        ) : (
                          `${formatQms(wallet.balanceWei, 6)} QMS`
                        )}
                      </td>
                      <td className="py-4 pl-3 text-right text-[#718096]">Unavailable</td>
                    </tr>

                    {tokenQuery.isLoading ? (
                      <tr>
                        <td colSpan={4} className="py-4">
                          <Skeleton className="h-10 w-full" />
                        </td>
                      </tr>
                    ) : (
                      tokenQuery.data?.tokens.map((t) => (
                        <tr key={t.address}>
                          <td className="py-3.5 pr-3">
                            <div className="flex items-center gap-2.5">
                              <TokenIcon symbol={t.symbol} size={28} />
                              <div>
                                <div className="font-semibold text-white">{t.symbol}</div>
                                <div className="text-[11px] text-[#718096]">{t.name}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 font-mono">
                            <a
                              href={getExplorerAddressUrl(t.address)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#00D4AA] hover:underline inline-flex items-center gap-1"
                            >
                              {shortenAddress(t.address, 4)} <ExternalLink className="h-3 w-3" />
                            </a>
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono font-semibold text-white">
                            {t.formatted} {t.symbol}
                          </td>
                          <td className="py-3.5 pl-3 text-right text-[#718096]">Unavailable</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                Valuation Policy
              </CardTitle>
              <CardDescription>Data integrity commitment</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs text-[#A5B4C5] leading-relaxed">
              <div className="rounded-xl bg-[#101722] border border-[rgba(148,163,184,0.12)] p-3 flex justify-between">
                <span>Total Fiat Value</span>
                <span className="text-[#718096]">Unavailable</span>
              </div>
              <div className="rounded-xl bg-[#101722] border border-[rgba(148,163,184,0.12)] p-3 flex justify-between">
                <span>ERC-20 Tokens Found</span>
                <span className="font-mono text-white">{tokenQuery.data?.tokens.length ?? "—"}</span>
              </div>
              <p className="pt-1">
                QMS Testnet tokens are free test assets with no monetary value.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

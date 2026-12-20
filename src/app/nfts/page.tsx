"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Image as ImageIcon, ExternalLink, Wallet, Sparkles } from "lucide-react";
import { useQmsWallet } from "@/hooks/use-qms";
import { fetchAddressNfts, fetchTopNftCollections } from "@/lib/blockchain/explorer";
import { getExplorerAddressUrl } from "@/lib/blockchain/qms-chain";
import { shortenAddress } from "@/lib/utils";
import { ConnectWalletButton } from "@/components/wallet/wallet-controls";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from "@/components/ui/primitives";

export default function NftsPage() {
  const wallet = useQmsWallet();

  const nftQuery = useQuery({
    queryKey: ["wallet-nfts", wallet.address],
    queryFn: () => fetchAddressNfts(wallet.address!),
    enabled: Boolean(wallet.address),
  });

  const collectionsQuery = useQuery({
    queryKey: ["top-nft-collections"],
    queryFn: fetchTopNftCollections,
    staleTime: 60_000,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <ImageIcon className="h-6 w-6 text-[#00D4AA]" />
            NFT Hub
          </h1>
          <p className="text-sm text-[#A5B4C5]">
            Live ERC-721 collectibles fetched from QMSScan on QMS Testnet.
          </p>
        </div>
        <Badge variant="emerald">Live QMSScan v2</Badge>
      </div>

      {/* User's Owned NFTs */}
      <Card>
        <CardHeader>
          <CardTitle>Your Collectibles</CardTitle>
          <CardDescription>
            {wallet.address ? `ERC-721 holdings for ${shortenAddress(wallet.address, 6)}` : "Connect your wallet to load your NFTs."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!wallet.isConnected ? (
            <div className="p-8 text-center space-y-3">
              <Wallet className="h-9 w-9 text-[#00D4AA] mx-auto" />
              <p className="text-xs text-[#A5B4C5]">Connect MetaMask or Rabby to view your ERC-721 NFTs.</p>
              <div className="flex justify-center">
                <ConnectWalletButton />
              </div>
            </div>
          ) : nftQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-48 w-full rounded-xl" />)}
            </div>
          ) : !nftQuery.data?.available ? (
            <p className="text-xs text-[#FDE68A]">QMSScan NFT API is temporarily unavailable.</p>
          ) : nftQuery.data.nfts.length === 0 ? (
            <div className="rounded-xl bg-[#101722] border border-[rgba(148,163,184,0.12)] p-8 text-center text-xs text-[#A5B4C5]">
              No ERC-721 NFTs held by this address on QMS Testnet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {nftQuery.data.nfts.map((nft) => (
                <div
                  key={`${nft.tokenAddress}-${nft.tokenId}`}
                  className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#101722] overflow-hidden"
                >
                  <div className="aspect-square bg-[#0D131D] flex items-center justify-center overflow-hidden">
                    {nft.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={nft.imageUrl} alt={nft.name ?? `${nft.collectionName} #${nft.tokenId}`} className="w-full h-full object-cover" />
                    ) : (
                      <Sparkles className="h-8 w-8 text-[#00D4AA]/50" />
                    )}
                  </div>
                  <div className="p-3 space-y-1 text-xs">
                    <div className="font-semibold text-white truncate">{nft.name ?? `${nft.collectionName} #${nft.tokenId}`}</div>
                    <div className="flex items-center justify-between text-[11px] text-[#718096]">
                      <span>{nft.symbol}</span>
                      <a
                        href={getExplorerAddressUrl(nft.tokenAddress)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#00D4AA] hover:underline inline-flex items-center gap-0.5"
                      >
                        Scan <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active QMS Testnet Collections */}
      <Card>
        <CardHeader>
          <CardTitle>Active QMS Testnet Collections</CardTitle>
          <CardDescription>Live ERC-721 collections indexed by QMSScan.</CardDescription>
        </CardHeader>
        <CardContent>
          {collectionsQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
            </div>
          ) : !collectionsQuery.data?.available ? (
            <p className="text-xs text-[#718096]">Collection index unavailable.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {collectionsQuery.data.collections.map((c) => (
                <a
                  key={c.address}
                  href={getExplorerAddressUrl(c.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#101722] p-4 hover:border-[#00D4AA]/40 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{c.name}</div>
                    <div className="text-[11px] text-[#718096] font-mono">
                      {c.symbol} · {c.holdersCount ?? "—"} holders
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 text-[#00D4AA] shrink-0" />
                </a>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

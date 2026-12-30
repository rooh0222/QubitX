"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Wallet,
  Copy,
  Check,
  RefreshCw,
  Send,
  Download,
  ExternalLink,
  PlusCircle,
  ShieldAlert,
} from "lucide-react";
import { useQmsWallet } from "@/hooks/use-qms";
import {
  QMS_OFFICIAL_ENDPOINTS,
  QMS_TESTNET_CHAIN_ID,
  getExplorerAddressUrl,
} from "@/lib/blockchain/qms-chain";
import { formatQms } from "@/lib/utils";
import { ConnectWalletButton } from "@/components/wallet/wallet-controls";
import { Button } from "@/components/ui/button";
import { QmsNetworkIcon, TokenIcon, WalletLogoIcon } from "@/components/ui/asset-icons";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

export default function WalletPage() {
  const wallet = useQmsWallet();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!wallet.address) return;
    await navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Wallet</h1>
          <p className="text-sm text-[#9FB2CC]">
            Manage your connected QMS Testnet account, balances, and network registration.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={wallet.isSwitching}
            onClick={() => wallet.addQmsNetwork()}
          >
            <PlusCircle className="h-4 w-4" />
            Add QMS Testnet
          </Button>
          {wallet.isConnected && (
            <Button
              variant="secondary"
              size="sm"
              disabled={wallet.balanceLoading}
              onClick={() => wallet.refetchBalance()}
            >
              <RefreshCw className={`h-4 w-4 ${wallet.balanceLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          )}
        </div>
      </div>

      {!wallet.isConnected ? (
        <Card className="p-10 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#60A5FA]/12 text-[#60A5FA]">
            <Wallet className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-semibold text-white">Connect an EVM Wallet</h2>
            <p className="text-xs text-[#9FB2CC] leading-relaxed">
              Connect MetaMask, Rabby, or any EIP-1193/EIP-6963 browser wallet. QubitX never asks for your seed phrase or private keys.
            </p>
          </div>
          <div className="flex justify-center pt-1">
            <ConnectWalletButton />
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2 gradient-border p-6">
            <div className="relative z-10 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant={wallet.isWrongNetwork ? "warning" : "emerald"}>
                    <QmsNetworkIcon size={13} />
                    {wallet.isWrongNetwork
                      ? `Wrong Network (${wallet.activeChainId})`
                      : `QMS Testnet (${QMS_TESTNET_CHAIN_ID})`}
                  </Badge>
                  <Badge>
                    <WalletLogoIcon name={wallet.connectorName} size={13} />
                    {wallet.connectorName ?? "Injected Wallet"}
                  </Badge>
                </div>
                {wallet.balanceUpdatedAt && (
                  <span className="text-[11px] text-[#7589A6]">
                    Updated {new Date(wallet.balanceUpdatedAt).toLocaleTimeString()}
                  </span>
                )}
              </div>

              <div>
                <p className="text-xs text-[#9FB2CC]">Native Balance</p>
                <div className="flex items-center gap-3 text-3xl sm:text-4xl font-bold font-mono text-white mt-1.5">
                  <TokenIcon symbol="QMS" size={34} />
                  <span>
                    {formatQms(wallet.balanceWei, 6)}{" "}
                    <span className="text-lg font-sans font-semibold text-[#60A5FA]">QMS</span>
                  </span>
                </div>
                {wallet.balanceError && (
                  <p className="text-xs text-[#FCA5A5] mt-1">{wallet.balanceError}</p>
                )}
                <p className="text-xs text-[#7589A6] mt-1">
                  Fiat value unavailable (no verified price oracle configured).
                </p>
              </div>

              <div className="rounded-xl bg-[#060D1B] border border-[rgba(148,163,184,0.12)] p-3.5">
                <div className="text-[11px] text-[#7589A6] mb-1">Full Wallet Address</div>
                <div className="flex items-center justify-between gap-3">
                  <code className="font-mono text-xs sm:text-sm text-white break-all">
                    {wallet.address}
                  </code>
                  <Button size="sm" variant="secondary" onClick={handleCopy} className="shrink-0">
                    {copied ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link href="/send">
                  <Button>
                    <Send className="h-4 w-4" />
                    Send QMS
                  </Button>
                </Link>
                <Link href="/receive">
                  <Button variant="secondary">
                    <Download className="h-4 w-4" />
                    Receive QR
                  </Button>
                </Link>
                <a
                  href={getExplorerAddressUrl(wallet.address!)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline">
                    View on QMSScan
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
                <a
                  href={QMS_OFFICIAL_ENDPOINTS.faucetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="ghost">
                    Testnet Faucet
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#F59E0B]" />
                Account Security Note
              </CardTitle>
              <CardDescription>Signature layer transparency</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-[#9FB2CC] leading-relaxed">
              <p>
                Your connected EVM wallet signs user transactions using classical{" "}
                <strong className="text-white">secp256k1 ECDSA</strong>.
              </p>
              <p>
                While QMS Testnet protects block finality with hybrid{" "}
                <strong className="text-[#60A5FA]">ML-DSA-44 + Ed25519</strong>, ordinary EOA accounts are <strong className="text-[#FDE68A]">not yet post-quantum resistant</strong>.
              </p>
              <Link href="/security" className="inline-block text-[#60A5FA] font-medium hover:underline">
                Explore Quantum Security Center →
              </Link>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

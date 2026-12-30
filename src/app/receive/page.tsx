"use client";

import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Check, Share2, Download, Wallet, ExternalLink } from "lucide-react";
import { useQmsWallet } from "@/hooks/use-qms";
import { QMS_OFFICIAL_ENDPOINTS, QMS_TESTNET_CHAIN_ID } from "@/lib/blockchain/qms-chain";
import { ConnectWalletButton } from "@/components/wallet/wallet-controls";
import { Button } from "@/components/ui/button";
import { QmsNetworkIcon, TokenIcon } from "@/components/ui/asset-icons";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

export default function ReceivePage() {
  const wallet = useQmsWallet();
  const [copied, setCopied] = useState(false);
  const [sharedMsg, setSharedMsg] = useState<string | null>(null);

  const handleCopy = async () => {
    if (!wallet.address) return;
    await navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    if (!wallet.address) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "My QMS Testnet Address",
          text: wallet.address,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
    setSharedMsg("Address copied to clipboard.");
    setTimeout(() => setSharedMsg(null), 2000);
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
          <TokenIcon symbol="QMS" size={26} />
          Receive QMS
        </h1>
        <p className="text-sm text-[#9FB2CC] mt-1">
          Scan or copy your address to receive native QMS on QMS Testnet (Chain ID {QMS_TESTNET_CHAIN_ID}).
        </p>
      </div>

      {!wallet.isConnected || !wallet.address ? (
        <Card className="p-10 text-center space-y-4">
          <Wallet className="h-10 w-10 text-[#60A5FA] mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">Connect Your Wallet</h2>
            <p className="text-xs text-[#9FB2CC]">
              Connect a wallet to display its QR code and receiving address.
            </p>
          </div>
          <div className="flex justify-center">
            <ConnectWalletButton />
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader className="items-center text-center">
            <Badge variant="emerald">
              <QmsNetworkIcon size={13} />
              QMS Testnet Only · Chain ID {QMS_TESTNET_CHAIN_ID}
            </Badge>
            <CardTitle className="mt-2">Your Receiving Address</CardTitle>
            <CardDescription>
              Only send QMS Testnet assets to this address. Never send mainnet funds to a testnet address unless you control it.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-5">
            <div className="rounded-2xl bg-white p-4 shadow-[0_10px_28px_-10px_rgba(37,99,235,0.65)]">
              <QRCodeSVG
                value={wallet.address}
                size={196}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#050A14"
              />
            </div>

            <div className="w-full rounded-xl bg-[#060D1B] border border-[rgba(148,163,184,0.14)] p-3.5 text-center">
              <code className="font-mono text-xs sm:text-sm text-white break-all select-all">
                {wallet.address}
              </code>
            </div>

            <div className="flex flex-wrap gap-2.5 w-full">
              <Button onClick={handleCopy} className="flex-1">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied!" : "Copy Address"}
              </Button>
              <Button variant="secondary" onClick={handleShare} className="flex-1">
                <Share2 className="h-4 w-4" />
                Share
              </Button>
            </div>

            {sharedMsg && (
              <p className="text-xs text-[#10B981]">{sharedMsg}</p>
            )}

            <div className="w-full rounded-xl bg-[#070F1F] border border-[rgba(148,163,184,0.12)] p-3.5 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#9FB2CC]">
                <Download className="h-4 w-4 text-[#60A5FA]" />
                <span>Need testnet QMS tokens?</span>
              </div>
              <a
                href={QMS_OFFICIAL_ENDPOINTS.faucetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#60A5FA] font-medium hover:underline inline-flex items-center gap-1"
              >
                Open Faucet <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

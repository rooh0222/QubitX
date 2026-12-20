"use client";

import React, { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Wallet,
  Copy,
  Check,
  LogOut,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  PlusCircle,
  X,
  ChevronDown,
} from "lucide-react";
import { useQmsWallet } from "@/hooks/use-qms";
import {
  QMS_OFFICIAL_ENDPOINTS,
  QMS_TESTNET_CHAIN_ID,
  getExplorerAddressUrl,
} from "@/lib/blockchain/qms-chain";
import { formatQms, shortenAddress } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";

export function ConnectWalletButton({ compact = false }: { compact?: boolean }) {
  const wallet = useQmsWallet();
  const [modalOpen, setModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleCopy = async () => {
    if (!wallet.address) return;
    await navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleConnect = async (connectorId: string) => {
    setLocalError(null);
    const connector = wallet.connectors.find((c) => c.id === connectorId) ?? wallet.connectors[0];
    if (!connector) {
      setLocalError("No compatible EVM wallet extension detected. Install MetaMask or Rabby.");
      return;
    }
    try {
      await wallet.connectAsync({ connector });
      setModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Connection request rejected.";
      setLocalError(msg.slice(0, 180));
    }
  };

  if (!wallet.mounted) {
    return (
      <div className="h-9 w-32 rounded-xl bg-[#151C27] border border-[rgba(148,163,184,0.14)] animate-pulse" />
    );
  }

  if (wallet.isConnected && wallet.address) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setAccountMenuOpen((o) => !o)}
          className="inline-flex items-center gap-2 rounded-xl border border-[rgba(148,163,184,0.2)] bg-[#151C27] px-3 py-2 text-xs font-medium text-white hover:border-[#00D4AA]/50 transition-colors"
          aria-expanded={accountMenuOpen}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              wallet.isWrongNetwork ? "bg-[#F59E0B] animate-pulse" : "bg-[#00D4AA]"
            }`}
          />
          <span className="font-mono">{shortenAddress(wallet.address, compact ? 3 : 4)}</span>
          {!compact && (
            <span className="hidden sm:inline text-[#A5B4C5] border-l border-[rgba(148,163,184,0.16)] pl-2">
              {wallet.isWrongNetwork ? "Wrong Net" : `${formatQms(wallet.balanceWei, 3)} QMS`}
            </span>
          )}
          <ChevronDown className="h-3.5 w-3.5 text-[#718096]" />
        </button>

        {accountMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setAccountMenuOpen(false)}
            />
            <div className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-[rgba(148,163,184,0.18)] bg-[#151C27] p-4 shadow-panel">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Badge variant={wallet.isWrongNetwork ? "warning" : "emerald"}>
                    {wallet.isWrongNetwork
                      ? `Chain ${wallet.activeChainId}`
                      : "QMS Testnet"}
                  </Badge>
                </div>
                <span className="text-[11px] text-[#718096]">
                  {wallet.connectorName ?? "Injected"}
                </span>
              </div>

              <div className="rounded-xl bg-[#0D131D] border border-[rgba(148,163,184,0.12)] p-3 mb-3">
                <div className="text-[11px] text-[#718096]">Connected Address</div>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="font-mono text-xs text-white truncate">
                    {shortenAddress(wallet.address, 6)}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="text-[#A5B4C5] hover:text-[#00D4AA] transition-colors"
                    aria-label="Copy address"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <div className="mt-2 pt-2 border-t border-[rgba(148,163,184,0.1)] flex items-baseline justify-between">
                  <span className="text-[11px] text-[#718096]">Balance</span>
                  <span className="font-mono text-sm font-semibold text-white">
                    {formatQms(wallet.balanceWei, 6)} QMS
                  </span>
                </div>
              </div>

              {wallet.isWrongNetwork && (
                <div className="mb-3 space-y-1.5">
                  <Button
                    size="sm"
                    className="w-full"
                    disabled={wallet.isSwitching}
                    onClick={() => wallet.switchToQms()}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${wallet.isSwitching ? "animate-spin" : ""}`} />
                    Switch to QMS Testnet
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="w-full"
                    disabled={wallet.isSwitching}
                    onClick={() => wallet.addQmsNetwork()}
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    Add QMS Testnet
                  </Button>
                </div>
              )}

              <div className="space-y-1">
                <a
                  href={getExplorerAddressUrl(wallet.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs text-[#A5B4C5] hover:bg-[#1B2633] hover:text-white transition-colors"
                >
                  <span>View on QMSScan</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    wallet.disconnect();
                    setAccountMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs text-[#FCA5A5] hover:bg-[#EF4444]/10 transition-colors"
                >
                  <span>Disconnect Wallet</span>
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  const hasDetectedWallets = wallet.connectors.length > 0;

  return (
    <Dialog.Root open={modalOpen} onOpenChange={setModalOpen}>
      <Dialog.Trigger asChild>
        <Button size={compact ? "sm" : "md"}>
          <Wallet className="h-4 w-4" />
          <span>Connect{compact ? "" : " Wallet"}</span>
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[rgba(148,163,184,0.18)] bg-[#151C27] p-6 shadow-panel focus:outline-none">
          <div className="flex items-start justify-between mb-4">
            <div>
              <Dialog.Title className="text-lg font-semibold text-white">
                Connect Wallet
              </Dialog.Title>
              <Dialog.Description className="text-xs text-[#A5B4C5] mt-1">
                Connect an EVM wallet to interact with QMS Testnet (Chain ID {QMS_TESTNET_CHAIN_ID}).
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-lg p-1.5 text-[#718096] hover:bg-[#1B2633] hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="space-y-2.5">
            {wallet.connectors.map((connector) => (
              <button
                key={connector.uid}
                type="button"
                disabled={wallet.isConnecting}
                onClick={() => handleConnect(connector.id)}
                className="flex w-full items-center justify-between rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#101722] px-4 py-3.5 text-left hover:border-[#00D4AA]/50 hover:bg-[#1B2633] transition-all disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#00D4AA]/12 text-[#00D4AA]">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">{connector.name}</div>
                    <div className="text-[11px] text-[#718096]">
                      EIP-1193 / EIP-6963 injected wallet
                    </div>
                  </div>
                </div>
                <span className="text-xs font-medium text-[#00D4AA]">Connect</span>
              </button>
            ))}

            {!hasDetectedWallets && (
              <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-4 text-xs text-[#FDE68A]">
                No injected EVM wallet extension was detected in this browser. Install{" "}
                <a
                  href="https://metamask.io"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-white"
                >
                  MetaMask
                </a>{" "}
                or{" "}
                <a
                  href="https://rabby.io"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-white"
                >
                  Rabby
                </a>{" "}
                to sign transactions. Read-only explorer and Quantum Lab features remain available without a wallet.
              </div>
            )}
          </div>

          {localError && (
            <div className="mt-3 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]">
              {localError}
            </div>
          )}

          <div className="mt-5 rounded-xl bg-[#0D131D] border border-[rgba(148,163,184,0.12)] p-3 text-[11px] text-[#A5B4C5] space-y-1">
            <div className="flex items-center justify-between">
              <span>Network</span>
              <span className="text-white font-medium">QMS Testnet (19480 / 0x4c18)</span>
            </div>
            <div className="flex items-center justify-between">
              <span>RPC</span>
              <span className="font-mono text-[#00D4AA] truncate max-w-[210px]">
                {QMS_OFFICIAL_ENDPOINTS.rpcUrl}
              </span>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-[#718096] leading-relaxed">
            QubitX never requests seed phrases or private keys. All signing happens directly inside your wallet extension.
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function WrongNetworkBanner() {
  const wallet = useQmsWallet();
  if (!wallet.mounted || !wallet.isWrongNetwork) return null;

  return (
    <div
      role="alert"
      className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-[#F59E0B] shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-white">
            Wrong Network Detected (Chain ID {wallet.activeChainId})
          </p>
          <p className="text-xs text-[#FDE68A]/90 mt-0.5">
            QubitX operates strictly on QMS Testnet (Chain ID {QMS_TESTNET_CHAIN_ID} / 0x4c18). Blockchain transactions are disabled until you switch.
          </p>
          {wallet.networkActionError && (
            <p className="text-xs text-[#FCA5A5] mt-1">{wallet.networkActionError}</p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 shrink-0">
        <Button
          size="sm"
          variant="secondary"
          disabled={wallet.isSwitching}
          onClick={() => wallet.addQmsNetwork()}
        >
          <PlusCircle className="h-3.5 w-3.5" />
          Add QMS Testnet
        </Button>
        <Button
          size="sm"
          disabled={wallet.isSwitching}
          onClick={() => wallet.switchToQms()}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${wallet.isSwitching ? "animate-spin" : ""}`} />
          Switch Network
        </Button>
      </div>
    </div>
  );
}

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
  ArrowRight,
  Info,
} from "lucide-react";
import { useQmsWallet } from "@/hooks/use-qms";
import {
  QMS_OFFICIAL_ENDPOINTS,
  QMS_TESTNET_CHAIN_ID,
  getExplorerAddressUrl,
} from "@/lib/blockchain/qms-chain";
import { cn, formatQms, shortenAddress } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  QmsNetworkIcon,
  SUPPORTED_WALLET_BRANDS,
  TokenIcon,
  WalletLogoIcon,
} from "@/components/ui/asset-icons";

export function ConnectWalletButton({
  compact = false,
  variant = "default",
}: {
  compact?: boolean;
  variant?: "default" | "hero-light" | "nav-dark" | "nav-light";
}) {
  const wallet = useQmsWallet();
  const [modalOpen, setModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showBrowserPicker, setShowBrowserPicker] = useState(false);
  const [showWcSetup, setShowWcSetup] = useState(false);

  const injectedConnectors = wallet.connectors.filter(
    (c) => !c.id.toLowerCase().includes("walletconnect")
  );
  const walletConnectConnector = wallet.connectors.find((c) =>
    c.id.toLowerCase().includes("walletconnect")
  );
  const hasBrowserWallet = injectedConnectors.length > 0;

  const handleCopy = async () => {
    if (!wallet.address) return;
    await navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const connectWithConnector = async (connectorId?: string) => {
    setLocalError(null);
    const connector =
      (connectorId
        ? wallet.connectors.find((c) => c.id === connectorId || c.uid === connectorId)
        : injectedConnectors[0]) ?? wallet.connectors[0];
    if (!connector) {
      setLocalError(
        "No compatible browser wallet detected. Install MetaMask or Rabby, then try again."
      );
      return;
    }
    try {
      await wallet.connectAsync({ connector });
      setModalOpen(false);
      setShowBrowserPicker(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Connection request rejected.";
      setLocalError(msg.slice(0, 180));
    }
  };

  const handleBrowserWalletClick = async () => {
    setShowWcSetup(false);
    setLocalError(null);
    if (!hasBrowserWallet) {
      setLocalError(
        "No browser wallet extension was detected. Install MetaMask or Rabby to connect."
      );
      return;
    }
    if (injectedConnectors.length === 1) {
      await connectWithConnector(injectedConnectors[0].uid);
      return;
    }
    setShowBrowserPicker((prev) => !prev);
  };

  const handleWalletConnectClick = async () => {
    setShowBrowserPicker(false);
    setLocalError(null);
    if (walletConnectConnector) {
      await connectWithConnector(walletConnectConnector.uid);
      return;
    }
    setShowWcSetup((prev) => !prev);
  };

  if (!wallet.mounted) {
    return (
      <div
        className={cn(
          "h-9 w-28 animate-pulse",
          variant === "nav-light"
            ? "bg-[#E2E8F0] rounded-none"
            : variant === "nav-dark"
              ? "bg-white/10 rounded-none"
              : "bg-[#0B1528] border border-[rgba(148,163,184,0.14)] rounded-xl"
        )}
      />
    );
  }

  const triggerClass =
    variant === "nav-dark"
      ? "inline-flex items-center justify-center gap-2 h-full px-5 text-xs sm:text-[13px] font-semibold bg-white text-[#070B14] hover:bg-[#E8F0FF] transition-colors whitespace-nowrap"
      : variant === "nav-light"
        ? "inline-flex items-center justify-center gap-2 h-full px-5 text-xs sm:text-[13px] font-semibold bg-[#0B1220] text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
        : variant === "hero-light"
          ? "inline-flex items-center justify-center gap-2 h-11 px-6 rounded-md text-sm font-semibold bg-white text-[#070B14] hover:bg-[#DBEAFE] transition-colors shadow-[0_8px_24px_-6px_rgba(59,130,246,0.5)]"
          : undefined;

  if (wallet.isConnected && wallet.address) {
    return (
      <div className="relative flex items-center h-full">
        <button
          type="button"
          onClick={() => setAccountMenuOpen((o) => !o)}
          className={cn(
            "inline-flex items-center gap-2 px-3.5 text-xs font-medium transition-colors whitespace-nowrap",
            variant === "nav-dark"
              ? "h-full bg-white text-[#070B14] hover:bg-[#EFF6FF]"
              : variant === "nav-light"
                ? "h-full bg-[#0B1220] text-white hover:bg-[#1E3A8A]"
                : "py-2 rounded-xl border border-[rgba(96,165,250,0.28)] bg-[#0F172A] text-white hover:border-[#3B82F6]/60"
          )}
          aria-expanded={accountMenuOpen}
        >
          <WalletLogoIcon name={wallet.connectorName} size={18} />
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full shrink-0",
              wallet.isWrongNetwork ? "bg-[#F59E0B] animate-pulse" : "bg-[#10B981]"
            )}
          />
          <span className="font-mono">{shortenAddress(wallet.address, compact ? 3 : 4)}</span>
          {!compact && (
            <span
              className={cn(
                "hidden sm:inline-flex items-center gap-1.5 border-l pl-2 font-mono",
                variant === "nav-dark"
                  ? "border-black/15 text-[#1E3A8A]"
                  : "border-white/15 text-[#BFDBFE]"
              )}
            >
              <TokenIcon symbol="QMS" size={14} />
              {wallet.isWrongNetwork ? "Wrong Net" : `${formatQms(wallet.balanceWei, 3)}`}
            </span>
          )}
          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
        </button>

        {accountMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setAccountMenuOpen(false)}
            />
            <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-72 rounded-2xl border border-[#BFDBFE]/60 bg-white p-4 text-[#0B1220] shadow-[0_24px_64px_-12px_rgba(15,23,42,0.38)]">
              <div className="flex items-center justify-between mb-3">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border",
                    wallet.isWrongNetwork
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  )}
                >
                  <QmsNetworkIcon size={14} />
                  {wallet.isWrongNetwork
                    ? `Chain ${wallet.activeChainId}`
                    : "QMS Testnet"}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B] font-medium">
                  <WalletLogoIcon name={wallet.connectorName} size={14} />
                  {wallet.connectorName ?? "Injected"}
                </span>
              </div>

              <div className="rounded-xl bg-[#F4F7FC] border border-[#E2E8F0] p-3 mb-3">
                <div className="text-[11px] text-[#64748B]">Connected Address</div>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="font-mono text-xs font-semibold text-[#0B1220] truncate">
                    {shortenAddress(wallet.address, 6)}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="text-[#475569] hover:text-[#2563EB] transition-colors"
                    aria-label="Copy address"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                <div className="mt-2 pt-2 border-t border-[#E2E8F0] flex items-center justify-between">
                  <span className="text-[11px] text-[#64748B]">Balance</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#0B1220]">
                    <TokenIcon symbol="QMS" size={16} />
                    {formatQms(wallet.balanceWei, 6)} QMS
                  </span>
                </div>
              </div>

              {wallet.isWrongNetwork && (
                <div className="mb-3 space-y-1.5">
                  <button
                    type="button"
                    disabled={wallet.isSwitching}
                    onClick={() => wallet.switchToQms()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${wallet.isSwitching ? "animate-spin" : ""}`} />
                    Switch to QMS Testnet
                  </button>
                  <button
                    type="button"
                    disabled={wallet.isSwitching}
                    onClick={() => wallet.addQmsNetwork()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0B1220] hover:bg-[#F8FAFC] transition-colors disabled:opacity-50"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    Add QMS Testnet
                  </button>
                </div>
              )}

              <div className="space-y-1">
                <a
                  href={getExplorerAddressUrl(wallet.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0B1220] transition-colors"
                >
                  <span>View on QMSScan</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#64748B]" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    wallet.disconnect();
                    setAccountMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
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

  return (
    <Dialog.Root
      open={modalOpen}
      onOpenChange={(open) => {
        setModalOpen(open);
        if (!open) {
          setLocalError(null);
          setShowBrowserPicker(false);
          setShowWcSetup(false);
        }
      }}
    >
      <Dialog.Trigger asChild>
        {triggerClass ? (
          <button type="button" className={triggerClass}>
            <span>Connect{compact ? "" : " Wallet"}</span>
          </button>
        ) : (
          <Button size={compact ? "sm" : "md"}>
            <Wallet className="h-4 w-4" />
            <span>Connect{compact ? "" : " Wallet"}</span>
          </Button>
        )}
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#050B18]/65 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-[28px] border border-[#DCE7F5] bg-white p-7 text-[#0B1220] shadow-[0_32px_90px_-16px_rgba(3,7,18,0.52)] focus:outline-none">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <Dialog.Title className="text-[24px] font-bold tracking-[-0.03em] text-[#0B1220] leading-tight">
                Connect a wallet
              </Dialog.Title>
              <Dialog.Description className="text-[13.5px] leading-relaxed text-[#475569]">
                Pick how you want to connect. You&apos;ll approve it in your wallet.{" "}
                <span className="inline-flex flex-wrap items-center gap-1.5 mt-0.5 align-middle">
                  <span>Active network:</span>
                  <QmsNetworkIcon size={17} />
                  <span className="inline-block h-2 w-2 rounded-full bg-[#22C55E]" />
                  <strong className="font-semibold text-[#0B1220]">QMS Testnet</strong>
                  <span className="text-[#475569]">(Chain ID {QMS_TESTNET_CHAIN_ID}).</span>
                </span>
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:bg-[#EFF6FF] hover:text-[#0B1220] transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          {/* Primary Connection Options */}
          <div className="mt-6 space-y-3">
            {/* Option 1: Browser Wallet */}
            <button
              type="button"
              disabled={wallet.isConnecting}
              onClick={handleBrowserWalletClick}
              className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-[#DCE6F2] bg-white px-4 py-4 text-left transition-all hover:border-[#93C5FD] hover:bg-[#F8FBFF] hover:shadow-[0_8px_24px_-12px_rgba(37,99,235,0.22)] disabled:opacity-60"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F1F5F9] text-[#0F172A]">
                  <Wallet className="h-5 w-5" strokeWidth={1.9} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-bold text-[#0B1220]">
                      Browser wallet
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                        hasBrowserWallet
                          ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                          : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                      )}
                    >
                      {hasBrowserWallet ? "Detected" : "Not detected"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                    Use the wallet installed in this browser
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2563EB]" />
            </button>

            {/* Expanded multi-wallet picker when >1 EIP-6963 browser wallets are installed */}
            {showBrowserPicker && injectedConnectors.length > 1 && (
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-2 space-y-1">
                {injectedConnectors.map((connector) => (
                  <button
                    key={connector.uid}
                    type="button"
                    disabled={wallet.isConnecting}
                    onClick={() => connectWithConnector(connector.uid)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-white hover:shadow-sm transition-all"
                  >
                    <span className="flex items-center gap-2.5">
                      <WalletLogoIcon name={connector.name} size={26} />
                      <span className="text-sm font-semibold text-[#0B1220]">
                        {connector.name}
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-[#2563EB]">
                      Connect
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Option 2: WalletConnect */}
            <button
              type="button"
              disabled={wallet.isConnecting}
              onClick={handleWalletConnectClick}
              className="group flex w-full items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[#7DD3FC] bg-[#F8FDFF] px-4 py-4 text-left transition-all hover:border-[#38BDF8] hover:bg-[#F0F9FF] hover:shadow-[0_10px_28px_-12px_rgba(14,165,233,0.3)] disabled:opacity-60"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <WalletLogoIcon
                  id="walletconnect"
                  size={48}
                  rounded="rounded-2xl"
                  className="shadow-sm"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-bold text-[#0B1220]">
                      WalletConnect
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                        walletConnectConnector
                          ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                          : "border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]"
                      )}
                    >
                      {walletConnectConnector ? "Ready" : "Setup needed"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-[#64748B]">
                    Scan a QR code with MetaMask Mobile, Trust, Rainbow or any phone wallet
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#334155] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0284C7]" />
            </button>

            {showWcSetup && !walletConnectConnector && (
              <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-3 text-xs leading-relaxed text-[#0C4A6E] flex items-start gap-2">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#0284C7]" />
                <span>
                  Mobile QR pairing requires a Reown/WalletConnect Project ID. Add{" "}
                  <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] border border-[#BAE6FD]">
                    NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID
                  </code>{" "}
                  in your environment to enable WalletConnect, or use <strong>Browser wallet</strong> above.
                </span>
              </div>
            )}
          </div>

          {localError && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {localError}
            </div>
          )}

          {/* Divider + Works with wallet strip */}
          <div className="mt-6 border-t border-[#E6EDF5] pt-5">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <span className="text-[12.5px] font-medium text-[#64748B] mr-1">
                Works with
              </span>
              <div className="flex items-center gap-2">
                {SUPPORTED_WALLET_BRANDS.map((w) => (
                  <span
                    key={w.id}
                    className="inline-flex rounded-full ring-1 ring-[#E2E8F0] shadow-[0_2px_6px_rgba(15,23,42,0.08)] transition-transform hover:-translate-y-0.5"
                    title={w.name}
                  >
                    <WalletLogoIcon id={w.id} size={28} />
                  </span>
                ))}
              </div>
            </div>

            <p className="mt-4 text-center text-[12.5px] leading-relaxed text-[#64748B]">
              New to wallets? Install{" "}
              <a
                href="https://metamask.io"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0B1220] underline underline-offset-2 hover:text-[#2563EB]"
              >
                MetaMask
              </a>
              , then come back and pick the first option.
            </p>
          </div>

          {/* Subtle RPC verification footer */}
          <div className="sr-only">
            RPC {QMS_OFFICIAL_ENDPOINTS.rpcUrl}
          </div>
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

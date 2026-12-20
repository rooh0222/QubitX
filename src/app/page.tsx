"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Sparkles,
  Send,
  ArrowLeftRight,
  History,
  Wallet as WalletIcon,
  Users,
  ShieldCheck,
  Atom,
  Boxes,
  ArrowRight,
  ChevronRight,
  Lock,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { useQmsNetworkHealth, useQmsWallet } from "@/hooks/use-qms";
import { QMS_SWAP_TOKENS, fetchQwapQuote } from "@/lib/blockchain/qwap";
import { QMS_OFFICIAL_ENDPOINTS } from "@/lib/blockchain/qms-chain";
import { useAppStore } from "@/stores/app-store";
import { formatQms, shortenAddress } from "@/lib/utils";
import { QubitXCrest } from "@/components/ui/qubitx-crest";
import { FaqSection } from "@/components/ui/faq-section";
import { Button } from "@/components/ui/button";
import { Badge, Card, Skeleton } from "@/components/ui/primitives";

const PILLARS = [
  {
    icon: Lock,
    title: "Non-custodial by design",
    desc: "Every transfer and swap is signed directly inside MetaMask or Rabby. QubitX never requests seed phrases or private keys.",
  },
  {
    icon: CheckCircle2,
    title: "Verified contracts only",
    desc: "Swaps execute against QwapRouter verified on QMSScan with real getAmountsOut quotes, slippage limits, and receipt checks.",
  },
  {
    icon: ShieldCheck,
    title: "Honest security posture",
    desc: "Clear separation between QMS protocol finality (ML-DSA-44 + Ed25519) and classical user wallet signing (secp256k1). No fake scores.",
  },
];

const CORE_FEATURES = [
  {
    title: "Qubit AI Commands",
    desc: "Type in English, Hinglish, or Hindi to send QMS, run live swaps, check coin prices (BTC, ETH, SOL…), or view balances.",
    icon: Sparkles,
    href: "/ai",
    tag: "Core",
  },
  {
    title: "Send QMS",
    desc: "Direct native transfers with address validation, gas estimates, saved contacts, and on-chain receipt confirmation.",
    icon: Send,
    href: "/send",
    tag: "Live",
  },
  {
    title: "Swap",
    desc: "Live QMS, WQMS, USDC, USDT, WETH & WBTC swaps routed through verified QwapRouter with custom slippage.",
    icon: ArrowLeftRight,
    href: "/swap",
    tag: "QwapRouter",
  },
  {
    title: "Transaction History",
    desc: "Your wallet's real QMSScan activity merged with submitted QubitX transactions so nothing disappears on refresh.",
    icon: History,
    href: "/transactions",
    tag: "Persistent",
  },
  {
    title: "Wallet & Portfolio",
    desc: "Live native QMS and indexed ERC-20 token holdings, Receive QR code, and one-click QMS Testnet network setup.",
    icon: WalletIcon,
    href: "/wallet",
    tag: "Live",
  },
  {
    title: "Contacts",
    desc: "Save verified EVM addresses under simple names once, then type “Send 0.1 QMS to Alice” right in Qubit AI.",
    icon: Users,
    href: "/contacts",
    tag: "Local",
  },
  {
    title: "Security Center",
    desc: "Understand how QMS hybrid finality works, why dual verification matters, and how Shor & Grover affect cryptography.",
    icon: ShieldCheck,
    href: "/security",
    tag: "Transparent",
  },
  {
    title: "Quantum Hub & Explorer",
    desc: "Browser-based state-vector circuit simulator, QUBO playground, and live QMS Testnet block & finality explorer.",
    icon: Atom,
    href: "/quantum",
    tag: "Live RPC",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Connect your wallet",
    desc: "Link MetaMask or Rabby to QMS Testnet (Chain ID 19480). Need test tokens? Grab free QMS from the official faucet.",
  },
  {
    num: "02",
    title: "Command or pick a tool",
    desc: "Open Qubit AI and type “send 0.02 qms to 0x…”, “swap 0.2 qms to usdc”, or “btc price” — or jump directly to any page.",
  },
  {
    num: "03",
    title: "Review & confirm on-chain",
    desc: "Check recipient, gas fee, or slippage inside the preview card, approve in your wallet, and verify the receipt on QMSScan.",
  },
];

export default function HomePage() {
  const wallet = useQmsWallet();
  const network = useQmsNetworkHealth();
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);

  const qmsUsdcQuote = useQuery({
    queryKey: ["hero-qms-usdc-rate", customRpcUrl],
    queryFn: () =>
      fetchQwapQuote(
        QMS_SWAP_TOKENS[0],
        QMS_SWAP_TOKENS[2],
        "1",
        customRpcUrl || undefined
      ),
    staleTime: 30_000,
    refetchInterval: 30_000,
  });

  const net = network.data;

  return (
    <div className="space-y-20 sm:space-y-24">
      {/* HERO SECTION */}
      <section className="relative pt-4 sm:pt-10 pb-2">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="emerald">QMS Testnet · 19480</Badge>
              {net?.online && net?.chainIdMatches ? (
                <Badge variant="success">RPC Verified Live</Badge>
              ) : network.isLoading ? (
                <Badge>Checking RPC…</Badge>
              ) : (
                <Badge variant="warning">RPC Unreachable</Badge>
              )}
            </div>

            <h1 className="text-4xl sm:text-6xl xl:text-[64px] font-extrabold tracking-[-0.03em] leading-[1.04]">
              <span className="text-white block">Your Wallet.</span>
              <span className="text-white block">Your Commands.</span>
              <span className="text-quantum-gradient block">Beyond Security.</span>
            </h1>

            <p className="max-w-xl text-base text-[#A5B4C5] leading-relaxed">
              A non-custodial wallet for <strong className="text-white">QMS Testnet</strong> built around real on-chain execution — send QMS, swap tokens on verified{" "}
              <strong className="text-white">QwapRouter</strong>, track live crypto prices, and inspect block finality from one focused interface.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/ai">
                <Button
                  size="lg"
                  className="h-12 px-7 rounded-full text-[15px] shadow-[0_0_28px_-4px_rgba(0,229,184,0.5)]"
                >
                  Launch QubitX
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#features">
                <Button
                  size="lg"
                  variant="secondary"
                  className="h-12 px-6 rounded-full text-[15px] bg-[#0F1724]/85 border-[rgba(148,163,184,0.22)] hover:border-[#00D4AA]/50"
                >
                  Features
                </Button>
              </a>
              <a
                href={QMS_OFFICIAL_ENDPOINTS.faucetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#00D4AA] transition-colors"
              >
                Get Test QMS <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </motion.div>

          <div className="lg:col-span-5 flex justify-center">
            <QubitXCrest />
          </div>
        </div>

        {/* Live Telemetry Strip */}
        <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Card className="p-4 glass-panel">
            <div className="text-[11px] text-[#7D8EA3]">Wallet Balance</div>
            <div className="mt-1 font-mono text-lg font-bold text-white truncate">
              {!wallet.mounted ? (
                <Skeleton className="h-6 w-24" />
              ) : wallet.isConnected ? (
                `${formatQms(wallet.balanceWei, 4)} QMS`
              ) : (
                "Not Connected"
              )}
            </div>
            <div className="text-[10px] text-[#7D8EA3] mt-0.5 truncate font-mono">
              {wallet.isConnected ? shortenAddress(wallet.address, 5) : "Connect wallet above"}
            </div>
          </Card>

          <Card className="p-4 glass-panel">
            <div className="text-[11px] text-[#7D8EA3]">Latest Block</div>
            <div className="mt-1 font-mono text-lg font-bold text-white">
              {network.isLoading ? (
                <Skeleton className="h-6 w-24" />
              ) : net?.blockNumber !== null && net?.blockNumber !== undefined ? (
                `#${net.blockNumber.toLocaleString()}`
              ) : (
                "Unavailable"
              )}
            </div>
            <div className="text-[10px] text-[#00D4AA] mt-0.5 font-mono">
              Finalized: {net?.finalizedBlockNumber !== null && net?.finalizedBlockNumber !== undefined ? `#${net.finalizedBlockNumber.toLocaleString()}` : "—"}
            </div>
          </Card>

          <Card className="p-4 glass-panel">
            <div className="text-[11px] text-[#7D8EA3]">QWAP Pool Rate</div>
            <div className="mt-1 font-mono text-lg font-bold text-[#00D4AA]">
              {qmsUsdcQuote.isLoading ? (
                <Skeleton className="h-6 w-24" />
              ) : qmsUsdcQuote.data ? (
                `${Number(qmsUsdcQuote.data.amountOutFormatted).toFixed(4)} USDC`
              ) : (
                "Unavailable"
              )}
            </div>
            <div className="text-[10px] text-[#7D8EA3] mt-0.5">
              1 QMS · Testnet pool
            </div>
          </Card>

          <Card className="p-4 glass-panel">
            <div className="text-[11px] text-[#7D8EA3]">Finality Layer</div>
            <div className="mt-1 text-sm font-bold text-white leading-6">
              ML-DSA-44 + Ed25519
            </div>
            <div className="text-[10px] text-[#FBBF24] mt-0.5">
              EOA signing: secp256k1
            </div>
          </Card>
        </div>
      </section>

      {/* PRACTICAL INTRO: WHY QUBITX */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {PILLARS.map((p) => {
          const Icon = p.icon;
          return (
            <Card key={p.title} className="p-6 bg-[#0E1623]/75 border-[rgba(148,163,184,0.12)] space-y-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00D4AA]/12 text-[#00D4AA]">
                <Icon className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold text-white">{p.title}</h2>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{p.desc}</p>
            </Card>
          );
        })}
      </section>

      {/* CORE FEATURES */}
      <section id="features" className="scroll-mt-24 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            What you can do right now
          </h2>
          <p className="text-sm text-[#94A3B8]">
            Every card below opens a working feature — no mock balances, no placeholder buttons.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CORE_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link key={feat.title} href={feat.href} className="block h-full">
                <div className="group h-full rounded-2xl border border-[rgba(148,163,184,0.14)] bg-[#0E1623]/85 p-5 transition-all duration-200 hover:border-[#00D4AA]/40 hover:bg-[#131F31] hover:-translate-y-0.5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00D4AA]/12 border border-[#00D4AA]/20 text-[#00D4AA]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge variant="emerald">{feat.tag}</Badge>
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-white">{feat.title}</h3>
                      <p className="text-xs text-[#94A3B8] leading-relaxed mt-1.5">
                        {feat.desc}
                      </p>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-[#00D4AA] opacity-80 group-hover:opacity-100">
                    Open <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            How it works
          </h2>
          <p className="text-sm text-[#94A3B8]">
            Three clear steps from connection to confirmed receipt.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <Card key={s.num} className="p-6 bg-[#0E1623]/85 border-[rgba(148,163,184,0.14)] space-y-3">
              <div className="font-mono text-2xl font-bold text-quantum-gradient">
                {s.num}
              </div>
              <h3 className="text-base font-semibold text-white">{s.title}</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{s.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <FaqSection />

      {/* BOTTOM CTA */}
      <section className="gradient-border p-10 sm:p-12 text-center">
        <div className="relative z-10 flex flex-col items-center space-y-4">
          <div className="h-14 w-24 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/qubitx-logo.png"
              alt="QubitX"
              className="h-full w-full object-contain drop-shadow-[0_0_16px_rgba(0,212,170,0.35)]"
            />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Ready to try QubitX?
          </h2>
          <p className="max-w-md text-sm text-[#94A3B8]">
            Open the command hub to send QMS, run live QWAP swaps, or check current BTC/ETH/SOL prices.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Link href="/ai">
              <Button size="lg" className="h-12 px-8 rounded-full shadow-[0_0_28px_-4px_rgba(0,229,184,0.45)]">
                Open Qubit AI
              </Button>
            </Link>
            <Link href="/explorer">
              <Button size="lg" variant="secondary" className="h-12 px-7 rounded-full">
                <Boxes className="h-4 w-4" />
                Live Explorer
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Boxes, ExternalLink } from "lucide-react";
import { useQmsNetworkHealth, useQmsWallet } from "@/hooks/use-qms";
import { QMS_SWAP_TOKENS, fetchQwapQuote } from "@/lib/blockchain/qwap";
import { QMS_OFFICIAL_ENDPOINTS } from "@/lib/blockchain/qms-chain";
import { useAppStore } from "@/stores/app-store";
import {
  QmsNetworkIcon,
  SUPPORTED_WALLET_BRANDS,
  TokenIcon,
  WalletLogoIcon,
} from "@/components/ui/asset-icons";
import { HeroIsometricStack } from "@/components/landing/hero-isometric";
import { IsometricFeaturesSection } from "@/components/landing/isometric-features";
import { TelemetryShowcase } from "@/components/landing/telemetry-showcase";
import { FaqSection } from "@/components/ui/faq-section";

const HOW_IT_WORKS = [
  {
    num: "01",
    title: "Connect your wallet",
    desc: "Link MetaMask, Rabby, Coinbase, Brave, or Trust Wallet to QMS Testnet (Chain ID 19480).",
  },
  {
    num: "02",
    title: "Command or pick a tool",
    desc: "Open Qubit AI and type “send 0.02 qms to 0x…”, “swap 1 qms to usdc”, or “btc price”.",
  },
  {
    num: "03",
    title: "Verify on-chain receipt",
    desc: "Review gas fee or slippage before signing, then inspect your confirmed receipt on QMSScan.",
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
  const netOnline = Boolean(net?.online && net?.chainIdMatches);
  const qmsRateFormatted = qmsUsdcQuote.data
    ? Number(qmsUsdcQuote.data.amountOutFormatted).toFixed(4)
    : null;

  return (
    <div className="w-full overflow-x-clip">
      {/* =================================================================
          SECTION 1: OBSIDIAN → ELECTRIC COBALT HERO (matches video frames 00–04)
          ================================================================= */}
      <section className="relative min-h-[92vh] w-full bg-sentry-hero text-white flex flex-col justify-between pt-20">
        {/* Soft drifting cobalt atmospheric glow + subtle diagonal grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-sentry-hero-glow opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hero-iso-grid opacity-30 [mask-image:radial-gradient(ellipse_75%_65%_at_65%_50%,black,transparent)]"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 flex flex-col justify-between px-6 sm:px-10 pt-10 sm:pt-14 pb-10">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              {/* Crisp sharp-edged micro badges */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="flex flex-wrap items-center gap-2.5"
              >
                <span className="inline-flex items-center gap-2 rounded-[3px] border border-white/25 bg-white/[0.06] px-2.5 py-1 font-mono text-[10.5px] font-semibold tracking-[0.12em] uppercase text-[#E2E8F0] backdrop-blur-sm">
                  <QmsNetworkIcon size={14} />
                  QMS Testnet · 19480
                </span>
                <span className="inline-flex items-center gap-2 rounded-[3px] border border-white/20 bg-black/25 px-2.5 py-1 font-mono text-[10.5px] font-semibold tracking-[0.12em] uppercase text-[#CBD5E1]">
                  <span>STATUS:</span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      netOnline
                        ? "bg-emerald-400 animate-pulse"
                        : network.isLoading
                          ? "bg-sky-300 animate-pulse"
                          : "bg-amber-400"
                    }`}
                  />
                  <span className="text-white">
                    {netOnline
                      ? "LIVE RPC"
                      : network.isLoading
                        ? "CHECKING"
                        : "UNREACHABLE"}
                  </span>
                </span>
              </motion.div>

              {/* Signature Video Blur-In Headline */}
              <motion.h1
                initial={{ opacity: 0, y: 18, filter: "blur(10px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                className="text-5xl sm:text-6xl xl:text-[72px] font-semibold tracking-[-0.04em] leading-[1.01]"
              >
                <span className="block text-[#B8C5D6]">Your Wallet.</span>
                <span className="block text-white">Beyond Security.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.18 }}
                className="max-w-lg text-[15px] sm:text-base text-[#CBD5E1] leading-relaxed"
              >
                Command-driven non-custodial wallet for{" "}
                <strong className="text-white">QMS Testnet</strong> — send QMS, swap verified tokens on{" "}
                <strong className="text-white">QwapRouter</strong>, track live crypto prices, and inspect hybrid finality in real time.
              </motion.p>

              {/* Signature Split CTA Button (mirrors "Get Early Access | →") */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.28 }}
                className="flex flex-wrap items-center gap-3 pt-2"
              >
                <Link
                  href="/ai"
                  className="group inline-flex items-stretch overflow-hidden rounded-[6px] shadow-[0_14px_34px_-10px_rgba(37,99,235,0.75)] transition-transform hover:-translate-y-0.5"
                >
                  <span className="inline-flex items-center px-6 h-12 bg-gradient-to-r from-[#DCEBFF] via-[#93C5FD] to-[#60A5FA] text-[14px] font-semibold text-[#0B1F4D]">
                    Launch QubitX
                  </span>
                  <span className="inline-flex items-center justify-center w-12 h-12 bg-[#1D4ED8] text-white group-hover:bg-[#1E40AF] transition-colors">
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>

                <a
                  href={QMS_OFFICIAL_ENDPOINTS.faucetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-12 px-4 rounded-[6px] border border-white/20 bg-white/[0.06] text-xs font-semibold text-white hover:bg-white/15 transition-colors backdrop-blur-sm"
                >
                  Get Test QMS
                  <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                </a>
              </motion.div>
            </div>

            {/* Right Animated 3D Isometric Stack */}
            <div className="lg:col-span-6">
              <HeroIsometricStack
                latestBlock={net?.blockNumber}
                qmsRate={qmsRateFormatted}
              />
            </div>
          </div>

          {/* Bottom-left Supported Wallets & Coin Logos Bar (mirrors Vercel / CURSOR / coinbase strip) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-10 pt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
          >
            <div className="space-y-2.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0F2A6B]/80">
                Supported Wallets &amp; Testnet Assets
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  {SUPPORTED_WALLET_BRANDS.slice(0, 6).map((w) => (
                    <span
                      key={w.id}
                      title={w.name}
                      className="inline-flex rounded-full ring-2 ring-white/80 shadow-md transition-transform hover:-translate-y-0.5"
                    >
                      <WalletLogoIcon id={w.id} size={28} />
                    </span>
                  ))}
                </div>
                <span className="hidden sm:inline-block h-5 w-px bg-[#0F2A6B]/25" />
                <div className="flex items-center gap-2">
                  {["QMS", "USDC", "USDT", "WETH", "WBTC"].map((sym) => (
                    <span
                      key={sym}
                      title={sym}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-bold text-[#0B1220] shadow-sm backdrop-blur-sm"
                    >
                      <TokenIcon symbol={sym} size={16} />
                      <span>{sym}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="font-mono text-[11px] font-semibold text-[#0F2A6B]/80">
              {qmsRateFormatted ? `1 QMS ≈ ${qmsRateFormatted} USDC` : "QMS Testnet · QwapRouter"}
            </div>
          </motion.div>
        </div>
      </section>

      {/* =================================================================
          SECTION 2: ICY SKY-BLUE → WHITE 4-COLUMN ISOMETRIC GRID
          ================================================================= */}
      <IsometricFeaturesSection />

      {/* =================================================================
          SECTION 3: LIVE TELEMETRY & WHITE BENTO SHOWCASE
          ================================================================= */}
      <TelemetryShowcase
        latestBlock={net?.blockNumber}
        finalizedBlock={net?.finalizedBlockNumber}
        netOnline={netOnline}
        qmsUsdcRate={qmsRateFormatted}
        walletConnected={wallet.mounted && wallet.isConnected}
        walletAddress={wallet.address}
        walletBalanceWei={wallet.balanceWei}
      />

      {/* =================================================================
          SECTION 4: HOW IT WORKS (Clean 3-column architectural band)
          ================================================================= */}
      <section className="bg-white text-[#0B1220] border-t border-[#DCE6F2]">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 py-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-12">
            <div>
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                Quick Start
              </span>
              <h2 className="mt-1 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0B1220]">
                How it works
              </h2>
            </div>
            <p className="text-sm text-[#64748B] max-w-md">
              Three clear steps from wallet connection to verified on-chain receipt.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border border-[#DCE6F2] rounded-2xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-[#DCE6F2]">
            {HOW_IT_WORKS.map((s) => (
              <div key={s.num} className="p-8 bg-[#FBFDFF] hover:bg-[#F4F8FF] transition-colors space-y-3">
                <div className="font-mono text-2xl font-bold text-[#2563EB]">{s.num}</div>
                <h3 className="text-base font-bold text-[#0B1220]">{s.title}</h3>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#64748B]">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 5: FAQ (Crisp light theme)
          ================================================================= */}
      <FaqSection />

      {/* =================================================================
          SECTION 6: FINAL OBSIDIAN-COBALT CTA BAND
          ================================================================= */}
      <section className="relative overflow-hidden bg-sentry-hero text-white">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 py-20 sm:py-24 text-center flex flex-col items-center space-y-5">
          <div className="inline-flex items-center gap-3 rounded-2xl border border-white/25 bg-white/10 px-4 py-2 backdrop-blur-md">
            <QmsNetworkIcon size={24} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/qubitx-logo.png"
              alt="QubitX"
              className="h-7 w-auto object-contain"
            />
          </div>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white">
            Ready to try QubitX?
          </h2>
          <p className="max-w-lg text-sm sm:text-base text-[#DBEAFE] leading-relaxed">
            Open the command hub to send QMS, run live QWAP swaps, or check current BTC, ETH, and SOL prices.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/ai"
              className="inline-flex items-center gap-2 h-12 px-7 rounded-[6px] bg-white text-sm font-semibold text-[#0B1F4D] hover:bg-[#EFF6FF] transition-colors shadow-[0_14px_34px_-10px_rgba(3,7,18,0.55)]"
            >
              Open Qubit AI
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/explorer"
              className="inline-flex items-center gap-2 h-12 px-7 rounded-[6px] border border-white/30 bg-white/10 text-sm font-semibold text-white hover:bg-white/20 transition-colors backdrop-blur-sm"
            >
              <Boxes className="h-4 w-4" />
              Live Explorer
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

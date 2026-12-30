"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  Send,
  ArrowLeftRight,
  History,
  Wallet,
  Users,
  ShieldCheck,
  Atom,
  Boxes,
} from "lucide-react";
import { QmsNetworkIcon, TokenIcon } from "@/components/ui/asset-icons";
import { QMS_SWAP_TOKENS } from "@/lib/blockchain/qwap";
import { formatQms, shortenAddress } from "@/lib/utils";

/**
 * Mirrors frames 09–10 from the uploaded video:
 * Elevated pure-white bento cards on a crisp #F4F7FC surface showing
 * real live QubitX network telemetry, QWAP pool rate + coin logos, and module digest.
 */
const MATRIX_COLS = 18;
const MATRIX_ROWS = 6;
const MATRIX_INTENSITY = [
  1, 2, 1, 3, 2, 4, 2, 1, 3, 2, 4, 3, 2, 4, 3, 2, 3, 4,
  2, 3, 2, 1, 3, 2, 4, 2, 1, 3, 2, 4, 3, 2, 4, 4, 3, 2,
  1, 2, 4, 3, 2, 1, 3, 4, 2, 3, 4, 2, 3, 4, 2, 3, 4, 4,
  2, 1, 3, 2, 4, 3, 1, 2, 4, 3, 2, 4, 3, 4, 3, 4, 2, 3,
  1, 3, 2, 4, 1, 2, 3, 2, 3, 4, 3, 2, 4, 3, 4, 3, 4, 4,
  2, 2, 3, 1, 2, 3, 4, 3, 2, 4, 4, 3, 2, 3, 4, 4, 3, 4,
];

const MATRIX_COLORS = [
  "bg-[#EFF6FF]",
  "bg-[#DBEAFE]",
  "bg-[#93C5FD]",
  "bg-[#60A5FA]",
  "bg-[#2563EB]",
];

const MODULE_DIGEST = [
  {
    title: "Qubit AI Commands",
    desc: "Send QMS, run QWAP swaps & check live BTC/ETH prices.",
    href: "/ai",
    tag: "Live",
    tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: Sparkles,
  },
  {
    title: "QMS Swap (QwapRouter)",
    desc: "QMS, WQMS, USDC, USDT, WETH & WBTC on verified LP pools.",
    href: "/swap",
    tag: "Verified",
    tone: "bg-blue-50 text-blue-700 border-blue-200",
    icon: ArrowLeftRight,
  },
  {
    title: "Send & Receive QMS",
    desc: "Gas-estimated transfers, QR code & QMSScan receipts.",
    href: "/send",
    tag: "On-chain",
    tone: "bg-sky-50 text-sky-700 border-sky-200",
    icon: Send,
  },
  {
    title: "Activity & Portfolio",
    desc: "Persistent tx history merged with live ERC-20 holdings.",
    href: "/transactions",
    tag: "Synced",
    tone: "bg-indigo-50 text-indigo-700 border-indigo-200",
    icon: History,
  },
  {
    title: "Security Center & Contacts",
    desc: "Honest ML-DSA-44 vs secp256k1 docs + local address book.",
    href: "/security",
    tag: "Transparent",
    tone: "bg-amber-50 text-amber-700 border-amber-200",
    icon: ShieldCheck,
  },
];

const ALL_SHORTCUTS = [
  { label: "Wallet", href: "/wallet", icon: Wallet },
  { label: "Contacts", href: "/contacts", icon: Users },
  { label: "Quantum Lab", href: "/quantum", icon: Atom },
  { label: "Explorer", href: "/explorer", icon: Boxes },
];

export function TelemetryShowcase({
  latestBlock,
  finalizedBlock,
  netOnline,
  qmsUsdcRate,
  walletConnected,
  walletAddress,
  walletBalanceWei,
}: {
  latestBlock: bigint | number | null | undefined;
  finalizedBlock: bigint | number | null | undefined;
  netOnline: boolean;
  qmsUsdcRate: string | null;
  walletConnected: boolean;
  walletAddress?: string;
  walletBalanceWei: bigint | null;
}) {
  return (
    <section className="bg-[#F4F7FC] text-[#0B1220] border-t border-[#DCE6F2]">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 py-20 sm:py-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="max-w-2xl space-y-4"
        >
          <h2 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.04em] leading-[1.04] text-[#111827]">
            Your wallet already knows
            <span className="block text-cobalt-light-gradient">
              what&apos;s live on-chain
            </span>
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            Real RPC finality, live QwapRouter pool quotes, and direct wallet balances — updated continuously with zero placeholder numbers.
          </p>
          <Link
            href="/explorer"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1220] hover:text-[#2563EB] transition-colors group"
          >
            Inspect Live Explorer
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </motion.div>

        {/* 3 Elevated White Bento Cards mirroring the video */}
        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
          {/* Card 1: Dot-Matrix Network Pulse Heatmap */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_18px_48px_-24px_rgba(15,23,42,0.16)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#64748B] font-medium">
                <span className="inline-flex items-center gap-2">
                  <QmsNetworkIcon size={18} />
                  QMS Testnet Pulse
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                    netOnline
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-amber-50 text-amber-700 border-amber-200"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${netOnline ? "bg-emerald-500" : "bg-amber-500"}`} />
                  {netOnline ? "RPC Live" : "Checking"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <div className="font-mono text-2xl font-bold tracking-tight text-[#0B1220]">
                    {latestBlock ? `#${latestBlock.toLocaleString()}` : "—"}
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">Latest block</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold tracking-tight text-[#2563EB]">
                    {finalizedBlock ? `#${finalizedBlock.toLocaleString()}` : "—"}
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">Finalized height</div>
                </div>
              </div>
            </div>

            {/* Cobalt Dot-Matrix Grid */}
            <div className="mt-6">
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${MATRIX_COLS}, minmax(0, 1fr))` }}
                aria-hidden="true"
              >
                {MATRIX_INTENSITY.slice(0, MATRIX_COLS * MATRIX_ROWS).map((level, i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0.25, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: (i % MATRIX_COLS) * 0.025 }}
                    className={`aspect-square rounded-[3px] ${MATRIX_COLORS[level]}`}
                  />
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px] text-[#94A3B8] font-medium">
                <span>Chain ID 19480 · 0x4c18</span>
                <span>ML-DSA-44 + Ed25519</span>
              </div>
            </div>
          </motion.div>

          {/* Card 2: QWAP Pool Rate & Token Logos Ribbon Chart */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_18px_48px_-24px_rgba(15,23,42,0.16)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#64748B] font-medium">
                <span>QWAP Pool &amp; Holdings</span>
                <Link href="/swap" className="text-[#2563EB] hover:underline font-semibold">
                  Open Swap →
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[11px] text-[#64748B]">1 QMS Rate</div>
                  <div className="mt-0.5 flex items-center gap-1.5 font-mono text-xl font-bold text-[#0B1220]">
                    <TokenIcon symbol="USDC" size={18} />
                    <span>{qmsUsdcRate ?? "—"}</span>
                  </div>
                  <div className="text-[10px] text-emerald-600 font-medium mt-0.5">
                    Live QwapRouter quote
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748B]">Wallet Balance</div>
                  <div className="mt-0.5 flex items-center gap-1.5 font-mono text-xl font-bold text-[#0B1220] truncate">
                    <TokenIcon symbol="QMS" size={18} />
                    <span className="truncate">
                      {walletConnected ? formatQms(walletBalanceWei, 3) : "—"}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#64748B] font-mono mt-0.5 truncate">
                    {walletConnected ? shortenAddress(walletAddress, 4) : "Connect wallet"}
                  </div>
                </div>
              </div>
            </div>

            {/* Layered Cobalt Flow Ribbon SVG */}
            <div className="my-5">
              <svg viewBox="0 0 360 94" className="w-full h-24" aria-hidden="true">
                <defs>
                  <linearGradient id="ribbonOuter" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#DBEAFE" />
                    <stop offset="50%" stopColor="#60A5FA" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#93C5FD" />
                  </linearGradient>
                  <linearGradient id="ribbonInner" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#93C5FD" />
                    <stop offset="55%" stopColor="#2563EB" />
                    <stop offset="100%" stopColor="#3B82F6" />
                  </linearGradient>
                </defs>
                <motion.path
                  d="M0,50 C60,46 95,12 180,26 C265,40 300,18 360,34 L360,64 C300,74 265,58 180,74 C95,88 60,56 0,52 Z"
                  fill="url(#ribbonOuter)"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9 }}
                />
                <motion.path
                  d="M0,51 C60,49 95,28 180,40 C265,52 300,34 360,46 L360,54 C300,62 265,50 180,62 C95,70 60,53 0,51 Z"
                  fill="url(#ribbonInner)"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 0.92 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.1, delay: 0.15 }}
                />
                <circle cx="110" cy="49" r="16" fill="#0B1220" stroke="#DBEAFE" strokeWidth="2.5" />
                <text x="110" y="52.5" textAnchor="middle" fill="#FFF" fontSize="8.5" fontWeight="700">
                  QMS
                </text>
                <circle cx="218" cy="50" r="19" fill="#1D4ED8" stroke="#EFF6FF" strokeWidth="2.5" />
                <text x="218" y="53.5" textAnchor="middle" fill="#FFF" fontSize="8.5" fontWeight="700">
                  QWAP
                </text>
              </svg>
            </div>

            {/* Verified Coin Logo Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3.5">
              <span className="text-[11px] font-medium text-[#64748B]">Supported Assets</span>
              <div className="flex items-center gap-1.5">
                {QMS_SWAP_TOKENS.map((t) => (
                  <span
                    key={t.symbol}
                    title={`${t.name} (${t.symbol})`}
                    className="inline-flex rounded-full ring-1 ring-[#E2E8F0] shadow-sm hover:z-10 hover:scale-110 transition-transform bg-white"
                  >
                    <TokenIcon symbol={t.symbol} size={24} />
                  </span>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Card 3: Capabilities Digest (mirrors "Weekly Threat Digest") */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.16 }}
            className="lg:col-span-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_18px_48px_-24px_rgba(15,23,42,0.16)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
                <h3 className="text-[14px] font-bold text-[#0B1220]">QubitX Live Digest</h3>
                <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#64748B]">
                  19480
                </span>
              </div>

              <div className="mt-2 divide-y divide-[#F1F5F9]">
                {MODULE_DIGEST.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.title}
                      href={item.href}
                      className="group flex items-start justify-between gap-3 py-3 hover:bg-[#F8FAFC] -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white transition-colors">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-semibold text-[#0B1220] truncate">
                            {item.title}
                          </div>
                          <p className="text-[11px] text-[#64748B] truncate">{item.desc}</p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${item.tone}`}
                      >
                        {item.tag}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-[#F1F5F9] flex flex-wrap gap-2">
              {ALL_SHORTCUTS.map((s) => {
                const Icon = s.icon;
                return (
                  <Link
                    key={s.label}
                    href={s.href}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-[#334155] hover:border-[#93C5FD] hover:text-[#1D4ED8] transition-colors"
                  >
                    <Icon className="h-3 w-3" />
                    {s.label}
                  </Link>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

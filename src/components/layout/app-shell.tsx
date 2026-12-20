"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Wallet,
  Send,
  Download,
  ArrowLeftRight,
  History,
  Users,
  PieChart,
  Atom,
  ShieldCheck,
  Boxes,
  Settings,
  Sparkles,
  Menu,
  X,
  ArrowLeft,
  ChevronDown,
} from "lucide-react";
import { QubitXLogo } from "@/components/ui/qubitx-logo";
import { ConnectWalletButton, WrongNetworkBanner } from "@/components/wallet/wallet-controls";
import { QuantumParticles } from "@/components/layout/quantum-particles";
import { useQmsNetworkHealth, useQmsWallet } from "@/hooks/use-qms";
import { cn } from "@/lib/utils";

const PRIMARY_PILLS = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/ai", label: "AI", icon: Sparkles },
  { href: "/send", label: "Send", icon: Send },
  { href: "/swap", label: "Swap", icon: ArrowLeftRight },
  { href: "/transactions", label: "Activity", icon: History },
] as const;

const MORE_ITEMS = [
  { href: "/wallet", label: "Wallet", icon: Wallet, desc: "Balances & network" },
  { href: "/receive", label: "Receive", icon: Download, desc: "QR code & address" },
  { href: "/portfolio", label: "Portfolio", icon: PieChart, desc: "QMS + ERC-20 tokens" },
  { href: "/contacts", label: "Contacts", icon: Users, desc: "Saved addresses" },
  { href: "/quantum", label: "Quantum Hub", icon: Atom, desc: "Circuit Lab & QUBO" },
  { href: "/security", label: "Security", icon: ShieldCheck, desc: "ML-DSA-44 & Ed25519" },
  { href: "/explorer", label: "Explorer", icon: Boxes, desc: "Live blocks & finality" },
  { href: "/settings", label: "Settings", icon: Settings, desc: "RPC & preferences" },
] as const;

const MOBILE_BOTTOM_ITEMS = [
  { href: "/ai", label: "AI", icon: Sparkles },
  { href: "/send", label: "Send", icon: Send },
  { href: "/swap", label: "Swap", icon: ArrowLeftRight },
  { href: "/transactions", label: "Activity", icon: History },
  { href: "/wallet", label: "Wallet", icon: Wallet },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAiPage = pathname === "/ai";
  const isLanding = pathname === "/";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const network = useQmsNetworkHealth();
  const wallet = useQmsWallet();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const netOnline = Boolean(network.data?.online && network.data?.chainIdMatches);

  return (
    <div className="relative min-h-screen bg-[#070B12] text-white selection:bg-[#00D4AA]/30 selection:text-white">
      {/* Layered Quantum Emerald + Indigo aurora backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-quantum-aurora"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-quantum-lattice opacity-95"
      />
      <QuantumParticles />

      {/* ================================================================
          DEDICATED FULL-SCREEN AI ASSISTANT HEADER (/ai)
          ================================================================ */}
      {isAiPage ? (
        <div className="relative z-10 flex min-h-screen flex-col">
          <header className="sticky top-0 z-40 h-20 border-b border-[rgba(148,163,184,0.12)] bg-[#070B12]/85 backdrop-blur-xl">
            <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full border border-[rgba(148,163,184,0.18)] bg-[#0E1623] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:border-[#00D4AA]/45 hover:text-white transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Link>

              <div className="flex items-center gap-2.5">
                <QubitXLogo size={32} showText={false} />
                <div className="leading-tight">
                  <div className="text-sm font-bold text-white">Qubit AI</div>
                  <div className="text-[11px] text-[#00D4AA]">AI Wallet Assistant</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ConnectWalletButton compact />
                <Link
                  href="/"
                  aria-label="Close AI Assistant"
                  className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(148,163,184,0.18)] bg-[#0E1623] text-[#94A3B8] hover:border-[#00D4AA]/45 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </header>

          <main className="relative z-10 flex-1">
            <WrongNetworkBanner />
            {children}
          </main>
        </div>
      ) : (
        /* ================================================================
           CLEAN FULL-SCREEN LAYOUT WITH FLOATING PILL TOP NAVBAR (NO SIDEBAR)
           ================================================================ */
        <div className="relative z-10 flex min-h-screen flex-col">
          <header className="sticky top-0 z-40 border-b border-[rgba(148,163,184,0.1)] bg-[#070B12]/80 backdrop-blur-xl">
            <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
              {/* Left Brand */}
              <Link href="/" className="focus:outline-none shrink-0">
                <QubitXLogo size={34} />
              </Link>

              {/* Center Floating Glass Pill Nav */}
              <nav
                aria-label="Primary navigation"
                className="relative hidden md:flex items-center gap-1 rounded-full border border-[rgba(0,212,170,0.22)] bg-[#0E1623]/90 p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl"
              >
                {PRIMARY_PILLS.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "rounded-full px-4 py-1.5 text-sm font-medium transition-all",
                        active
                          ? "bg-quantum-btn text-[#051014] font-semibold shadow-glow-emerald"
                          : "text-[#CBD5E1] hover:text-white hover:bg-white/5"
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMoreOpen((o) => !o)}
                    aria-expanded={moreOpen}
                    className={cn(
                      "relative z-50 inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium transition-all",
                      moreOpen
                        ? "bg-white/10 text-white"
                        : "text-[#CBD5E1] hover:text-white hover:bg-white/5"
                    )}
                  >
                    More
                    <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", moreOpen && "rotate-180")} />
                  </button>

                  {moreOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setMoreOpen(false)} />
                      <div className="absolute right-0 top-12 z-50 w-[340px] rounded-2xl border border-[rgba(0,212,170,0.28)] bg-[#0B121E] p-3 shadow-[0_24px_64px_rgba(0,0,0,0.85)] grid grid-cols-2 gap-1.5">
                        {MORE_ITEMS.map((m) => {
                          const Icon = m.icon;
                          const active = isActive(m.href);
                          return (
                            <Link
                              key={m.href}
                              href={m.href}
                              onClick={() => setMoreOpen(false)}
                              className={cn(
                                "flex items-start gap-2.5 rounded-xl p-2.5 transition-colors group",
                                active ? "bg-[#00D4AA]/15" : "hover:bg-[#162235]"
                              )}
                            >
                              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#00D4AA]/12 text-[#00D4AA] group-hover:bg-[#00D4AA]/20">
                                <Icon className="h-3.5 w-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-white truncate">{m.label}</div>
                                <div className="text-[10px] text-[#7D8EA3] truncate">{m.desc}</div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </nav>

              {/* Right Status + Wallet */}
              <div className="flex items-center gap-2.5 shrink-0">
                <div className="hidden lg:flex items-center gap-2 rounded-full border border-[rgba(148,163,184,0.16)] bg-[#0E1623]/85 px-3.5 py-1.5 text-xs">
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      wallet.mounted && wallet.isConnected
                        ? wallet.isWrongNetwork
                          ? "bg-[#F59E0B] animate-pulse"
                          : "bg-[#10B981]"
                        : netOnline
                          ? "bg-[#00D4AA]"
                          : "bg-[#F59E0B]"
                    )}
                  />
                  <span className={wallet.mounted && wallet.isConnected ? "text-[#A7F3D0]" : "text-[#CBD5E1]"}>
                    {wallet.mounted && wallet.isConnected
                      ? wallet.isWrongNetwork
                        ? "Wrong Network"
                        : "QMS Connected"
                      : netOnline
                        ? "QMS · 19480 Live"
                        : "Wallet Not Connected"}
                  </span>
                </div>

                <ConnectWalletButton />

                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="rounded-xl p-2 text-[#A5B4C5] hover:bg-[#151C27] hover:text-white md:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 pb-24 sm:px-8">
            <WrongNetworkBanner />
            {children}
          </main>

          {isLanding && (
            <footer className="border-t border-[rgba(148,163,184,0.1)] bg-[#070B12]/60 backdrop-blur-md">
              <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-[#7D8EA3] sm:flex-row sm:px-8">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">Qubit<span className="text-quantum-gradient">X</span></span>
                  <span>·</span>
                  <span>Beyond Traditional Security.</span>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <Link href="/ai" className="hover:text-[#00D4AA] transition-colors">Qubit AI</Link>
                  <Link href="/swap" className="hover:text-[#00D4AA] transition-colors">Swap</Link>
                  <Link href="/#faq" className="hover:text-[#00D4AA] transition-colors">FAQ</Link>
                  <Link href="/security" className="hover:text-[#00D4AA] transition-colors">Security</Link>
                  <Link href="/explorer" className="hover:text-[#00D4AA] transition-colors">Explorer</Link>
                </div>
              </div>
            </footer>
          )}

          {/* Floating bottom-right orb -> opens full-screen /ai directly */}
          <Link
            href="/ai"
            aria-label="Open Qubit AI Assistant"
            title="Open Qubit AI"
            className="fixed bottom-20 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-quantum-btn text-[#041114] shadow-[0_0_32px_rgba(0,212,170,0.5)] ring-4 ring-[#00D4AA]/20 transition-all hover:scale-105 active:scale-95 md:bottom-6"
          >
            <Sparkles className="h-6 w-6" />
          </Link>

          {/* Mobile Bottom Navigation */}
          <nav
            aria-label="Mobile navigation"
            className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-[rgba(148,163,184,0.16)] bg-[#0A1019]/95 px-2 py-2 backdrop-blur-xl md:hidden"
          >
            {MOBILE_BOTTOM_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl px-3 py-1 text-[10px] font-medium transition-colors",
                    active ? "text-[#00D4AA]" : "text-[#718096]"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}

      {/* Mobile Slide-Over Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[82vw] flex flex-col border-r border-[rgba(0,212,170,0.2)] bg-[#0A1019] shadow-panel">
            <div className="flex h-16 items-center justify-between px-4 border-b border-[rgba(148,163,184,0.12)]">
              <QubitXLogo size={30} />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-2 text-[#A5B4C5] hover:bg-[#151C27] hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {[...PRIMARY_PILLS, ...MORE_ITEMS].map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                      active ? "bg-[#00D4AA]/15 text-white" : "text-[#A5B4C5] hover:bg-[#151C27] hover:text-white"
                    )}
                  >
                    <Icon className={cn("h-4 w-4", active ? "text-[#00D4AA]" : "text-[#64748B]")} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}
    </div>
  );
}

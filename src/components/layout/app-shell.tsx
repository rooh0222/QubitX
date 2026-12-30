"use client";

import React, { useEffect, useState } from "react";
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
import { QmsNetworkIcon } from "@/components/ui/asset-icons";
import { ConnectWalletButton, WrongNetworkBanner } from "@/components/wallet/wallet-controls";
import { QuantumParticles } from "@/components/layout/quantum-particles";
import { useQmsNetworkHealth, useQmsWallet } from "@/hooks/use-qms";
import { QMS_OFFICIAL_ENDPOINTS } from "@/lib/blockchain/qms-chain";
import { cn } from "@/lib/utils";

const PRIMARY_LINKS = [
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
  const [scrolledLight, setScrolledLight] = useState(false);
  const network = useQmsNetworkHealth();
  const wallet = useQmsWallet();

  useEffect(() => {
    if (!isLanding) {
      setScrolledLight(false);
      return;
    }
    const handleScroll = () => {
      setScrolledLight(window.scrollY > window.innerHeight * 0.72);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isLanding]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const netOnline = Boolean(network.data?.online && network.data?.chainIdMatches);

  return (
    <div className="relative min-h-screen bg-[#04070F] text-white selection:bg-[#3B82F6]/30 selection:text-white">
      {/* Subtle cobalt aurora backdrop for inner pages */}
      {!isLanding && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 bg-quantum-aurora"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 bg-quantum-lattice opacity-90"
          />
          <QuantumParticles />
        </>
      )}

      {/* ================================================================
          DEDICATED FULL-SCREEN AI ASSISTANT HEADER (/ai)
          ================================================================ */}
      {isAiPage ? (
        <div className="relative z-10 flex min-h-screen flex-col">
          <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-[#04070F]/85 backdrop-blur-xl">
            <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0E172A] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#60A5FA]/50 hover:text-white transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Link>

              <div className="flex items-center gap-2.5">
                <QubitXLogo size={28} showText={false} />
                <div className="leading-tight">
                  <div className="text-sm font-bold text-white">Qubit AI</div>
                  <div className="text-[11px] text-[#60A5FA] flex items-center gap-1">
                    <QmsNetworkIcon size={12} /> QMS Assistant
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ConnectWalletButton compact />
                <Link
                  href="/"
                  aria-label="Close AI Assistant"
                  className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#0E172A] text-[#94A3B8] hover:border-[#60A5FA]/50 hover:text-white transition-colors"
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
           ARCHITECTURAL HAIRLINE-GRID NAVBAR (matches video design)
           ================================================================ */
        <div className="relative z-10 flex min-h-screen flex-col">
          <header
            className={cn(
              "fixed top-0 inset-x-0 z-40 h-16 border-b backdrop-blur-xl transition-all duration-300",
              scrolledLight
                ? "bg-[#EAF1FD]/85 border-[#0B1220]/10 text-[#0B1220]"
                : "bg-[#04070F]/72 border-white/10 text-white"
            )}
          >
            <div className="mx-auto flex h-full max-w-[1440px] items-stretch justify-between">
              {/* Left Brand Cell */}
              <div
                className={cn(
                  "flex items-center px-5 sm:px-7 border-r shrink-0",
                  scrolledLight ? "border-[#0B1220]/10" : "border-white/10"
                )}
              >
                <Link href="/" className="focus:outline-none flex items-center gap-2.5">
                  <QubitXLogo
                    size={28}
                    showText={false}
                  />
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "text-[17px] font-bold tracking-[-0.03em]",
                        scrolledLight ? "text-[#0B1220]" : "text-white"
                      )}
                    >
                      Qubit<span className={scrolledLight ? "text-[#2563EB]" : "text-[#60A5FA]"}>X</span>
                    </span>
                  </div>
                </Link>
              </div>

              {/* Center Architectural Nav Links */}
              <nav
                aria-label="Primary navigation"
                className="hidden md:flex flex-1 items-center justify-center gap-1 lg:gap-2 px-4"
              >
                {PRIMARY_LINKS.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                        scrolledLight
                          ? active
                            ? "text-[#1D4ED8] bg-[#DBEAFE]"
                            : "text-[#334155] hover:text-[#0B1220] hover:bg-[#0B1220]/5"
                          : active
                            ? "text-white bg-white/10"
                            : "text-[#B8C5D6] hover:text-white hover:bg-white/5"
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
                      "inline-flex items-center gap-1 rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                      scrolledLight
                        ? moreOpen
                          ? "bg-[#DBEAFE] text-[#1D4ED8]"
                          : "text-[#334155] hover:text-[#0B1220] hover:bg-[#0B1220]/5"
                        : moreOpen
                          ? "bg-white/10 text-white"
                          : "text-[#B8C5D6] hover:text-white hover:bg-white/5"
                    )}
                  >
                    More
                    <ChevronDown
                      className={cn("h-3.5 w-3.5 transition-transform", moreOpen && "rotate-180")}
                    />
                  </button>

                  {moreOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setMoreOpen(false)} />
                      <div
                        className={cn(
                          "absolute right-0 top-[calc(100%+14px)] z-50 w-[360px] rounded-2xl border p-3 shadow-[0_28px_72px_rgba(2,6,23,0.45)] grid grid-cols-2 gap-1.5",
                          scrolledLight
                            ? "bg-white border-[#CBD5E1] text-[#0B1220]"
                            : "bg-[#081020] border-[#3B82F6]/30 text-white"
                        )}
                      >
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
                                scrolledLight
                                  ? active
                                    ? "bg-[#EFF6FF]"
                                    : "hover:bg-[#F8FAFC]"
                                  : active
                                    ? "bg-[#2563EB]/20"
                                    : "hover:bg-[#111D35]"
                              )}
                            >
                              <div
                                className={cn(
                                  "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                                  scrolledLight
                                    ? "bg-[#EFF6FF] text-[#2563EB]"
                                    : "bg-[#3B82F6]/15 text-[#60A5FA]"
                                )}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div
                                  className={cn(
                                    "text-xs font-semibold truncate",
                                    scrolledLight ? "text-[#0B1220]" : "text-white"
                                  )}
                                >
                                  {m.label}
                                </div>
                                <div
                                  className={cn(
                                    "text-[10px] truncate",
                                    scrolledLight ? "text-[#64748B]" : "text-[#8BA0BE]"
                                  )}
                                >
                                  {m.desc}
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </nav>

              {/* Right Dual Architectural Action Cells (mirrors Sign in | Get demo) */}
              <div className="flex items-stretch shrink-0">
                <a
                  href={QMS_OFFICIAL_ENDPOINTS.faucetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "hidden lg:inline-flex items-center gap-2 px-4 border-l text-[12.5px] font-medium transition-colors whitespace-nowrap",
                    scrolledLight
                      ? "border-[#0B1220]/10 text-[#0B1220] hover:bg-[#DBEAFE]/60"
                      : "border-white/10 text-[#CBD5E1] hover:bg-white/5 hover:text-white"
                  )}
                  title="QMS Testnet (Chain ID 19480)"
                >
                  <QmsNetworkIcon size={16} />
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      wallet.mounted && wallet.isConnected
                        ? wallet.isWrongNetwork
                          ? "bg-amber-400 animate-pulse"
                          : "bg-emerald-400"
                        : netOnline
                          ? "bg-emerald-400"
                          : "bg-amber-400"
                    )}
                  />
                  <span>QMS · 19480</span>
                </a>

                <div
                  className={cn(
                    "flex items-stretch border-l",
                    scrolledLight ? "border-[#0B1220]/10" : "border-white/10"
                  )}
                >
                  <ConnectWalletButton
                    variant={scrolledLight ? "nav-light" : "nav-dark"}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className={cn(
                    "flex items-center justify-center w-14 border-l md:hidden transition-colors",
                    scrolledLight
                      ? "border-[#0B1220]/10 text-[#0B1220] hover:bg-[#0B1220]/5"
                      : "border-white/10 text-[#CBD5E1] hover:bg-white/5 hover:text-white"
                  )}
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          {isLanding ? (
            <main className="w-full flex-1">{children}</main>
          ) : (
            <main className="mx-auto w-full max-w-7xl flex-1 px-5 pt-24 pb-24 sm:px-8">
              <WrongNetworkBanner />
              {children}
            </main>
          )}

          {/* Footer (Full-width crisp light slate on landing, dark cobalt on inner pages) */}
          {isLanding && (
            <footer className="border-t border-[#DCE6F2] bg-[#F4F7FC] text-[#475569]">
              <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 px-6 py-7 text-xs sm:flex-row sm:px-10">
                <div className="flex items-center gap-2.5">
                  <QmsNetworkIcon size={18} />
                  <span className="font-bold text-[#0B1220]">
                    Qubit<span className="text-[#2563EB]">X</span>
                  </span>
                  <span className="text-[#94A3B8]">·</span>
                  <span>QMS Testnet (Chain ID 19480)</span>
                </div>
                <div className="flex flex-wrap items-center gap-5 font-medium">
                  <Link href="/ai" className="hover:text-[#2563EB] transition-colors">
                    Qubit AI
                  </Link>
                  <Link href="/swap" className="hover:text-[#2563EB] transition-colors">
                    Swap
                  </Link>
                  <Link href="/#faq" className="hover:text-[#2563EB] transition-colors">
                    FAQ
                  </Link>
                  <Link href="/security" className="hover:text-[#2563EB] transition-colors">
                    Security
                  </Link>
                  <Link href="/explorer" className="hover:text-[#2563EB] transition-colors">
                    Explorer
                  </Link>
                </div>
              </div>
            </footer>
          )}

          {/* Floating bottom-right orb -> opens full-screen /ai directly */}
          <Link
            href="/ai"
            aria-label="Open Qubit AI Assistant"
            title="Open Qubit AI"
            className="fixed bottom-20 right-5 z-30 flex h-13 w-13 h-[52px] w-[52px] items-center justify-center rounded-full bg-gradient-to-br from-[#60A5FA] via-[#2563EB] to-[#1E40AF] text-white shadow-[0_12px_32px_rgba(37,99,235,0.52)] ring-4 ring-[#60A5FA]/25 transition-all hover:scale-105 active:scale-95 md:bottom-6"
          >
            <Sparkles className="h-5 w-5" />
          </Link>

          {/* Mobile Bottom Navigation */}
          <nav
            aria-label="Mobile navigation"
            className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#050A16]/95 px-2 py-2 backdrop-blur-xl md:hidden"
          >
            {MOBILE_BOTTOM_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg px-3 py-1 text-[10px] font-medium transition-colors",
                    active ? "text-[#60A5FA]" : "text-[#7D8EA3]"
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
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[82vw] flex flex-col border-r border-white/10 bg-[#060C1A] shadow-panel">
            <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
              <QubitXLogo size={28} />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-2 text-[#9FB2CC] hover:bg-white/10 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {[...PRIMARY_LINKS, ...MORE_ITEMS].map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                      active
                        ? "bg-[#2563EB]/20 text-white"
                        : "text-[#9FB2CC] hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <Icon
                      className={cn("h-4 w-4", active ? "text-[#60A5FA]" : "text-[#64748B]")}
                    />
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

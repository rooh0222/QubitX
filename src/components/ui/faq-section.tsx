"use client";

import React, { useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { QMS_OFFICIAL_ENDPOINTS } from "@/lib/blockchain/qms-chain";
import { cn } from "@/lib/utils";

interface FaqItem {
  q: string;
  a: React.ReactNode;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    q: "What is QubitX and which network does it run on?",
    a: "QubitX is a non-custodial Web3 wallet built for QMS Testnet (Chain ID 19480 / 0x4c18). It verifies the RPC chain ID before enabling transactions, so it never silently switches to Ethereum or another network.",
  },
  {
    q: "Does QubitX ever store my seed phrase or private keys?",
    a: "No. All signing happens directly inside MetaMask, Rabby, or your injected browser wallet. QubitX only reads public on-chain data and saves non-sensitive preferences (contacts, local chat history, and tx hashes) in your browser.",
  },
  {
    q: "Are swaps on QubitX real on-chain transactions?",
    a: (
      <>
        Yes. Both <code className="rounded bg-[#EFF6FF] px-1.5 py-0.5 font-mono text-[#1D4ED8]">/swap</code> and the inline chat swap card route through the verified{" "}
        <strong>QwapRouter</strong> contract (<code className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[#334155]">0x59Ca6…f1cb1</code>) on QMS Testnet, supporting{" "}
        <strong>QMS, WQMS, USDC, USDT, WETH, and WBTC</strong> with adjustable slippage and receipt verification.
      </>
    ),
  },
  {
    q: "Can Qubit AI send funds without my permission?",
    a: "No. When you ask Qubit AI to send QMS or swap tokens, it validates your input, fetches gas or pool quotes, and displays a preview card. Nothing is broadcast until you click Approve/Confirm and sign in your wallet extension.",
  },
  {
    q: "Is my connected MetaMask wallet automatically quantum-resistant?",
    a: "No — this is an important distinction. QMS Network protects block finality using hybrid ML-DSA-44 + Ed25519 signatures, while standard EVM wallets (MetaMask, Rabby) still sign user transactions with classical secp256k1 ECDSA. QubitX documents both layers honestly inside the Security Center.",
  },
  {
    q: "Where do live BTC, ETH, and QMS prices come from?",
    a: "Market prices for coins like BTC, ETH, SOL, BNB, DOGE, and others are fetched live from CoinGecko (USD, INR, and 24h change). QMS Testnet prices come directly from the on-chain QwapRouter QMS/USDC pool — testnet tokens carry no real monetary value.",
  },
  {
    q: "Where can I get free QMS Testnet tokens to try sending and swapping?",
    a: (
      <>
        Request test QMS from the official{" "}
        <a
          href={QMS_OFFICIAL_ENDPOINTS.faucetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#2563EB] font-medium hover:underline inline-flex items-center gap-1"
        >
          QMS Testnet Faucet <ExternalLink className="h-3 w-3" />
        </a>
        . Always use a disposable test wallet for testnet activity.
      </>
    ),
  },
  {
    q: "Does the Quantum Lab run on a real quantum computer?",
    a: "No. The circuit builder, Bloch sphere, and QUBO solver run mathematically accurate classical simulations locally in your browser (up to 5 qubits). They are educational tools — not quantum hardware jobs or QMS mining submissions.",
  },
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="scroll-mt-20 bg-[#F4F7FC] text-[#0B1220] border-t border-[#DCE6F2]"
    >
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 py-20 sm:py-24">
        <div className="mx-auto max-w-3xl space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0B1220]">
              Frequently asked questions
            </h2>
            <p className="text-sm text-[#64748B]">
              Straight answers about security, live swaps, Qubit AI, and QMS Testnet.
            </p>
          </div>

          <div className="space-y-2.5">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.q}
                  className={cn(
                    "rounded-2xl border bg-white transition-all overflow-hidden",
                    isOpen
                      ? "border-[#93C5FD] shadow-[0_12px_32px_-20px_rgba(37,99,235,0.35)]"
                      : "border-[#E2E8F0] hover:border-[#CBD5E1]"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm sm:text-[15px] font-semibold text-[#0B1220]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-[#2563EB] transition-transform duration-200",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-[13.5px] leading-relaxed text-[#475569] border-t border-[#F1F5F9] pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

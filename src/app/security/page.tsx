"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  ShieldAlert,
  Lock,
  Layers,
  CheckCircle2,
  XCircle,
  BookOpen,
} from "lucide-react";
import { QmsNetworkIcon } from "@/components/ui/asset-icons";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

const SECURITY_BIT_DATA = [
  { scheme: "RSA-2048", classical: 112, quantum: 0, note: "Broken by Shor" },
  { scheme: "secp256k1", classical: 128, quantum: 0, note: "Broken by Shor" },
  { scheme: "Ed25519", classical: 128, quantum: 0, note: "Broken by Shor" },
  { scheme: "AES-128", classical: 128, quantum: 64, note: "Halved by Grover" },
  { scheme: "SHA-256", classical: 256, quantum: 128, note: "Preimage halved" },
  { scheme: "ML-DSA-44", classical: 128, quantum: 128, note: "NIST Cat 2 (FIPS 204)" },
];

export default function SecurityCenterPage() {
  const [ed25519Valid, setEd25519Valid] = useState(true);
  const [mldsaValid, setMldsaValid] = useState(true);
  const hybridPassed = ed25519Valid && mldsaValid;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.03em] text-white flex items-center gap-2.5">
            <QmsNetworkIcon size={26} />
            Quantum Security Center
          </h1>
          <p className="text-sm text-[#9FB2CC] mt-1">
            Transparent cryptographic architecture, ML-DSA-44 + Ed25519 hybrid finality, and post-quantum education.
          </p>
        </div>
        <Badge variant="warning">No Fake Security Score</Badge>
      </div>

      {/* Critical honesty callout */}
      <div className="rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-[#F59E0B] shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs leading-relaxed text-[#FDE68A]/95">
          <p className="font-semibold text-white">
            Important Distinction: Finality Security ≠ User Wallet Quantum Resistance
          </p>
          <p>
            QMS Network protects <strong>block finality</strong> using hybrid post-quantum signatures (<strong>ML-DSA-44 + Ed25519</strong>). However, ordinary EVM wallets (such as MetaMask and Rabby) still sign user transactions with classical <strong>secp256k1 ECDSA</strong>. QubitX never labels a standard EVM wallet as quantum-safe or invents an artificial security score.
          </p>
        </div>
      </div>

      {/* Honest Layer Matrix */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-5 space-y-2.5 border-[#10B981]/30">
          <div className="flex items-center justify-between">
            <Layers className="h-5 w-5 text-[#10B981]" />
            <Badge variant="success">Protocol Supported</Badge>
          </div>
          <h2 className="text-sm font-semibold text-white">Hybrid Finality Layer</h2>
          <p className="text-xs text-[#9FB2CC] leading-relaxed">
            Block finality combines <strong>ML-DSA-44</strong> (NIST FIPS 204 lattice-based) with <strong>Ed25519</strong>. Both signatures must verify for a block to achieve hybrid finality.
          </p>
        </Card>

        <Card className="p-5 space-y-2.5 border-[#60A5FA]/30">
          <div className="flex items-center justify-between">
            <Lock className="h-5 w-5 text-[#60A5FA]" />
            <Badge variant="emerald">Application Level</Badge>
          </div>
          <h2 className="text-sm font-semibold text-white">QubitX Wallet Safeguards</h2>
          <p className="text-xs text-[#9FB2CC] leading-relaxed">
            Strict Chain ID verification (19480), Zod input validation, explicit transaction previews, receipt verification, zero private-key storage, and AI signing restrictions.
          </p>
        </Card>

        <Card className="p-5 space-y-2.5 border-[#F59E0B]/30">
          <div className="flex items-center justify-between">
            <ShieldAlert className="h-5 w-5 text-[#F59E0B]" />
            <Badge variant="warning">Not Yet Supported</Badge>
          </div>
          <h2 className="text-sm font-semibold text-white">Post-Quantum User EOAs</h2>
          <p className="text-xs text-[#9FB2CC] leading-relaxed">
            Standard EVM accounts remain secured by classical secp256k1 ECDSA. Full user-account quantum resistance requires future native PQ wallet / account abstraction standards.
          </p>
        </Card>
      </div>

      {/* Interactive Hybrid Finality Verifier */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Interactive Hybrid Finality Rule (AND Gate)</CardTitle>
            <CardDescription>
              Toggle either signature component to see why dual verification protects against single-primitive failure.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEd25519Valid((v) => !v)}
                className={`rounded-xl border p-4 text-left transition-all ${
                  ed25519Valid
                    ? "border-[#10B981]/40 bg-[#10B981]/10"
                    : "border-[#EF4444]/40 bg-[#EF4444]/10"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-white">Ed25519 (Classical)</span>
                  {ed25519Valid ? (
                    <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                  ) : (
                    <XCircle className="h-4 w-4 text-[#EF4444]" />
                  )}
                </div>
                <p className="text-[11px] text-[#9FB2CC]">
                  {ed25519Valid ? "Valid — click to simulate failure" : "Invalid / Broken — click to restore"}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMldsaValid((v) => !v)}
                className={`rounded-xl border p-4 text-left transition-all ${
                  mldsaValid
                    ? "border-[#60A5FA]/40 bg-[#60A5FA]/10"
                    : "border-[#EF4444]/40 bg-[#EF4444]/10"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-white">ML-DSA-44 (Lattice PQ)</span>
                  {mldsaValid ? (
                    <CheckCircle2 className="h-4 w-4 text-[#60A5FA]" />
                  ) : (
                    <XCircle className="h-4 w-4 text-[#EF4444]" />
                  )}
                </div>
                <p className="text-[11px] text-[#9FB2CC]">
                  {mldsaValid ? "Valid — click to simulate failure" : "Invalid / Broken — click to restore"}
                </p>
              </button>
            </div>

            <div
              className={`rounded-xl border p-4 flex items-center justify-between ${
                hybridPassed
                  ? "border-[#10B981]/40 bg-[#10B981]/12 text-[#A7F3D0]"
                  : "border-[#EF4444]/40 bg-[#EF4444]/12 text-[#FCA5A5]"
              }`}
            >
              <div className="text-xs">
                <div className="font-bold text-white text-sm">
                  {hybridPassed ? "FINALITY VERIFIED" : "FINALITY REJECTED"}
                </div>
                <p className="mt-0.5 opacity-90">
                  {hybridPassed
                    ? "Both Ed25519 AND ML-DSA-44 verified successfully."
                    : "At least one signature component failed — block finality is rejected."}
                </p>
              </div>
              {hybridPassed ? (
                <CheckCircle2 className="h-7 w-7 text-[#10B981] shrink-0" />
              ) : (
                <XCircle className="h-7 w-7 text-[#EF4444] shrink-0" />
              )}
            </div>
            <p className="text-[11px] text-[#7589A6]">
              Educational logic demonstration only — not executing cryptographic verification on live validator signatures.
            </p>
          </CardContent>
        </Card>

        {/* Effective Security Strength Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Classical vs. Asymptotic Quantum Security</CardTitle>
            <CardDescription>
              Educational estimates (effective bit security against idealized large fault-tolerant quantum computers).
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SECURITY_BIT_DATA} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis dataKey="scheme" stroke="#7589A6" fontSize={10} />
                <YAxis stroke="#7589A6" fontSize={11} unit="b" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#070F1F",
                    borderColor: "rgba(148,163,184,0.2)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#FFFFFF",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="classical" name="Classical Bits" fill="#6366F1" radius={[5, 5, 0, 0]} />
                <Bar dataKey="quantum" name="Post-Quantum Bits" fill="#60A5FA" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* ML-DSA-44 vs Ed25519 Table */}
      <Card>
        <CardHeader>
          <CardTitle>ML-DSA-44 vs. Ed25519 Comparison</CardTitle>
          <CardDescription>
            Reference parameters based on NIST FIPS 204 and RFC 8032.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[rgba(148,163,184,0.14)] text-[#7589A6]">
                  <th className="py-2.5 pr-4 font-medium">Property</th>
                  <th className="py-2.5 px-4 font-medium">Ed25519 (Classical)</th>
                  <th className="py-2.5 pl-4 font-medium text-[#60A5FA]">ML-DSA-44 (Post-Quantum)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(148,163,184,0.08)] text-[#D8E2EC]">
                <tr>
                  <td className="py-3 pr-4 text-[#9FB2CC]">Mathematical Basis</td>
                  <td className="py-3 px-4">Twisted Edwards Elliptic Curve Discrete Log</td>
                  <td className="py-3 pl-4">Module-Lattice (MLWE &amp; MSIS)</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#9FB2CC]">Standard</td>
                  <td className="py-3 px-4">RFC 8032</td>
                  <td className="py-3 pl-4">NIST FIPS 204 (Security Category 2)</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#9FB2CC]">Public Key Size</td>
                  <td className="py-3 px-4 font-mono">32 bytes</td>
                  <td className="py-3 pl-4 font-mono">1,312 bytes</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#9FB2CC]">Signature Size</td>
                  <td className="py-3 px-4 font-mono">64 bytes</td>
                  <td className="py-3 pl-4 font-mono">2,420 bytes</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#9FB2CC]">Shor&apos;s Algorithm Risk</td>
                  <td className="py-3 px-4 text-[#FCA5A5]">Vulnerable (asymptotically broken)</td>
                  <td className="py-3 pl-4 text-[#34D399]">Resistant (no known efficient speedup)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Education Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          {
            title: "Shor's Algorithm",
            body: "A quantum algorithm capable of factoring large integers and computing discrete logarithms exponentially faster than the best known classical algorithms. Given a large, fault-tolerant quantum computer, Shor's algorithm would break RSA, ECDSA (secp256k1), and Ed25519.",
          },
          {
            title: "Grover's Algorithm",
            body: "A quantum search algorithm offering a quadratic speedup — searching N unsorted items in roughly √N steps. This halves the effective security margin of symmetric keys and hash preimages, which can be mitigated by doubling output lengths (e.g., AES-256, SHA-256).",
          },
          {
            title: "Public-Key Exposure Risk",
            body: "When an ordinary EVM account sends a transaction, its secp256k1 public key becomes permanently visible on-chain alongside the signature. A future adversary with a cryptographically relevant quantum computer could attempt to recover the private key from that exposed public key.",
          },
          {
            title: "Migration to Post-Quantum Systems",
            body: "Transitioning blockchain ecosystems takes years of wallet, hardware, RPC, and consensus upgrades. Hybrid schemes (classical + ML-DSA-44) provide defense-in-depth during this transition so neither legacy maturity nor future quantum resistance is sacrificed.",
          },
        ].map((item) => (
          <Card key={item.title} className="p-5 space-y-2">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#6366F1]" />
              {item.title}
            </h3>
            <p className="text-xs text-[#9FB2CC] leading-relaxed">{item.body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

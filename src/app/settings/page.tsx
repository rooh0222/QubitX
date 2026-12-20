"use client";

import React, { useEffect, useState } from "react";
import {
  Settings,
  Globe,
  Shield,
  Sparkles,
  Palette,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { useQmsNetworkHealth, useQmsWallet } from "@/hooks/use-qms";
import {
  QMS_OFFICIAL_ENDPOINTS,
  QMS_TESTNET_CHAIN_ID,
  QMS_TESTNET_HEX_CHAIN_ID,
} from "@/lib/blockchain/qms-chain";
import { verifyRpcChainId } from "@/lib/blockchain/client";
import { shortenAddress } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from "@/components/ui/primitives";

export default function SettingsPage() {
  const wallet = useQmsWallet();
  const network = useQmsNetworkHealth();
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const clearAiMessages = useAppStore((s) => s.clearAiMessages);

  const [rpcDraft, setRpcDraft] = useState(preferences.customRpcUrl);
  const [rpcFeedback, setRpcFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [testingRpc, setTestingRpc] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ mode: string; provider: string } | null>(null);

  useEffect(() => {
    setRpcDraft(preferences.customRpcUrl);
  }, [preferences.customRpcUrl]);

  useEffect(() => {
    fetch("/api/ai")
      .then((r) => r.json())
      .then(setAiStatus)
      .catch(() => setAiStatus({ mode: "local", provider: "Local Command Engine" }));
  }, []);

  const handleSaveRpc = async () => {
    setRpcFeedback(null);
    const trimmed = rpcDraft.trim();
    if (trimmed !== "") {
      setTestingRpc(true);
      const check = await verifyRpcChainId(trimmed);
      setTestingRpc(false);
      if (!check.ok) {
        setRpcFeedback({
          ok: false,
          msg: `Rejected: ${check.error ?? "RPC did not verify as Chain ID 19480."}`,
        });
        return;
      }
    }
    const res = updatePreferences({ customRpcUrl: trimmed });
    if (!res.ok) {
      setRpcFeedback({ ok: false, msg: res.error ?? "Invalid RPC URL." });
      return;
    }
    setRpcFeedback({
      ok: true,
      msg: trimmed
        ? `Saved & verified custom RPC (${QMS_TESTNET_CHAIN_ID}).`
        : "Reset to official QMS Testnet RPC.",
    });
    network.refetch();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <Settings className="h-6 w-6 text-[#00D4AA]" />
          Settings
        </h1>
        <p className="text-sm text-[#A5B4C5]">
          Network verification, theme accessibility, AI preferences, and privacy details.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Network Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#00D4AA]" />
              QMS Testnet Configuration
            </CardTitle>
            <CardDescription>
              Custom RPC endpoints are verified for Chain ID {QMS_TESTNET_CHAIN_ID} before saving.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="rounded-xl bg-[#0D131D] border border-[rgba(148,163,184,0.12)] p-3 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#718096]">Chain ID</span>
                <span className="font-mono text-white">
                  {QMS_TESTNET_CHAIN_ID} ({QMS_TESTNET_HEX_CHAIN_ID})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Official RPC</span>
                <span className="font-mono text-[#00D4AA] truncate max-w-[210px]">
                  {QMS_OFFICIAL_ENDPOINTS.rpcUrl}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Explorer</span>
                <a
                  href={QMS_OFFICIAL_ENDPOINTS.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#00D4AA] hover:underline inline-flex items-center gap-1"
                >
                  testnet.qmsscan.io <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="custom-rpc" className="font-medium text-[#A5B4C5]">
                Custom HTTPS RPC Override (Optional)
              </label>
              <Input
                id="custom-rpc"
                placeholder={QMS_OFFICIAL_ENDPOINTS.rpcUrl}
                value={rpcDraft}
                onChange={(e) => setRpcDraft(e.target.value)}
                className="font-mono text-xs"
              />
            </div>

            {rpcFeedback && (
              <div
                className={`rounded-xl p-2.5 flex items-start gap-2 border ${
                  rpcFeedback.ok
                    ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#A7F3D0]"
                    : "border-[#EF4444]/35 bg-[#EF4444]/10 text-[#FCA5A5]"
                }`}
              >
                {rpcFeedback.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{rpcFeedback.msg}</span>
              </div>
            )}

            <div className="flex gap-2">
              <Button size="sm" onClick={handleSaveRpc} disabled={testingRpc}>
                {testingRpc ? "Verifying Chain ID…" : "Verify & Save RPC"}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setRpcDraft("");
                  updatePreferences({ customRpcUrl: "" });
                  setRpcFeedback({ ok: true, msg: "Reset to official endpoint." });
                }}
              >
                Reset Default
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Wallet & Connection Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#6366F1]" />
              Connected Wallet Details
            </CardTitle>
            <CardDescription>
              Wallet authentication is delegated exclusively to your provider.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="rounded-xl bg-[#0D131D] border border-[rgba(148,163,184,0.12)] p-3 space-y-2">
              <div className="flex justify-between">
                <span className="text-[#718096]">Status</span>
                <Badge variant={wallet.isConnected ? "success" : "default"}>
                  {wallet.isConnected ? "Connected" : "Disconnected"}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Provider</span>
                <span className="text-white">{wallet.connectorName ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Address</span>
                <span className="font-mono text-white">
                  {wallet.address ? shortenAddress(wallet.address, 6) : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Active Chain</span>
                <span className="font-mono text-white">
                  {wallet.isConnected ? wallet.activeChainId : "—"}
                </span>
              </div>
            </div>
            {wallet.isConnected && (
              <Button variant="danger" size="sm" onClick={() => wallet.disconnect()}>
                Disconnect Wallet
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Theme & Accessibility */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-[#00D4AA]" />
              Theme &amp; Display
            </CardTitle>
            <CardDescription>Initial theme: Quantum Emerald Dark.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <label className="flex items-center justify-between rounded-xl bg-[#101722] border border-[rgba(148,163,184,0.12)] p-3 cursor-pointer">
              <div>
                <div className="font-medium text-white">Reduced Motion</div>
                <div className="text-[11px] text-[#718096]">
                  Disables ambient particles and subtle animations.
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.reducedMotion}
                onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
                className="h-4 w-4 accent-[#00D4AA]"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl bg-[#101722] border border-[rgba(148,163,184,0.12)] p-3 cursor-pointer">
              <div>
                <div className="font-medium text-white">High Contrast Surfaces</div>
                <div className="text-[11px] text-[#718096]">
                  Deepens backgrounds and strengthens border contrast.
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.highContrast}
                onChange={(e) => updatePreferences({ highContrast: e.target.checked })}
                className="h-4 w-4 accent-[#00D4AA]"
              />
            </label>
          </CardContent>
        </Card>

        {/* AI & Privacy */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#00D4AA]" />
              Qubit AI &amp; Privacy
            </CardTitle>
            <CardDescription>
              API keys are never exposed in client-side code.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-[#0D131D] border border-[rgba(148,163,184,0.12)] p-3">
              <span className="text-[#A5B4C5]">AI Engine</span>
              <Badge variant={aiStatus?.mode === "llm" ? "emerald" : "indigo"}>
                {aiStatus ? aiStatus.provider : "Checking…"}
              </Badge>
            </div>
            <label className="flex items-center justify-between rounded-xl bg-[#101722] border border-[rgba(148,163,184,0.12)] p-3 cursor-pointer">
              <div>
                <div className="font-medium text-white">Persist AI Chat Locally</div>
                <div className="text-[11px] text-[#718096]">
                  Disabled by default for privacy.
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.saveAiHistory}
                onChange={(e) => updatePreferences({ saveAiHistory: e.target.checked })}
                className="h-4 w-4 accent-[#00D4AA]"
              />
            </label>
            <Button size="sm" variant="secondary" onClick={clearAiMessages}>
              Clear AI Chat History
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* About & Docs */}
      <Card className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-[#A5B4C5]">
        <div>
          <span className="font-semibold text-white">QubitX v1.0.0</span> — No private keys, recovery phrases, or wallet passwords are ever collected or stored.
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href={QMS_OFFICIAL_ENDPOINTS.docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#00D4AA] hover:underline inline-flex items-center gap-1"
          >
            QMS Docs <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={QMS_OFFICIAL_ENDPOINTS.faucetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#00D4AA] hover:underline inline-flex items-center gap-1"
          >
            Faucet <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </Card>
    </div>
  );
}

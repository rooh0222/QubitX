import { describe, it, expect, vi, afterEach } from "vitest";
import {
  QMS_OFFICIAL_ENDPOINTS,
  QMS_TESTNET_CHAIN_ID,
  QMS_TESTNET_HEX_CHAIN_ID,
  qmsTestnet,
} from "@/lib/blockchain/qms-chain";
import { clearRpcCache, verifyRpcChainId } from "@/lib/blockchain/client";

describe("QMS Testnet Configuration & RPC Verification", () => {
  afterEach(() => {
    clearRpcCache();
    vi.restoreAllMocks();
  });

  it("matches official QMS Testnet chain parameters", () => {
    expect(QMS_TESTNET_CHAIN_ID).toBe(19480);
    expect(QMS_TESTNET_HEX_CHAIN_ID).toBe("0x4c18");
    expect(qmsTestnet.id).toBe(19480);
    expect(qmsTestnet.nativeCurrency.symbol).toBe("QMS");
    expect(qmsTestnet.nativeCurrency.decimals).toBe(18);
    expect(QMS_OFFICIAL_ENDPOINTS.rpcUrl).toBe("https://rpc.testnet.qms.finance");
    expect(QMS_OFFICIAL_ENDPOINTS.explorerUrl).toBe("https://testnet.qmsscan.io");
    expect(QMS_OFFICIAL_ENDPOINTS.faucetUrl).toBe("https://faucet.testnet.qms.finance");
  });

  it("fails safely when RPC returns wrong chain ID (no silent fallback)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x1" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    const res = await verifyRpcChainId("https://mock-wrong-chain.example");
    expect(res.ok).toBe(false);
    expect(res.chainId).toBe(1);
    expect(res.error).toContain("Chain ID mismatch");
  });

  it("passes when RPC returns 0x4c18 (19480)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x4c18" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    const res = await verifyRpcChainId("https://mock-qms.example");
    expect(res.ok).toBe(true);
    expect(res.chainId).toBe(19480);
    expect(res.error).toBeNull();
  });

  it("handles RPC network failures gracefully", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Connection refused"));
    const res = await verifyRpcChainId("https://mock-down.example");
    expect(res.ok).toBe(false);
    expect(res.chainId).toBeNull();
    expect(res.error).toBeTruthy();
  });
});

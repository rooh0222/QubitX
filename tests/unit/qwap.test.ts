import { describe, it, expect } from "vitest";
import {
  QMS_SWAP_TOKENS,
  QWAP_CONTRACTS,
  calculateMinReceived,
  isWrapPair,
  resolveSwapAddress,
} from "@/lib/blockchain/qwap";

describe("QWAP DEX Configuration & Math", () => {
  it("contains verified QMS Testnet router, factory, and WQMS addresses", () => {
    expect(QWAP_CONTRACTS.router).toBe("0x59Ca63b6C1e0B42377edB27d93AA9c1a211f1cb1");
    expect(QWAP_CONTRACTS.factory).toBe("0x2654735749d263ae355565a448d75c7d4184646b");
    expect(QWAP_CONTRACTS.wqms).toBe("0x9AA510295aC664A3d5A3182a3eFe959DE2B12c34");
  });

  it("resolves native QMS to WQMS for routing", () => {
    const qms = QMS_SWAP_TOKENS.find((t) => t.symbol === "QMS")!;
    const usdc = QMS_SWAP_TOKENS.find((t) => t.symbol === "USDC")!;
    expect(resolveSwapAddress(qms)).toBe(QWAP_CONTRACTS.wqms);
    expect(resolveSwapAddress(usdc)).toBe("0xDd4D61DF875cc613E1372c78827a5F4C2741bf11");
  });

  it("detects QMS <-> WQMS wrap and unwrap pairs", () => {
    const qms = QMS_SWAP_TOKENS.find((t) => t.symbol === "QMS")!;
    const wqms = QMS_SWAP_TOKENS.find((t) => t.symbol === "WQMS")!;
    const usdc = QMS_SWAP_TOKENS.find((t) => t.symbol === "USDC")!;
    expect(isWrapPair(qms, wqms)).toBe("wrap");
    expect(isWrapPair(wqms, qms)).toBe("unwrap");
    expect(isWrapPair(qms, usdc)).toBeNull();
  });

  it("calculates minimum received with slippage accurately", () => {
    expect(calculateMinReceived(1_000_000n, 1.0)).toBe(990_000n);
    expect(calculateMinReceived(1_000_000n, 0.5)).toBe(995_000n);
    expect(calculateMinReceived(1_000_000n, 2.0)).toBe(980_000n);
  });
});

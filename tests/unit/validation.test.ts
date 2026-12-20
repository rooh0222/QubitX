import { describe, it, expect } from "vitest";
import {
  contactSchema,
  customRpcSchema,
  evmAddressSchema,
  qmsAmountSchema,
  validateSendInput,
} from "@/lib/validation/schemas";
import { safeJsonParse, formatQms, shortenAddress } from "@/lib/utils";

const VALID_ADDR = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";

describe("Validation & Formatting", () => {
  it("accepts valid EVM address and returns checksummed format", () => {
    const res = evmAddressSchema.safeParse(VALID_ADDR.toLowerCase());
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toBe(VALID_ADDR);
    }
  });

  it("rejects malformed EVM addresses", () => {
    expect(evmAddressSchema.safeParse("0x123").success).toBe(false);
    expect(evmAddressSchema.safeParse("not-an-address").success).toBe(false);
    expect(evmAddressSchema.safeParse("").success).toBe(false);
    expect(evmAddressSchema.safeParse("0xZZZZ6BF26964aF9D7eEd9e03E53415D37aA96045").success).toBe(false);
  });

  it("validates QMS transfer amounts strictly", () => {
    expect(qmsAmountSchema.safeParse("1").success).toBe(true);
    expect(qmsAmountSchema.safeParse("0.000001").success).toBe(true);
    expect(qmsAmountSchema.safeParse("0").success).toBe(false);
    expect(qmsAmountSchema.safeParse("-5").success).toBe(false);
    expect(qmsAmountSchema.safeParse("1.2.3").success).toBe(false);
    expect(qmsAmountSchema.safeParse("abc").success).toBe(false);
  });

  it("validates full send form input", () => {
    expect(validateSendInput(VALID_ADDR, "2.5").success).toBe(true);
    expect(validateSendInput("0xbad", "2.5").success).toBe(false);
    expect(validateSendInput(VALID_ADDR, "0").success).toBe(false);
  });

  it("validates contact records and rejects overly long names", () => {
    expect(
      contactSchema.safeParse({
        id: "ct_1",
        name: "Alice Testnet",
        address: VALID_ADDR,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }).success
    ).toBe(true);

    expect(
      contactSchema.safeParse({
        id: "ct_2",
        name: "a".repeat(60),
        address: VALID_ADDR,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }).success
    ).toBe(false);
  });

  it("restricts custom RPC URLs to https or localhost", () => {
    expect(customRpcSchema.safeParse("").success).toBe(true);
    expect(customRpcSchema.safeParse("https://rpc.testnet.qms.finance").success).toBe(true);
    expect(customRpcSchema.safeParse("http://localhost:8545").success).toBe(true);
    expect(customRpcSchema.safeParse("http://insecure.example.com").success).toBe(false);
    expect(customRpcSchema.safeParse("javascript:alert(1)").success).toBe(false);
  });

  it("handles corrupted localStorage JSON gracefully", () => {
    expect(safeJsonParse("{not-json", [])).toEqual([]);
    expect(safeJsonParse(null, { a: 1 })).toEqual({ a: 1 });
  });

  it("formats wei to QMS accurately", () => {
    expect(formatQms(1500000000000000000n, 4)).toBe("1.5");
    expect(formatQms(10n ** 18n, 4)).toBe("1");
    expect(formatQms(0n, 4)).toBe("0");
    expect(shortenAddress(VALID_ADDR, 4)).toBe("0xd8dA…6045");
  });
});

import { describe, it, expect } from "vitest";
import { KNOWLEDGE_BASE, aiToolCallSchema, parseLocalCommand } from "@/lib/ai/tools";

const ADDR = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";

describe("Qubit AI Tool Validation & Safety", () => {
  it("parses read-only local commands correctly", () => {
    expect(parseLocalCommand("Check my QMS balance.")?.tool).toBe("get_balance");
    expect(parseLocalCommand("Show my latest transactions.")?.tool).toBe("get_transactions");
    expect(parseLocalCommand("Explain ML-DSA-44.")).toEqual({
      tool: "explain_topic",
      args: { topic: "ml_dsa_44" },
    });
    expect(parseLocalCommand("Is my wallet quantum resistant?")).toEqual({
      tool: "explain_topic",
      args: { topic: "quantum_resistant_wallet" },
    });
    expect(parseLocalCommand("Run a simple quantum circuit.")?.tool).toBe("run_quantum_circuit");
  });

  it("parses valid send command strictly into preview preparation (never auto-send)", () => {
    const parsed = parseLocalCommand(`Send 5 QMS to ${ADDR}`);
    expect(parsed).toEqual({
      tool: "prepare_send_qms",
      args: { to: ADDR, amount: "5" },
    });
  });

  it("parses swap quote, contact add, send by name, and portfolio intents", () => {
    expect(parseLocalCommand("Swap 1 QMS for USDC")).toEqual({
      tool: "quote_swap",
      args: { amount: "1", fromSymbol: "QMS", toSymbol: "USDC" },
    });
    expect(parseLocalCommand("Send 0.5 QMS to Alice")).toEqual({
      tool: "prepare_send_by_name",
      args: { amount: "0.5", contactName: "Alice" },
    });
    expect(parseLocalCommand(`Add contact Alice ${ADDR}`)).toEqual({
      tool: "add_contact",
      args: { name: "Alice", address: ADDR },
    });
    expect(parseLocalCommand("View my portfolio")?.tool).toBe("open_portfolio");
    expect(parseLocalCommand("Open my contacts")?.tool).toBe("open_contacts");
    expect(parseLocalCommand("Send payment")?.tool).toBe("prompt_send");
    expect(parseLocalCommand("Send 0.1 QMS to")).toEqual({
      tool: "prompt_send",
      args: { amount: "0.1" },
    });
    expect(parseLocalCommand("Swap")?.tool).toBe("prompt_swap");
    expect(parseLocalCommand("Add contact")?.tool).toBe("prompt_add_contact");
    // Natural filler words like "this", "address", Hinglish phrasings
    expect(
      parseLocalCommand(`send 0.02 qms to this ${ADDR}`)
    ).toEqual({
      tool: "prepare_send_qms",
      args: { to: ADDR, amount: "0.02" },
    });
    expect(
      parseLocalCommand(`${ADDR} pe 0.05 qms bhej do`)
    ).toEqual({
      tool: "prepare_send_qms",
      args: { to: ADDR, amount: "0.05" },
    });
    expect(
      parseLocalCommand("convert 2 usdc into qms")
    ).toEqual({
      tool: "quote_swap",
      args: { amount: "2", fromSymbol: "USDC", toSymbol: "QMS" },
    });
    // Exact user typo + Hinglish + Hindi Devanagari + Spanish
    expect(
      parseLocalCommand("swap karo 0.2 qms to udsc")
    ).toEqual({
      tool: "quote_swap",
      args: { amount: "0.2", fromSymbol: "QMS", toSymbol: "USDC" },
    });
    expect(parseLocalCommand("मेरा बैलेंस कितना है")?.tool).toBe("get_balance");
    expect(parseLocalCommand("enviar 1 qms a " + ADDR)).toEqual({
      tool: "prepare_send_qms",
      args: { amount: "1", to: ADDR },
    });
    expect(parseLocalCommand("हिस्ट्री दिखाओ")?.tool).toBe("get_transactions");
    expect(parseLocalCommand("btc price")).toEqual({ tool: "get_price", args: { coins: ["btc"] } });
    expect(parseLocalCommand("btc and eth price")).toEqual({ tool: "get_price", args: { coins: ["btc", "eth"] } });
    expect(parseLocalCommand("बिटकॉइन की कीमत बताओ")).toEqual({ tool: "get_price", args: { coins: ["btc"] } });
    expect(parseLocalCommand("sol kitne ka hai")).toEqual({ tool: "get_price", args: { coins: ["sol"] } });
  });

  it("rejects invalid send commands via Zod schema", () => {
    expect(
      aiToolCallSchema.safeParse({
        tool: "prepare_send_qms",
        args: { to: "0xinvalid", amount: "5" },
      }).success
    ).toBe(false);
    expect(
      aiToolCallSchema.safeParse({
        tool: "prepare_send_qms",
        args: { to: ADDR, amount: "0" },
      }).success
    ).toBe(false);
    expect(
      aiToolCallSchema.safeParse({
        tool: "execute_send_directly",
        args: { to: ADDR, amount: "5" },
      }).success
    ).toBe(false);
  });

  it("explicitly refuses to label ordinary EVM wallets as quantum-resistant", () => {
    expect(KNOWLEDGE_BASE.quantum_resistant_wallet.toLowerCase()).toContain("no");
    expect(KNOWLEDGE_BASE.quantum_resistant_wallet.toLowerCase()).toContain("secp256k1");
    expect(KNOWLEDGE_BASE.hybrid_finality.toLowerCase()).toContain("ml-dsa-44");
    expect(KNOWLEDGE_BASE.hybrid_finality.toLowerCase()).toContain("ed25519");
  });
});

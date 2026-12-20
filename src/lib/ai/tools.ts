import { z } from "zod";
import { evmAddressSchema, qmsAmountSchema } from "@/lib/validation/schemas";

export const aiToolCallSchema = z.discriminatedUnion("tool", [
  z.object({ tool: z.literal("get_balance") }),
  z.object({ tool: z.literal("get_network_status") }),
  z.object({ tool: z.literal("get_latest_block") }),
  z.object({ tool: z.literal("get_transactions") }),
  z.object({
    tool: z.literal("get_price"),
    args: z.object({
      coins: z.array(z.string().trim().min(1).max(32)).min(1).max(5),
    }),
  }),
  z.object({
    tool: z.literal("open_portfolio"),
  }),
  z.object({ tool: z.literal("open_contacts") }),
  z.object({
    tool: z.literal("prepare_send_qms"),
    args: z.object({
      to: evmAddressSchema,
      amount: qmsAmountSchema,
    }),
  }),
  z.object({
    tool: z.literal("prepare_send_by_name"),
    args: z.object({
      contactName: z.string().trim().min(1).max(48),
      amount: qmsAmountSchema,
    }),
  }),
  z.object({
    tool: z.literal("prompt_send"),
    args: z.object({
      amount: z.string().optional(),
      to: z.string().optional(),
    }),
  }),
  z.object({
    tool: z.literal("prompt_swap"),
    args: z
      .object({
        amount: z.string().optional(),
        fromSymbol: z.enum(["QMS", "WQMS", "USDC", "USDT", "WETH", "WBTC"]).optional(),
        toSymbol: z.enum(["QMS", "WQMS", "USDC", "USDT", "WETH", "WBTC"]).optional(),
      })
      .optional(),
  }),
  z.object({
    tool: z.literal("prompt_add_contact"),
  }),
  z.object({
    tool: z.literal("quote_swap"),
    args: z.object({
      amount: qmsAmountSchema,
      fromSymbol: z.enum(["QMS", "WQMS", "USDC", "USDT", "WETH", "WBTC"]),
      toSymbol: z.enum(["QMS", "WQMS", "USDC", "USDT", "WETH", "WBTC"]),
    }),
  }),
  z.object({
    tool: z.literal("add_contact"),
    args: z.object({
      name: z.string().trim().min(1).max(48),
      address: evmAddressSchema,
    }),
  }),
  z.object({
    tool: z.literal("run_quantum_circuit"),
    args: z.object({
      preset: z.enum(["superposition", "bell", "ghz", "interference"]).default("bell"),
    }),
  }),
  z.object({
    tool: z.literal("explain_topic"),
    args: z.object({
      topic: z.enum([
        "ml_dsa_44",
        "hybrid_finality",
        "quantum_resistant_wallet",
        "shors_algorithm",
        "grovers_algorithm",
        "qubo_pouw",
        "latest_finalized_block",
      ]),
    }),
  }),
]);

export type ValidatedAiTool = z.infer<typeof aiToolCallSchema>;

export const KNOWLEDGE_BASE: Record<string, string> = {
  ml_dsa_44: `**ML-DSA-44 (Module-Lattice-Based Digital Signature Algorithm)** is NIST's FIPS 204 standardized post-quantum signature scheme derived from CRYSTALS-Dilithium (Security Category 2).

- **Why lattice-based?** Its hardness relies on the Module Learning With Errors (MLWE) and Module Short Integer Solution (MSIS) problems, which have no known efficient quantum speedup via Shor's algorithm.
- **vs. Ed25519:** Ed25519 is fast with compact 64-byte signatures, but relies on the discrete logarithm problem over Curve25519, which a sufficiently large fault-tolerant quantum computer running Shor's algorithm could break. ML-DSA-44 uses larger keys/signatures (public key ~1,312 B, signature ~2,420 B) in exchange for quantum resistance.
- **Hybrid strength:** Pairing ML-DSA-44 with Ed25519 ensures security holds even if an unexpected mathematical flaw were discovered in one scheme.`,

  hybrid_finality: `**QMS Hybrid Finality (ML-DSA-44 + Ed25519)** secures finalized blocks at the **protocol finality layer** using dual verification — both the classical **Ed25519** signature and the post-quantum **ML-DSA-44** signature must verify.

**Important Distinction:** Protocol-level post-quantum finality protects block finality consensus, **not** every individual user EVM wallet signature. Ordinary EVM externally owned accounts (EOAs) still sign transactions using classical secp256k1 ECDSA.`,

  quantum_resistant_wallet: `**Honest answer: No — not yet at the user-account signing layer.**

If you connect a standard EVM wallet (like MetaMask or Rabby), your account uses classical **secp256k1 ECDSA** signatures for transaction signing.

- **Protected by QMS protocol today:** Block finality uses hybrid **ML-DSA-44 + Ed25519** dual verification.
- **Not yet quantum-resistant:** Standard user EOA transaction signing and exposed secp256k1 public keys after spending from an address.

QubitX will never falsely label an ordinary EVM wallet as "quantum-safe."`,

  shors_algorithm: `**Shor's Algorithm** (1994) is a quantum algorithm that factors large integers and solves discrete logarithms in polynomial time.

- **Impact:** A sufficiently large, fault-tolerant quantum computer running Shor's algorithm could break RSA, Diffie-Hellman, ECDSA (secp256k1), and Ed25519 by deriving private keys from public keys.
- **Current status:** Today's quantum hardware does not have the logical qubit count or error rates required to break secp256k1, but blockchain migration takes years — which is why NIST standardized ML-DSA (FIPS 204) and why QMS adopts hybrid finality now.`,

  grovers_algorithm: `**Grover's Algorithm** (1996) provides a **quadratic** speedup for unstructured search ($O(\\sqrt{N})$ instead of $O(N)$).

- **Impact:** Effectively halves the symmetric security bit-strength of hash functions and block ciphers (e.g., AES-128 ≈ 64-bit quantum resistance; SHA-256 preimage resistance ≈ 128-bit quantum resistance).
- **Mitigation:** Doubling output/key sizes (AES-256, SHA-256/SHA-3) maintains strong security against Grover's algorithm.`,

  qubo_pouw: `**Proof-of-Useful-Work (PoUW) & QUBO**

QMS consensus replaces arbitrary SHA-256 hash grinding with solving **Quadratic Unconstrained Binary Optimization (QUBO)** problems of the form $\\min_x x^T Q x$ where $x_i \\in \\{0, 1\\}$.

- Real-world tasks (routing, scheduling, portfolio selection) can be formulated as QUBO matrices.
- Try the **Quantum Optimization Playground** in QubitX's Quantum Hub to solve small local educational QUBO instances — note that local browser runs are educational demonstrations, **not** mining submissions to QMS.`,

  latest_finalized_block: `Finality on QMS Testnet represents blocks verified under the network's finality rules (hybrid ML-DSA-44 + Ed25519 at the protocol layer). Check the **Block Explorer** or ask me to fetch network status to see the live RPC finalized head (if exposed by the RPC node). Ordinary JSON-RPC nodes may not expose QMS-specific signature payloads — verify directly on **QMSScan**.`,
};

type SupportedTokenSymbol = "QMS" | "WQMS" | "USDC" | "USDT" | "WETH" | "WBTC";

const TOKEN_ALIAS_MAP: Record<string, SupportedTokenSymbol> = {
  qms: "QMS",
  qsm: "QMS",
  qms1: "QMS",
  wqms: "WQMS",
  wqsm: "WQMS",
  usdc: "USDC",
  udsc: "USDC",
  ucdc: "USDC",
  uscd: "USDC",
  usd: "USDC",
  usdt: "USDT",
  ustd: "USDT",
  utdt: "USDT",
  udst: "USDT",
  tether: "USDT",
  weth: "WETH",
  eth: "WETH",
  ether: "WETH",
  weht: "WETH",
  wbtc: "WBTC",
  btc: "WBTC",
  bitcoin: "WBTC",
  wtbc: "WBTC",
};

function extractTokensFuzzy(text: string): SupportedTokenSymbol[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const found: SupportedTokenSymbol[] = [];
  for (const w of words) {
    const mapped = TOKEN_ALIAS_MAP[w];
    if (mapped && !found.includes(mapped)) {
      found.push(mapped);
    }
  }
  return found;
}

/**
 * Flexible, validated multilingual natural-language command parser
 * (English, Hinglish, Hindi Devanagari, Spanish/French keywords + token typo tolerance).
 * Never fabricates AI intelligence or bypasses wallet approval.
 */
const CONTACT_STOP_WORDS = new Set([
  "this", "that", "address", "addr", "wallet", "account", "here", "my", "the",
  "me", "payment", "money", "crypto", "tokens", "token", "coin", "qms",
  "ko", "pe", "par", "wala", "is", "ye", "yeh", "wo", "woh", "plz", "please",
  "to", "for", "a", "an", "on", "in", "kar", "karo", "karde", "kardo", "do", "de",
  "dedo", "bhej", "bhejo", "bhejna", "bhejdo", "bhai", "yaar", "please",
]);

export function parseLocalCommand(rawPrompt: string): ValidatedAiTool | null {
  const text = rawPrompt.trim();
  const lower = text.toLowerCase();

  // Helper: extract any valid 42-char EVM address anywhere in the message
  const anyAddressMatch = text.match(/0x[a-fA-F0-9]{40}/);
  const foundAddress = anyAddressMatch?.[0];

  // Helper: extract first positive decimal number anywhere outside 0x addresses
  const textWithoutAddr = text.replace(/0x[a-fA-F0-9]+/g, " ");
  const amountMatch = textWithoutAddr.match(/\b([0-9]+(?:\.[0-9]{1,18})?)\b/);
  const foundAmount = amountMatch?.[1];

  const hasAddContactIntent =
    /\b(?:add|save|create|new|jodo|jod)\s+(?:a\s+)?contact\b/i.test(lower) ||
    /\bsave\s+[a-zA-Z0-9_-]{1,32}\s+(?:as|with|address)\s*0x/i.test(lower) ||
    /संपर्क|कांटेक्ट|सेव/.test(text);

  // 1. Add contact with address anywhere
  if (hasAddContactIntent && foundAddress) {
    const cleaned = textWithoutAddr
      .replace(/\b(?:add|save|create|new|contact|as|with|address|wallet|addr|to|for|karo|do)\b/gi, " ")
      .replace(/[^a-zA-Z0-9_-]/g, " ")
      .trim()
      .split(/\s+/)
      .filter((w) => w && !CONTACT_STOP_WORDS.has(w.toLowerCase()));
    const name = cleaned[0];
    if (name) {
      const parsed = aiToolCallSchema.safeParse({
        tool: "add_contact",
        args: { name, address: foundAddress },
      });
      if (parsed.success) return parsed.data;
    }
    return { tool: "prompt_add_contact" };
  }
  if (hasAddContactIntent) {
    return { tool: "prompt_add_contact" };
  }

  // 2. Send / Transfer / Pay / Bhej / Hindi / Spanish / French intent
  const hasSendIntent =
    /\b(?:send|transfer|pay|bhej|bhejo|bhejna|bhejdo|enviar|transfiere|envoyer|mandar)\b/i.test(lower) ||
    /भेज|भेजो|भेजना|ट्रांसफर|पेमेंट/.test(text);
  if (hasSendIntent) {
    if (foundAddress && foundAmount) {
      const parsed = aiToolCallSchema.safeParse({
        tool: "prepare_send_qms",
        args: { amount: foundAmount, to: foundAddress },
      });
      if (parsed.success) return parsed.data;
    }
    if (foundAddress) {
      return {
        tool: "prompt_send",
        args: { to: foundAddress, amount: foundAmount || "0.1" },
      };
    }
    const nameAfterTo = textWithoutAddr.match(/\b(?:to|ko|for)\s+([a-zA-Z][a-zA-Z0-9_-]{0,31})\b/i);
    if (nameAfterTo && !CONTACT_STOP_WORDS.has(nameAfterTo[1].toLowerCase()) && foundAmount) {
      const parsed = aiToolCallSchema.safeParse({
        tool: "prepare_send_by_name",
        args: { amount: foundAmount, contactName: nameAfterTo[1] },
      });
      if (parsed.success) return parsed.data;
    }
    return {
      tool: "prompt_send",
      args: { amount: foundAmount || "0.1" },
    };
  }

  // 3. Swap / Exchange / Convert / Badlo / Hindi / Spanish / French (with typo tolerance like "udsc" -> USDC!)
  const hasSwapIntent =
    /\b(?:swap|swp|exchange|convert|trade|change|badlo|badal|cambiar|échanger|trocar)\b/i.test(lower) ||
    /स्वैप|बदल|बदलो|कन्वर्ट|एक्सचेंज/.test(text);
  if (hasSwapIntent) {
    const tokensFound = extractTokensFuzzy(textWithoutAddr);
    const fromSymbol = tokensFound[0] ?? "QMS";
    const toSymbol = tokensFound[1] ?? (fromSymbol === "QMS" ? "USDC" : "QMS");
    if (foundAmount && tokensFound.length >= 2) {
      const parsed = aiToolCallSchema.safeParse({
        tool: "quote_swap",
        args: { amount: foundAmount, fromSymbol, toSymbol },
      });
      if (parsed.success) return parsed.data;
    }
    return {
      tool: "prompt_swap",
      args: {
        amount: foundAmount || "1",
        fromSymbol,
        toSymbol,
      },
    };
  }

  if (/\b(portfolio|assets|tokens|holdings|mere\s+token|mera\s+portfolio)\b/i.test(lower) || /पोर्टफोलियो|टोकन/.test(text)) {
    return { tool: "open_portfolio" };
  }

  // 4. Live Price lookup in English / Hinglish / Hindi / Spanish ("btc price", "eth kitne ka hai", "sol ki kimat", "price of doge")
  const hasPriceIntent =
    /\b(?:price|rate|cost|value|worth|kitne\s*ka|kitna\s*hai|kimat|keemat|btao|batao|precio|prix)\b/i.test(lower) ||
    /प्राइस|कीमत|रेट|भाव|कितने\s*का/.test(text);
  const HindiCoinMap: Array<[RegExp, string]> = [
    [/बिटकॉइन|बीटीसी/i, "btc"],
    [/इथेरियम|एथेरियम/i, "eth"],
    [/सोलाना/i, "sol"],
    [/डोज़|डॉगकॉइन/i, "doge"],
    [/क्यूएमएस/i, "qms"],
  ];
  const priceStop = new Set([
    "what", "is", "the", "of", "current", "live", "latest", "today", "price", "prices",
    "rate", "cost", "value", "worth", "in", "usd", "inr", "ka", "ki", "ke", "hai",
    "batao", "btao", "tell", "me", "check", "show", "get", "coin", "crypto", "token",
    "kitne", "kitna", "kimat", "keemat", "and", "aur", "vs", "precio", "prix", "please",
    "plz", "lasted", "abhi", "aaj", "kya", "chal", "raha",
  ]);
  if (hasPriceIntent) {
    const coins: string[] = [];
    for (const [re, sym] of HindiCoinMap) {
      if (re.test(text) && !coins.includes(sym)) coins.push(sym);
    }
    const tokens = lower
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !priceStop.has(w) && !/^\d+$/.test(w));
    for (const tok of tokens) {
      if (!coins.includes(tok)) coins.push(tok);
      if (coins.length >= 4) break;
    }
    if (coins.length > 0) {
      return { tool: "get_price", args: { coins } };
    }
    return { tool: "get_price", args: { coins: ["btc", "eth"] } };
  }
  if (/\b(contacts?|address\s+book|saved\s+address)\b/i.test(lower) || /संपर्क|कांटेक्ट/.test(text)) {
    return { tool: "open_contacts" };
  }
  if (/\b(balance|bal|kitna|kitne|paise|saldo|solde)\b/i.test(lower) || /बैलेंस|कितना|कितने/.test(text)) {
    return { tool: "get_balance" };
  }
  if (/\b(tx|txs|transactions?|history|activity|record|ledger|historial|historique|itihaas|len\s*den)\b/i.test(lower) || /इतिहास|हिस्ट्री|ट्रांजैक्शन|लेनदेन/.test(text)) {
    return { tool: "get_transactions" };
  }
  if (/\b(network|status|latency|gas\s+price|chain\s+id|activity)\b/i.test(lower) || /नेटवर्क|स्टेटस/.test(text)) {
    return { tool: "get_network_status" };
  }
  if (/\b(latest\s+block|finalized\s+block|explain.*block|current\s+block|block)\b/i.test(lower) || /ब्लॉक/.test(text)) {
    return { tool: "get_latest_block" };
  }
  if (/\b(circuit|bell\s+state|ghz|superposition|run.*quantum)\b/i.test(lower)) {
    const preset = lower.includes("ghz")
      ? "ghz"
      : lower.includes("interference")
        ? "interference"
        : lower.includes("superposition")
          ? "superposition"
          : "bell";
    return { tool: "run_quantum_circuit", args: { preset } };
  }
  if (/ml[- ]?dsa|dilithium|lattice/.test(lower)) {
    return { tool: "explain_topic", args: { topic: "ml_dsa_44" } };
  }
  if (/hybrid|ed25519/.test(lower)) {
    return { tool: "explain_topic", args: { topic: "hybrid_finality" } };
  }
  if (/quantum[- ]?(safe|resistant)|is my wallet|surakshit/.test(lower)) {
    return { tool: "explain_topic", args: { topic: "quantum_resistant_wallet" } };
  }
  if (/shor/.test(lower)) {
    return { tool: "explain_topic", args: { topic: "shors_algorithm" } };
  }
  if (/grover/.test(lower)) {
    return { tool: "explain_topic", args: { topic: "grovers_algorithm" } };
  }
  if (/qubo|pouw|useful[- ]?work|mining/.test(lower)) {
    return { tool: "explain_topic", args: { topic: "qubo_pouw" } };
  }

  return null;
}

export const AI_SUGGESTED_PROMPTS = [
  "Check my QMS balance.",
  "Show my latest transactions.",
  "Explain the latest finalized block.",
  "Explain ML-DSA-44.",
  "Is my wallet quantum resistant?",
  "Explain Shor's algorithm.",
  "Run a simple quantum circuit.",
  "Show QMS network activity.",
];

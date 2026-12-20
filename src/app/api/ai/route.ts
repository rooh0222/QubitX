import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parseLocalCommand, KNOWLEDGE_BASE } from "@/lib/ai/tools";

const aiRequestSchema = z.object({
  message: z.string().trim().min(1).max(600),
  context: z
    .object({
      connected: z.boolean().optional(),
      address: z.string().optional(),
      balanceQms: z.string().nullable().optional(),
      chainId: z.number().nullable().optional(),
      latestBlock: z.string().nullable().optional(),
      finalizedBlock: z.string().nullable().optional(),
    })
    .optional(),
});

const SYSTEM_PROMPT = `You are Qubit AI, the integrated assistant inside QubitX — an AI-Powered Quantum-Ready Web3 Wallet & Quantum Computing Hub on QMS Testnet (Chain ID 19480).
Rules:
1. Be concise, accurate, and scientifically honest.
2. NEVER pretend to execute transactions or sign messages. Financial transfers always require a validated preview and explicit user approval in their connected wallet.
3. NEVER claim that ordinary EVM wallets (MetaMask/Rabby using secp256k1) are quantum-resistant. QMS uses hybrid ML-DSA-44 + Ed25519 at the protocol FINALITY layer, which is distinct from user transaction signing.
4. NEVER fabricate balances, block numbers, prices, or transaction histories. Use only the provided context.
5. Local QUBO optimization and circuit simulation in QubitX are classical browser simulations, not real quantum hardware or QMS mining jobs.`;

export async function GET() {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());
  return NextResponse.json({
    mode: hasGemini || hasOpenAi ? "llm" : "local",
    provider: hasGemini ? "Gemini" : hasOpenAi ? "OpenAI" : "Local Command Engine",
    configured: hasGemini || hasOpenAi,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = aiRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { message, context } = parsed.data;
    const localTool = parseLocalCommand(message);

    // Check server-side LLM configuration
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openAiKey = process.env.OPENAI_API_KEY?.trim();

    // Always route explicit financial/tool actions through deterministic tool validation first
    if (
      localTool &&
      localTool.tool !== "explain_topic"
    ) {
      return NextResponse.json({
        mode: geminiKey || openAiKey ? "llm" : "local",
        tool: localTool,
        reply: null,
      });
    }

    // If Gemini API key is configured server-side
    if (geminiKey) {
      const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `Wallet context: ${JSON.stringify(context ?? {})}\n\nUser question: ${message}`,
                  },
                ],
              },
            ],
            generationConfig: { temperature: 0.3, maxOutputTokens: 512 },
          }),
          signal: AbortSignal.timeout(12_000),
        }
      );

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return NextResponse.json({ mode: "llm", provider: "Gemini", tool: null, reply: text });
        }
      }
    }

    // If OpenAI API key is configured server-side
    if (openAiKey) {
      const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          max_tokens: 512,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            {
              role: "user",
              content: `Wallet context: ${JSON.stringify(context ?? {})}\n\nUser question: ${message}`,
            },
          ],
        }),
        signal: AbortSignal.timeout(12_000),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) {
          return NextResponse.json({ mode: "llm", provider: "OpenAI", tool: null, reply: text });
        }
      }
    }

    // Honest Local Command Mode fallback
    if (localTool && localTool.tool === "explain_topic") {
      return NextResponse.json({
        mode: "local",
        provider: "Local Command Engine",
        tool: localTool,
        reply: KNOWLEDGE_BASE[localTool.args.topic] ?? "Topic unavailable.",
      });
    }

    return NextResponse.json({
      mode: "local",
      provider: "Local Command Engine",
      tool: null,
      reply:
        "I am running in **Local Command Mode** (no server-side AI API key is configured). Try one of the validated commands:\n\n- `Check my QMS balance`\n- `Show my latest transactions`\n- `Show QMS network activity`\n- `Explain the latest finalized block`\n- `Send 1 QMS to 0x...` (prepares a preview only; never auto-sends)\n- `Explain ML-DSA-44` / `Shor's algorithm` / `Grover's algorithm`\n- `Is my wallet quantum resistant?`\n- `Run a simple quantum circuit`",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to process AI request.",
      },
      { status: 500 }
    );
  }
}

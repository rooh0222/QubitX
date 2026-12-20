import { z } from "zod";
import { getAddress, isAddress, parseEther } from "viem";

export const evmAddressSchema = z
  .string()
  .trim()
  .refine((val) => isAddress(val, { strict: false }), {
    message: "Enter a valid EVM address (0x followed by 40 hex characters).",
  })
  .transform((val) => getAddress(val) as `0x${string}`);

export const txHashSchema = z
  .string()
  .trim()
  .regex(/^0x[a-fA-F0-9]{64}$/, "Enter a valid 66-character transaction hash.");

export const qmsAmountSchema = z
  .string()
  .trim()
  .min(1, "Enter an amount.")
  .refine((val) => /^\d+(\.\d{1,18})?$/.test(val), {
    message: "Amount must be a positive number with up to 18 decimal places.",
  })
  .refine(
    (val) => {
      try {
        return parseEther(val) > 0n;
      } catch {
        return false;
      }
    },
    { message: "Amount must be greater than 0 QMS." }
  );

export const sendFormSchema = z.object({
  to: evmAddressSchema,
  amount: qmsAmountSchema,
});

export const contactSchema = z.object({
  id: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(1, "Contact name is required.")
    .max(48, "Name must be 48 characters or fewer."),
  address: evmAddressSchema,
  note: z.string().trim().max(120, "Note must be 120 characters or fewer.").optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export const contactListSchema = z.array(contactSchema);

export const customRpcSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val === "") return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      } catch {
        return false;
      }
    },
    { message: "RPC URL must use https:// (or localhost for local development)." }
  );

export const preferencesSchema = z.object({
  reducedMotion: z.boolean().default(false),
  highContrast: z.boolean().default(false),
  customRpcUrl: customRpcSchema.default(""),
  saveAiHistory: z.boolean().default(true),
  autoRefreshSeconds: z.number().int().min(10).max(120).default(20),
});

export const gateOpSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["X", "Y", "Z", "H", "S", "T", "CNOT"]),
  target: z.number().int().min(0).max(4),
  control: z.number().int().min(0).max(4).optional(),
  step: z.number().int().min(0).max(32),
});

export const savedCircuitSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(48),
  numQubits: z.number().int().min(1).max(5),
  gates: z.array(gateOpSchema).max(64),
  updatedAt: z.number(),
});

export const savedCircuitListSchema = z.array(savedCircuitSchema);

export function validateSendInput(to: string, amount: string) {
  return sendFormSchema.safeParse({ to, amount });
}

export function validateAddress(addr: string) {
  return evmAddressSchema.safeParse(addr);
}

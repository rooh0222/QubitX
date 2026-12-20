import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-[#151C27] border border-[rgba(148,163,184,0.14)] shadow-[0_8px_32px_rgba(0,0,0,0.28)]",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col space-y-1 p-5 pb-3", className)}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("text-base font-semibold tracking-tight text-white", className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-xs text-[#A5B4C5] leading-relaxed", className)} {...props} />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 pt-2", className)} {...props} />;
}

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "error" | "indigo" | "emerald";
  className?: string;
}) {
  const styles: Record<string, string> = {
    default: "bg-[#1B2633] text-[#A5B4C5] border-[rgba(148,163,184,0.18)]",
    emerald: "bg-[#00D4AA]/12 text-[#00D4AA] border-[#00D4AA]/30",
    success: "bg-[#10B981]/12 text-[#34D399] border-[#10B981]/30",
    warning: "bg-[#F59E0B]/12 text-[#FBBF24] border-[#F59E0B]/30",
    error: "bg-[#EF4444]/12 text-[#FCA5A5] border-[#EF4444]/30",
    indigo: "bg-[#6366F1]/14 text-[#A5B4FC] border-[#6366F1]/32",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-[#1B2633]/80",
        className
      )}
    />
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "h-10 w-full rounded-xl bg-[#0D131D] border border-[rgba(148,163,184,0.18)] px-3.5 text-sm text-white placeholder:text-[#718096] focus:border-[#00D4AA]/60 focus:outline-none focus:ring-2 focus:ring-[#00D4AA]/20 transition-colors disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full rounded-xl bg-[#0D131D] border border-[rgba(148,163,184,0.18)] px-3.5 py-2.5 text-sm text-white placeholder:text-[#718096] focus:border-[#00D4AA]/60 focus:outline-none focus:ring-2 focus:ring-[#00D4AA]/20 transition-colors disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

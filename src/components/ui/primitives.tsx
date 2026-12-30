import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-[#081122]/85 backdrop-blur-md border border-[rgba(147,197,253,0.16)] shadow-[0_16px_44px_-22px_rgba(2,6,23,0.8)]",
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
      className={cn("text-base font-semibold tracking-[-0.02em] text-white", className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-xs text-[#94A8C4] leading-relaxed", className)} {...props} />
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
    default: "bg-[#111E36] text-[#B8C7DC] border-[rgba(147,197,253,0.2)]",
    emerald: "bg-[#2563EB]/20 text-[#93C5FD] border-[#60A5FA]/35",
    success: "bg-[#10B981]/15 text-[#6EE7B7] border-[#10B981]/30",
    warning: "bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/30",
    error: "bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/30",
    indigo: "bg-[#6366F1]/15 text-[#C7D2FE] border-[#818CF8]/30",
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
        "animate-pulse rounded-lg bg-[#13223D]/80",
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
      "h-10 w-full rounded-xl bg-[#050B16] border border-[rgba(147,197,253,0.2)] px-3.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#60A5FA]/70 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 transition-colors disabled:opacity-50",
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
      "w-full rounded-xl bg-[#050B16] border border-[rgba(147,197,253,0.2)] px-3.5 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#60A5FA]/70 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 transition-colors disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

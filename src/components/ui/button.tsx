import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#04070F] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99]",
  {
    variants: {
      variant: {
        primary:
          "bg-gradient-to-r from-[#60A5FA] via-[#3B82F6] to-[#1D4ED8] text-white font-semibold shadow-[0_10px_28px_-10px_rgba(37,99,235,0.65)] hover:brightness-110",
        secondary:
          "bg-[#16223B] text-white border border-[rgba(148,163,184,0.2)] hover:border-[#60A5FA]/50 hover:bg-[#1E2E4F]",
        outline:
          "bg-transparent text-white border border-[rgba(148,163,184,0.26)] hover:border-[#60A5FA]/60 hover:bg-[#0E172A]",
        ghost:
          "bg-transparent text-[#A8B8D0] hover:text-white hover:bg-[#16223B]/70",
        danger:
          "bg-[#EF4444]/15 text-[#FCA5A5] border border-[#EF4444]/35 hover:bg-[#EF4444]/25",
      },
      size: {
        sm: "h-8 px-3 text-xs rounded-lg",
        md: "h-10 px-4 text-sm",
        lg: "h-11 px-5 text-sm font-semibold",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

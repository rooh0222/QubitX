import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4AA]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D14] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99]",
  {
    variants: {
      variant: {
        primary:
          "bg-quantum-btn text-[#061014] font-semibold shadow-glow-emerald hover:brightness-110",
        secondary:
          "bg-[#1B2633] text-white border border-[rgba(148,163,184,0.18)] hover:border-[#00D4AA]/40 hover:bg-[#223041]",
        outline:
          "bg-transparent text-white border border-[rgba(148,163,184,0.22)] hover:border-[#00D4AA]/50 hover:bg-[#151C27]",
        ghost:
          "bg-transparent text-[#A5B4C5] hover:text-white hover:bg-[#1B2633]/70",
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

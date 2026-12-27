import React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "navy";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  isLoading?: boolean;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-[#2864A8] text-white hover:bg-[#163A5F] focus-visible:ring-[#2864A8]/40 border border-transparent shadow-xs",
  navy:
    "bg-[#102A43] text-white hover:bg-[#163A5F] focus-visible:ring-[#102A43]/40 border border-transparent shadow-xs",
  secondary:
    "bg-[#DCEAF7] text-[#102A43] hover:bg-[#c8def2] focus-visible:ring-[#2864A8]/30 border border-transparent",
  outline:
    "bg-white text-[#102A43] border border-[#E2E8F0] hover:border-[#6E91B8] hover:bg-[#F1F6FB] focus-visible:ring-[#2864A8]/30",
  ghost:
    "bg-transparent text-[#263746] hover:bg-[#F1F6FB] hover:text-[#102A43] border border-transparent",
  danger:
    "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500/30 border border-transparent",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm rounded-lg gap-2",
  lg: "h-12 px-6 text-[15px] rounded-lg gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 disabled:opacity-55 disabled:pointer-events-none cursor-pointer",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className
        )}
        {...props}
      >
        {isLoading && (
          <span
            className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin"
            aria-hidden="true"
          />
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

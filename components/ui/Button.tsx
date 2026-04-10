import { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

const variantStyles = {
  primary:
    "bg-accent text-white hover:bg-accent/90 border border-accent",
  secondary:
    "bg-surface text-text hover:bg-bg border border-border",
  ghost:
    "bg-transparent text-muted hover:bg-bg hover:text-text border border-transparent",
  danger:
    "bg-red text-white hover:bg-red/90 border border-red",
};

const sizeStyles = {
  sm: "text-xs px-2.5 py-1.5 rounded-md",
  md: "text-sm px-3.5 py-2 rounded-lg",
  lg: "text-sm px-5 py-2.5 rounded-lg",
};

export default function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

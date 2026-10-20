type BadgeVariant = "purple" | "cyan" | "success" | "warning" | "error" | "muted";

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClass: Record<BadgeVariant, string> = {
  purple: "badge-purple",
  cyan: "badge-cyan",
  success: "badge-success",
  warning: "badge-warning",
  error: "badge-error",
  muted: "badge-muted",
};

export function Badge({ children, variant = "purple", className = "" }: BadgeProps) {
  return (
    <span className={["badge", variantClass[variant], className].filter(Boolean).join(" ")}>
      {children}
    </span>
  );
}

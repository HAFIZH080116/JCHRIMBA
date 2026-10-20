import type { HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  /** Adds a hover lift effect */
  hoverable?: boolean;
  /** Adds a subtle purple glow on hover */
  glow?: boolean;
  padding?: "sm" | "md" | "lg" | "none";
}

const paddingMap = {
  none: "0",
  sm: "1rem",
  md: "1.5rem",
  lg: "2rem",
};

export function Card({
  children,
  hoverable = false,
  glow = false,
  padding = "md",
  className = "",
  style,
  ...props
}: CardProps) {
  return (
    <div
      className={[
        "card",
        hoverable ? "card-hoverable" : "",
        glow ? "card-glow" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ padding: paddingMap[padding], ...style }}
      {...props}
    >
      {children}
    </div>
  );
}

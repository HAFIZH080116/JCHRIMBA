interface ProgressBarProps {
  value: number; // 0-100
  label?: string;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  id?: string;
}

const sizeHeights = { sm: "4px", md: "6px", lg: "10px" };

export function ProgressBar({
  value,
  label,
  showLabel = false,
  size = "md",
  id,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div>
      {(showLabel || label) && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "0.5rem",
            fontSize: "0.875rem",
          }}
        >
          {label && (
            <span style={{ color: "var(--color-text-secondary)" }}>{label}</span>
          )}
          {showLabel && (
            <span style={{ color: "var(--color-text-muted)", marginLeft: "auto" }}>
              {clamped}%
            </span>
          )}
        </div>
      )}
      <div
        className="progress-bar"
        style={{ height: sizeHeights[size] }}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Progres"}
        id={id}
      >
        <div
          className="progress-bar-fill"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

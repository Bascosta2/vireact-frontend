import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface NotificationToggleProps {
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
  /** Optional icon shown in a tile to the left of the text. */
  icon?: ReactNode;
  /** Kept for older callers; the toggle always uses the dark app tokens now. */
  variant?: "light" | "dark";
}

/** One switch row in Settings > Notifications. The whole row is labelled by its title and description. */
export const NotificationToggle = ({ title, description, enabled, onToggle, icon }: NotificationToggleProps) => {
  const titleId = useId();
  const descId = useId();

  return (
    <div className="flex items-center gap-4 border-b border-line py-4 last:border-b-0">
      {icon && (
        <span aria-hidden="true" className="shrink-0 text-fg-muted">
          {icon}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p id={titleId} className="text-sm font-semibold text-fg">
          {title}
        </p>
        <p id={descId} className="mt-0.5 text-sm text-fg-muted">
          {description}
        </p>
      </div>

      <button
        onClick={onToggle}
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="app-focus grid size-11 shrink-0 place-items-center rounded"
      >
        <span className={cn("flex h-5 w-9 items-center rounded-full border px-0.5 transition-colors duration-150",
          enabled ? "justify-end border-fg bg-fg" : "border-fg-muted bg-surface-raised")}>
          <span className={cn("size-3.5 rounded-full", enabled ? "bg-canvas" : "bg-fg-muted")} />
        </span>
      </button>
    </div>
  );
};

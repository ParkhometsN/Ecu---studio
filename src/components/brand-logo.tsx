import nissanLogo from "../assets/brands/nissan.svg";
import { cn } from "../lib/utils";

export function BrandLogo({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  if (/^(nissan|ниссан)(?:\s|$)/i.test(name.trim()))
    return (
      <img
        src={nissanLogo}
        alt="Nissan"
        className={cn("h-10 w-14 shrink-0 object-contain", className)}
      />
    );
  return (
    <span
      aria-label={name}
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-sm font-medium",
        className,
      )}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

import { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

export function GlassCard({
  title,
  subtitle,
  right,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={twMerge(
        "rounded-3xl border border-white/10 bg-white/5 shadow-glass backdrop-blur-2xl",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <div className="text-sm font-semibold">{title}</div>
          {subtitle ? (
            <div className="mt-1 text-xs text-white/55">{subtitle}</div>
          ) : null}
        </div>
        {right ? <div>{right}</div> : null}
      </div>
      <div className="px-5 pb-5 pt-4">{children}</div>
    </div>
  );
}


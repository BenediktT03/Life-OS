import { useEffect, useRef, useState } from "react";

export type PillOption = { value: string; label: string; sub?: string };

export function PillSelect({
  value,
  options,
  onChange,
  placeholder = "Select…",
}: {
  value: string;
  options: PillOption[];
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        className="w-full rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/85 hover:bg-white/10 flex items-center justify-between gap-3"
      >
        <div className="min-w-0 text-left">
          <div className="truncate">
            {selected ? selected.label : <span className="text-white/45">{placeholder}</span>}
          </div>
          {selected?.sub ? (
            <div className="text-[11px] text-white/45 truncate">{selected.sub}</div>
          ) : null}
        </div>
        <div className="text-white/60">▾</div>
      </button>

      {open ? (
        <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-2xl border border-white/10 bg-black/60 backdrop-blur-2xl shadow-glass">
          <div className="max-h-64 overflow-auto p-1">
            {options.map((o) => {
              const active = o.value === value;
              return (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className={[
                    "w-full rounded-xl px-3 py-2 text-left text-sm",
                    active ? "bg-white/12 text-white" : "text-white/80 hover:bg-white/8",
                  ].join(" ")}
                >
                  <div className="truncate">{o.label}</div>
                  {o.sub ? <div className="text-[11px] text-white/45 truncate">{o.sub}</div> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}


type Option<T extends string> = { value: T; label: string };

export function Segmented<T extends string>(props: {
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
}) {
  const { value, options, onChange } = props;

  return (
    <div className="inline-flex items-center rounded-full border border-white/12 bg-white/7 p-1">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={[
              "rounded-full px-3 py-1.5 text-xs transition border",
              active
                ? "bg-white/18 border-white/20 text-white shadow-[0_8px_20px_rgba(0,0,0,.35)]"
                : "bg-transparent border-transparent text-white/60 hover:text-white/85 hover:bg-white/10",
            ].join(" ")}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

import { motion } from "framer-motion";

export function ProgressRing(props: {
  done: number;
  total: number;
  size?: number; // px
  stroke?: number;
  label?: string;
}) {
  const { done, total, size = 120, stroke = 10, label = "Today" } = props;

  const pct = total <= 0 ? 0 : Math.max(0, Math.min(1, done / total));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = c * (1 - pct);

  return (
    <div className="flex items-center gap-4">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="block">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="rgba(239,68,68,0.55)" // red (not done)
            strokeWidth={stroke}
            fill="transparent"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="rgba(34,197,94,0.95)" // green (done)
            strokeWidth={stroke}
            fill="transparent"
            strokeLinecap="round"
            strokeDasharray={c}
            animate={{ strokeDashoffset: dash }}
            initial={{ strokeDashoffset: c }}
            transition={{ type: "spring", stiffness: 120, damping: 18 }}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>

        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center">
            <div className="text-xs text-white/55">{label}</div>
            <div className="text-xl font-semibold">{Math.round(pct * 100)}%</div>
            <div className="text-[11px] text-white/45">
              {done}/{total}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1">
        <div className="text-sm font-semibold">Completion</div>
        <div className="mt-1 text-[11px] text-white/55">
          Grün = erledigt, Rot = offen.
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-red-500/25">
          <motion.div
            className="h-full rounded-full bg-green-500/90"
            initial={{ width: 0 }}
            animate={{ width: `${Math.round(pct * 100)}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 18 }}
          />
        </div>
      </div>
    </div>
  );
}

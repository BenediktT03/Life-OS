import { NavLink } from "react-router-dom";
import {
  CalendarDays,
  Dumbbell,
  UtensilsCrossed,
  Wallet,
  Repeat2,
  LineChart,
  User2,
  LayoutGrid,
} from "lucide-react";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/workout", label: "Workout", icon: Dumbbell },
  { to: "/food", label: "Food", icon: UtensilsCrossed },
  { to: "/finance", label: "Finance", icon: Wallet },
  { to: "/routines", label: "Routines", icon: Repeat2 },
  { to: "/insights", label: "Insights", icon: LineChart },
  { to: "/profile", label: "Profile", icon: User2 },
];

export function Sidebar() {
  return (
    <aside className="h-full w-[260px] shrink-0 border-r border-white/10 bg-black/10 backdrop-blur-2xl">
      <div className="px-4 py-4">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3">
          <div className="text-sm font-semibold tracking-wide">LifeStack</div>
          <div className="text-[11px] text-white/55">Local-first Life OS</div>
        </div>
      </div>

      <nav className="px-2">
        {nav.map((n) => {
          const Icon = n.icon;
          return (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                [
                  "mb-1 flex items-center gap-3 rounded-2xl px-3 py-2 text-sm transition",
                  isActive
                    ? "border border-white/18 bg-white/12 text-white shadow-[0_12px_30px_rgba(0,0,0,.35)]"
                    : "text-white/70 hover:bg-white/6 hover:text-white/90",
                ].join(" ")
              }
            >
              <Icon size={18} className="opacity-80" />
              <span>{n.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto px-4 py-4">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] text-white/55">
          Shortcut: Ctrl+K (coming)
        </div>
      </div>
    </aside>
  );
}

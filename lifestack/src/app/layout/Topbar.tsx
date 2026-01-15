import { useLocation } from "react-router-dom";

function titleFor(pathname: string) {
  if (pathname.startsWith("/dashboard")) return "Dashboard";
  if (pathname.startsWith("/calendar")) return "Calendar";
  if (pathname.startsWith("/workout")) return "Workout";
  if (pathname.startsWith("/food")) return "Food";
  if (pathname.startsWith("/finance")) return "Finance";
  if (pathname.startsWith("/routines")) return "Routines";
  if (pathname.startsWith("/insights")) return "Insights";
  if (pathname.startsWith("/profile")) return "Profile";
  return "LifeStack";
}

export function Topbar() {
  const { pathname } = useLocation();
  const title = titleFor(pathname);

  return (
    <header className="h-14 shrink-0 border-b border-white/10 bg-black/5 backdrop-blur-2xl">
      <div className="flex h-full items-center justify-between px-4">
        <div>
          <div className="text-sm font-semibold">{title}</div>
          <div className="text-[11px] text-white/50">Local-first. Private. Fast.</div>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-full border border-white/10 bg-white/6 px-3 py-1 text-[11px] text-white/70">
            Ctrl+K
          </div>
        </div>
      </div>
    </header>
  );
}

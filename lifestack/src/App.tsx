import { AppRoutes } from "./app/routes";
import { ensureSeeded } from "./lib/init";
import { useEffect, useState } from "react";

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      await ensureSeeded();
      setReady(true);
    })();
  }, []);

  if (!ready) {
    return (
      <div className="h-screen w-screen grid place-items-center text-white/70">
        Loading…
      </div>
    );
  }

  return <AppRoutes />;
}

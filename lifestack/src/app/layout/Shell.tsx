import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function Shell() {
  return (
    <div className="h-screen w-screen overflow-hidden text-white">
      <div className="flex h-full">
        <Sidebar />
        <div className="flex h-full flex-1 flex-col overflow-hidden">
          <Topbar />
          <main className="flex-1 overflow-hidden">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

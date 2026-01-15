import { Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "./layout/Shell";

import { DashboardPage } from "../features/dashboard/DashboardPage";
import { CalendarPage } from "../features/calendar/CalendarPage";
import { WorkoutPage } from "../features/workout/WorkoutPage";
import { FoodPage } from "../features/food/FoodPage";
import { FinancePage } from "../features/finance/FinancePage";
import { RoutinesPage } from "../features/routines/RoutinesPage";
import { InsightsPage } from "../features/insights/InsightsPage";
import { ProfilePage } from "../features/profile/ProfilePage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/workout" element={<WorkoutPage />} />
        <Route path="/food" element={<FoodPage />} />
        <Route path="/finance" element={<FinancePage />} />
        <Route path="/routines" element={<RoutinesPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}

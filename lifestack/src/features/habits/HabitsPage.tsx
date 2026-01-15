import { motion } from "framer-motion";
import { GlassCard } from "../../components/GlassCard";

export function HabitsPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-5"
    >
      <GlassCard title="Habits" subtitle="Heatmap + Streaks folgt später">
        <div className="text-sm text-white/75">
          Später: Monats-Grid wie MindsetStack, rechts Analyse + Trends.
        </div>
      </GlassCard>
    </motion.div>
  );
}


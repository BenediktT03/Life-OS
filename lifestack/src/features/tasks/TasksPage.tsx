import { motion } from "framer-motion";
import { GlassCard } from "../../components/GlassCard";

export function TasksPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-5"
    >
      <GlassCard title="Tasks" subtitle="Backlog/Projekte folgt später">
        <div className="text-sm text-white/75">
          Fokus bleibt: Today zeigt maximal 5 Tasks, damit es schnell bleibt.
        </div>
      </GlassCard>
    </motion.div>
  );
}


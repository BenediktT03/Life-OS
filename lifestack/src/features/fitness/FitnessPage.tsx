import { motion } from "framer-motion";
import { GlassCard } from "../../components/GlassCard";

export function FitnessPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-5"
    >
      <GlassCard title="Fitness" subtitle="Sessions + Übungen + Sets (Sweetspot)">
        <div className="text-sm text-white/75">
          Du loggst “welche Übungen” schnell über Chips; Sets/Reps/Weight sind optional.
        </div>
      </GlassCard>
    </motion.div>
  );
}


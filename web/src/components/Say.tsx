import { AnimatePresence, motion } from "motion/react";

/** Text that slides out and in when it changes. */
export function Say({ children }: { children: string }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={children}
        className="say"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.22 } }}
        exit={{ opacity: 0, y: -5, transition: { duration: 0.1 } }}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

import { motion, useReducedMotion } from "motion/react";
export default function AuthFormMessage({
  message,
  kind = "error",
}: {
  message: string;
  kind?: "error" | "success" | "info";
}) {
  const reduced = useReducedMotion();
  if (!message) return null;
  return (
    <motion.div
      className={"auth-message " + kind}
      role={kind === "error" ? "alert" : "status"}
      initial={reduced ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {message}
    </motion.div>
  );
}

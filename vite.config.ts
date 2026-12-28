import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const hasAuthSettings = Boolean(
    env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY,
  );
  return {
    plugins: [react()],
    build: {
      rollupOptions: {
        output: {
          // Without settings, Vite removes the unused SDK; don't emit an empty chunk.
          manualChunks: hasAuthSettings
            ? (id: string) => {
                if (id.includes("/node_modules/@supabase/")) return "supabase";
              }
            : undefined,
        },
      },
    },
  };
});

import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    projects: [
      {
        test: {
          name: "unit",
          environment: "jsdom",
          include: [
            "{lib,app,components}/**/*.test.{ts,tsx}",
            "tests/**/*.test.ts",
          ],
          exclude: ["tests/integrasi/**/*.test.ts"],
          env: loadEnv("test", process.cwd(), ""),
          setupFiles: ["./tests/setup-unit.ts"],
          fileParallelism: false,
        },
      },
      {
        test: {
          name: "integrasi",
          include: ["tests/integrasi/**/*.test.ts"],
          environment: "node",
          env: loadEnv("test", process.cwd(), ""),
          setupFiles: ["./tests/setup-integrasi.ts"],
          fileParallelism: false,
          unstubGlobals: true,
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["lib/**/*.ts", "app/**/aksi.ts"],
      exclude: ["lib/prisma.ts", "lib/auth.ts"],
      reporter: ["text", "html"],
      thresholds: {
        lines: 70,
        branches: 60,
      },
    },
  },
});

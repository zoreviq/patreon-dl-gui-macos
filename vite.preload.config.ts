import { defineConfig } from "vite";

export default defineConfig((_env) => {
  return {
    build: {
      rollupOptions: {
        output: {
          format: "cjs",
          inlineDynamicImports: true,
          entryFileNames: "[name].cjs",
          chunkFileNames: "[name].cjs",
          assetFileNames: "[name].[ext]"
        }
      }
    }
  };
});

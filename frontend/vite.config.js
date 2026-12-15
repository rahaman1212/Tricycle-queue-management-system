import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.API_PROXY_TARGET || env.VITE_API_PROXY_TARGET || "http://localhost:5000";

  const apiProxy = {
    target,
    changeOrigin: true,
    configure(proxy) {
      proxy.on("error", (err, req, res) => {
        const message =
          `Cannot reach the backend API at ${target}. Start the backend with "npm run dev" in the backend folder.`;
        if (res && !res.headersSent) {
          if (typeof res.writeHead === "function") {
            res.writeHead(503, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ message }));
          } else if (typeof res.end === "function") {
            res.end();
          }
        }
        if (req?.url && !req.url.includes("/socket.io")) {
          console.warn(`[proxy] ${req.method || "GET"} ${req.url} -> ${err.code || err.message}`);
        }
      });
    },
  };

  const proxy = {
    "/api": { ...apiProxy },
    "/socket.io": { ...apiProxy, ws: true },
  };

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy,
    },
    preview: {
      port: 4173,
      proxy,
    },
  };
});

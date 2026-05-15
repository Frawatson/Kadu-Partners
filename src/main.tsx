import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { App } from "@/App";
import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/inter/index.css";
import "./index.css";

async function bootstrap() {
  // Start MSW in development unless explicitly disabled via
  // `VITE_USE_MSW=false` (e.g. when pointing at a real local backend
  // through `VITE_API_BASE_URL`).
  const mswEnabled = import.meta.env.VITE_USE_MSW !== "false";
  if (import.meta.env.DEV && mswEnabled) {
    const { worker } = await import("./mocks/browser");
    await worker.start({
      onUnhandledRequest: "bypass",
      serviceWorker: {
        url: "/mockServiceWorker.js",
      },
    });
  }

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </StrictMode>,
  );
}

bootstrap();

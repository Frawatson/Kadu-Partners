import { useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import { AppRoutes } from "@/routes";
import { useAuthStore } from "@/stores/auth.store";

export function App() {
  const hydrate = useAuthStore((s) => s.hydrate);

  // Rehydrate auth state from localStorage on startup
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

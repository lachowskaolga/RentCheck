import { Suspense } from "react";
import Dashboard from "@/components/Dashboard";

export default function Page() {
  return (
    // Dashboard czyta plik przy każdym żądaniu, więc w Suspense (wymóg cacheComponents).
    <Suspense fallback={<p className="loading">Ładowanie danych · Loading data…</p>}>
      <Dashboard />
    </Suspense>
  );
}

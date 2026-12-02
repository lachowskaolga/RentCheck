// Build się nie uda, jeśli ktoś zaimportuje ten moduł w komponencie klienta –
// dane osobowe i ścieżki serwera nie trafią przypadkiem do przeglądarki.
import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { connection } from "next/server";
import type { DashboardData } from "./types";
// Fikcyjne dane testowe do publicznego demo (np. Netlify). Import statyczny – plik jest
// wbudowany w aplikację, więc hosting nie musi mieć dostępu do dysku.
import demoData from "../../demo/rentcheck.demo.json";

// Plik tworzy: python rental_care.py export  (albo pełny przebieg: python rental_care.py)
const DATA_FILE = path.join(process.cwd(), "data", "rentcheck.json");

// Tryb demo włącza netlify.toml (RENTCHECK_DEMO=true). Wartość jest wpisywana przy buildzie
// (next.config.ts -> env), więc wersja demo NIGDY nie czyta prawdziwych danych z dysku.
export const IS_DEMO = process.env.RENTCHECK_DEMO === "true";

/** Czyta dane przy każdym żądaniu, bo Python może je w każdej chwili nadpisać. */
export async function loadDashboardData(): Promise<DashboardData | null> {
  if (IS_DEMO) {
    // Demo to statyczna strona: dane wbudowane przy buildzie, bez czekania na żądanie
    return { ...(demoData as DashboardData), isDemo: true };
  }
  await connection(); // nie prerenderujemy – dane zmieniają się poza Next.js
  try {
    return JSON.parse(readFileSync(DATA_FILE, "utf-8")) as DashboardData;
  } catch {
    return null; // brak pliku albo zły JSON -> strona pokaże instrukcję
  }
}

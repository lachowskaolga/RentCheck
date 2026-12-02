// Build się nie uda, jeśli ktoś zaimportuje ten moduł w komponencie klienta –
// dane osobowe i ścieżki serwera nie trafią przypadkiem do przeglądarki.
import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { connection } from "next/server";
import type { DashboardData } from "./types";

// Plik tworzy: python rental_care.py export  (albo pełny przebieg: python rental_care.py)
const DATA_FILE = path.join(process.cwd(), "data", "rentcheck.json");

/** Czyta dane przy każdym żądaniu, bo Python może je w każdej chwili nadpisać. */
export async function loadDashboardData(): Promise<DashboardData | null> {
  await connection(); // nie prerenderujemy – dane zmieniają się poza Next.js
  try {
    return JSON.parse(readFileSync(DATA_FILE, "utf-8")) as DashboardData;
  } catch {
    return null; // brak pliku albo zły JSON -> strona pokaże instrukcję
  }
}

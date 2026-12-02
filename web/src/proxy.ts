import { NextResponse, type NextRequest } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";

/*
 * Proxy (dawniej middleware) działa przed każdym żądaniem:
 *  1. limit zapytań na adres IP (ochrona przed zalewaniem serwera),
 *  2. logowanie właścicielki (HTTP Basic Auth) z blokadą po zbyt wielu błędnych hasłach.
 *
 * Konfiguracja w web/.env.local (wzór: web/.env.example):
 *   DASHBOARD_USER, DASHBOARD_PASSWORD
 * - Produkcja (next start / hosting): bez tych zmiennych panel się NIE otworzy (fail closed).
 * - Tryb dev (npm run dev): bez zmiennych logowanie jest wyłączone, ale serwer słucha tylko
 *   na 127.0.0.1 (package.json), więc nikt z sieci się nie połączy.
 *
 * Uwaga: Basic Auth wysyła hasło przy każdym żądaniu – po wdrożeniu TYLKO przez HTTPS (HSTS w next.config.ts).
 * Liczniki są w pamięci jednego procesu – przy kilku serwerach trzeba je przenieść np. do Redis.
 */

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 120; // na IP na minutę

const AUTH_WINDOW_MS = 15 * 60_000;
const AUTH_MAX_FAILURES = 5; // błędnych haseł na IP w ciągu 15 minut

const MIN_PASSWORD_LENGTH = 12;

type Counter = { count: number; start: number };
const requestCounters = new Map<string, Counter>();
const authFailures = new Map<string, Counter>();

/** Zwiększa licznik; zwraca liczbę sekund do odblokowania albo 0, gdy limit nie jest przekroczony. */
function hit(map: Map<string, Counter>, key: string, windowMs: number, limit: number, now: number) {
  let entry = map.get(key);
  if (!entry || now - entry.start > windowMs) {
    entry = { count: 0, start: now };
    map.set(key, entry);
  }
  entry.count += 1;
  return entry.count > limit ? Math.ceil((entry.start + windowMs - now) / 1000) : 0;
}

function isBlocked(map: Map<string, Counter>, key: string, windowMs: number, limit: number, now: number) {
  const entry = map.get(key);
  return entry && now - entry.start <= windowMs && entry.count >= limit
    ? Math.ceil((entry.start + windowMs - now) / 1000)
    : 0;
}

/** Sprząta stare wpisy, żeby mapy nie rosły bez końca. */
function prune(map: Map<string, Counter>, windowMs: number, now: number) {
  if (map.size < 5_000) return;
  for (const [key, entry] of map) if (now - entry.start > windowMs) map.delete(key);
}

/** Adres klienta. x-forwarded-for ustawia hosting/reverse proxy; bez niego wszyscy są "local". */
function clientIp(request: NextRequest) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

/** Porównanie w stałym czasie – czas odpowiedzi nie zdradza, ile znaków hasła się zgadza. */
function safeEqual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

function textResponse(status: number, body: string, headers: Record<string, string> = {}) {
  return new NextResponse(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

export function proxy(request: NextRequest) {
  const now = Date.now();
  const ip = clientIp(request);
  prune(requestCounters, RATE_WINDOW_MS, now);
  prune(authFailures, AUTH_WINDOW_MS, now);

  // 1. Ogólny limit zapytań
  const retryAfter = hit(requestCounters, ip, RATE_WINDOW_MS, RATE_MAX_REQUESTS, now);
  if (retryAfter) {
    return textResponse(429, "Za dużo zapytań. Spróbuj za chwilę.", { "Retry-After": String(retryAfter) });
  }

  // 2. Logowanie
  const user = process.env.DASHBOARD_USER;
  const password = process.env.DASHBOARD_PASSWORD;
  const isProd = process.env.NODE_ENV === "production";

  // Publiczne demo (RENTCHECK_DEMO=true w netlify.toml) pokazuje wyłącznie fikcyjne dane testowe
  // (web/demo/), więc może działać bez hasła. Limit zapytań powyżej nadal obowiązuje.
  const isDemo = process.env.RENTCHECK_DEMO === "true";

  if (!user || !password) {
    if (isProd && !isDemo) {
      return textResponse(503, "Panel nie jest skonfigurowany: ustaw DASHBOARD_USER i DASHBOARD_PASSWORD.");
    }
    return NextResponse.next(); // dev na 127.0.0.1 albo publiczne demo – bez logowania
  }
  if (isProd && password.length < MIN_PASSWORD_LENGTH) {
    return textResponse(503, `DASHBOARD_PASSWORD musi mieć co najmniej ${MIN_PASSWORD_LENGTH} znaków.`);
  }

  // Zablokowany po zbyt wielu błędnych hasłach – nawet nie sprawdzamy kolejnych prób
  const lockedFor = isBlocked(authFailures, ip, AUTH_WINDOW_MS, AUTH_MAX_FAILURES, now);
  if (lockedFor) {
    return textResponse(429, "Zbyt wiele nieudanych logowań. Spróbuj później.", { "Retry-After": String(lockedFor) });
  }

  const header = request.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    const decoded = Buffer.from(header.slice(6), "base64").toString("utf-8");
    const separator = decoded.indexOf(":");
    const givenUser = separator >= 0 ? decoded.slice(0, separator) : "";
    const givenPassword = separator >= 0 ? decoded.slice(separator + 1) : "";
    // Oba porównania zawsze wykonane (& zamiast &&) – czas odpowiedzi nie zdradza, co było złe
    const valid = Number(safeEqual(givenUser, user)) & Number(safeEqual(givenPassword, password));
    if (valid) {
      authFailures.delete(ip);
      return NextResponse.next();
    }
    hit(authFailures, ip, AUTH_WINDOW_MS, AUTH_MAX_FAILURES, now);
    console.warn(`[security] nieudane logowanie z ${ip}`); // bez loginu i hasła w logach
  }

  return textResponse(401, "Wymagane logowanie.", {
    "WWW-Authenticate": 'Basic realm="RentCheck", charset="UTF-8"',
  });
}

export const config = {
  // Wszystko poza plikami statycznymi (JS/CSS/fonty nie zawierają danych najemców)
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

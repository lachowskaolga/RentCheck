import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Content Security Policy – przeglądarka uruchomi tylko skrypty, style i fonty z naszej domeny.
// Wariant bez nonce: projekt używa Partial Prerendering (cacheComponents), z którym nonce nie działa
// (patrz node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md).
// 'unsafe-eval' tylko w trybie dev – React używa go do lepszych komunikatów błędów.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'", // fonty z next/font są serwowane z naszej domeny
  `connect-src 'self'${isDev ? " ws://localhost:* ws://127.0.0.1:*" : ""}`, // ws = odświeżanie w dev
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'", // nikt nie osadzi panelu w ramce (clickjacking)
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" }, // adres panelu nie wycieka do innych stron
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" }, // prywatny panel – nie dla wyszukiwarek
  // HSTS: po wdrożeniu na HTTPS przeglądarka nigdy nie połączy się przez zwykłe HTTP.
  // Przeglądarki ignorują ten nagłówek na http://localhost, więc lokalnie niczego nie psuje.
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const isDemo = process.env.RENTCHECK_DEMO === "true";

// Wersja lokalna / docelowa: serwer Next.js (logowanie, limity, odczyt danych przy każdym żądaniu).
const serverConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false, // nie zdradzamy, że to Next.js (mniej informacji dla atakującego)
  env: { RENTCHECK_DEMO: "false" },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

// Publiczne demo (netlify.toml: RENTCHECK_DEMO=true): zwykła strona statyczna w folderze out/.
// Dane testowe są wbudowane przy buildzie, więc demo nie potrzebuje serwera ani funkcji hostingu
// (integracja Netlify z Next.js 16 nie obsługiwała naszego buildu serwerowego).
// Nagłówki bezpieczeństwa dla demo ustawia netlify.toml ([[headers]]).
const demoConfig: NextConfig = {
  output: "export",
  poweredByHeader: false,
  env: { RENTCHECK_DEMO: "true" },
};

export default isDemo ? demoConfig : serverConfig;

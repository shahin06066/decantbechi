/* ------------------------------------------------------------------ */
/*  CORS — only the storefront origin(s) may create orders              */
/* ------------------------------------------------------------------ */
const DEFAULT_ORIGINS = ['https://shahin06066.github.io', 'http://localhost:5173', 'http://127.0.0.1:5173'];

function allowedOrigins() {
  const fromEnv = (process.env.ALLOWED_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
  return fromEnv.length ? fromEnv : DEFAULT_ORIGINS;
}

export function corsHeaders(origin) {
  const list = allowedOrigins();
  const allow = list.includes(origin) ? origin : list[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}

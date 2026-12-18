// Environment variable types (set via Cloudflare dashboard or wrangler secret)
interface WorkerVars {
  /** PLATEAU Tile Server URL */
  ORIGIN_URL: string;
  /** CORS allowed origins (comma-separated, or "*" for all) */
  CORS_ORIGINS: string;
  /** Cache-Control header for responses */
  CACHE_CONTROL: string;
}

// The generated worker-configuration.d.ts declares the global Env and Cloudflare.Env separately, so both are extended.
declare namespace Cloudflare {
  interface Env extends WorkerVars {}
}
interface Env extends WorkerVars {}

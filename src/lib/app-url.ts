const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** The site's public address, for canonical links, the sitemap and sharing. */
export const appUrl = new URL(
  process.env.NEXT_PUBLIC_APP_URL ||
    (vercelHost ? `https://${vercelHost}` : "http://localhost:3000"),
);

export const SITE_NAME = "Overkill";

/** Set NEXT_PUBLIC_SITE_URL once there is a custom domain. On Vercel the default is right. */
export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}

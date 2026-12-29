/**
 * Valida que una URL de redirección pertenezca estrictamente a los orígenes permitidos
 * de la aplicación, evitando vulnerabilidades de Open Redirect.
 */
export function sanitizeRedirectUrl(
  candidate: unknown,
  configuredAppUrl: string
): string {
  const allowedOrigins = new Set<string>();

  try {
    allowedOrigins.add(new URL(configuredAppUrl).origin);
  } catch {
    allowedOrigins.add("http://localhost:3000");
  }

  if (process.env.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:3000");
    allowedOrigins.add("http://127.0.0.1:3000");
    allowedOrigins.add("http://192.168.100.159:3000");
  }

  const fallback = `${Array.from(allowedOrigins)[0]}/`;

  if (typeof candidate !== "string" || !candidate.trim()) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return fallback;
    }
    if (!allowedOrigins.has(parsed.origin)) {
      return fallback;
    }
    return `${parsed.origin}/`;
  } catch {
    return fallback;
  }
}

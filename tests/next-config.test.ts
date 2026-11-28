// Review-follow-up + dev CSP fix: the static CSP must relax with 'unsafe-eval'
// in development (react-refresh evaluates strings — without it no client
// component hydrates in `next dev`, so the theme switch and every other
// interactive piece is dead in dev only). Production stays strict.
import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";

const cspOf = async (): Promise<string> => {
  const headers = (await nextConfig.headers?.()) ?? [];
  const entry = headers.find((h) => h.source === "/((?!read).*)");
  return (
    entry?.headers.find((h) => h.key === "Content-Security-Policy")?.value ?? ""
  );
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("static CSP — dev relaxation", () => {
  it("allows unsafe-eval in development (react-refresh needs it)", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const csp = await cspOf();
    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
  });

  it("stays strict in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const csp = await cspOf();
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("unsafe-eval");
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { exchangeCodeForSession } = vi.hoisted(() => ({ exchangeCodeForSession: vi.fn() }));

vi.mock("@/lib/supabase-server", () => ({
  createSupabaseServerClient: async () => ({ auth: { exchangeCodeForSession } }),
}));

import { GET } from "./route";

const ORIGIN = "https://macro.example";

async function redirectFor(next?: string) {
  const url = new URL("/auth/callback?code=abc", ORIGIN);
  if (next !== undefined) url.searchParams.set("next", next);

  const res = await GET(new Request(url));

  expect(res.status).toBe(307);
  return res.headers.get("location");
}

beforeEach(() => {
  exchangeCodeForSession.mockResolvedValue({ error: null });
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("GET /auth/callback after a successful sign-in", () => {
  it("redirects to a path on this site", async () => {
    expect(await redirectFor("/settings")).toBe(`${ORIGIN}/settings`);
  });

  it("keeps the query string of a path on this site", async () => {
    expect(await redirectFor("/log?mode=manual&x=1")).toBe(`${ORIGIN}/log?mode=manual&x=1`);
  });

  it("redirects to the dashboard when next is missing", async () => {
    expect(await redirectFor()).toBe(`${ORIGIN}/`);
  });

  it.each([
    ["an absolute URL", "https://evil.com"],
    ["a protocol-relative URL", "//evil.com"],
    ["a backslash protocol-relative URL", "/\\evil.com"],
    ["a tab-obscured protocol-relative URL", "/\t/evil.com"],
    ["a userinfo suffix", "@evil.com"],
    ["a hostname suffix", ".evil.com"],
    ["an unparseable URL", "//"],
  ])("falls back to the dashboard for %s", async (_label, next) => {
    expect(await redirectFor(next)).toBe(`${ORIGIN}/`);
  });
});

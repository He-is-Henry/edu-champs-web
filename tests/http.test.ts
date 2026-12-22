import MockAdapter from "axios-mock-adapter";
import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiError, http, setAccessToken, setAuthFailureHandler, setViewAs } from "@/lib/api/http";

const session = (token: string) => ({ user: { id: "u1" }, accessToken: token, expiresIn: 900 });
let mock: MockAdapter;

beforeEach(() => {
  mock = new MockAdapter(http);
  setAccessToken(null);
  setAuthFailureHandler(null);
  setViewAs(null);
});
afterEach(() => mock.restore());

describe("http client", () => {
  it("attaches the access token to requests", async () => {
    setAccessToken("abc");
    mock.onGet("/auth/me").reply((config) => [200, { auth: config.headers?.Authorization }]);
    const res = await http.get("/auth/me");
    expect(res.data.auth).toBe("Bearer abc");
  });

  it("refreshes once on 401 and retries the original request with the new token", async () => {
    setAccessToken("old");
    mock.onPost("/auth/refresh").reply(200, session("new"));
    mock.onGet("/cohorts/mine").reply((config) =>
      config.headers?.Authorization === "Bearer new" ? [200, { items: [] }] : [401, { error: { code: "TOKEN_EXPIRED" } }],
    );

    const res = await http.get("/cohorts/mine");
    expect(res.status).toBe(200);
    expect(mock.history.post.filter((r) => r.url === "/auth/refresh")).toHaveLength(1);
    expect(mock.history.get).toHaveLength(2);
  });

  it("shares a single refresh between simultaneous 401s", async () => {
    setAccessToken("old");
    mock.onPost("/auth/refresh").reply(() => new Promise((r) => setTimeout(() => r([200, session("new")]), 20)));
    mock.onGet(/\/(a|b|c)$/).reply((config) =>
      config.headers?.Authorization === "Bearer new" ? [200, {}] : [401, {}],
    );

    await Promise.all([http.get("/a"), http.get("/b"), http.get("/c")]);
    expect(mock.history.post.filter((r) => r.url === "/auth/refresh")).toHaveLength(1);
  });

  it("calls the auth-failure handler and rejects when refresh fails", async () => {
    const onFail = vi.fn();
    setAuthFailureHandler(onFail);
    setAccessToken("old");
    mock.onPost("/auth/refresh").reply(401, { error: { code: "SESSION_REVOKED" } });
    mock.onGet("/auth/me").reply(401, {});

    await expect(http.get("/auth/me")).rejects.toMatchObject({ response: { status: 401 } });
    expect(onFail).toHaveBeenCalledTimes(1);
  });

  it("does not try to refresh when the login itself returns 401", async () => {
    mock.onPost("/auth/login").reply(401, { error: { message: "Incorrect email or password" } });
    await expect(http.post("/auth/login", {})).rejects.toBeTruthy();
    expect(mock.history.post.filter((r) => r.url === "/auth/refresh")).toHaveLength(0);
  });

  it("does not retry a request twice", async () => {
    setAccessToken("old");
    mock.onPost("/auth/refresh").reply(200, session("new"));
    mock.onGet("/admin/stats").reply(401, {});
    await expect(http.get("/admin/stats")).rejects.toBeTruthy();
    expect(mock.history.get).toHaveLength(2);
  });
});

describe("admin view-as preview", () => {
  const sent = (url: string, method: "get" | "post" = "get") => {
    mock.onAny(url).reply((config) => [200, { header: config.headers?.["X-View-As"] ?? null }]);
    return http.request({ url, method }).then((r) => r.data.header);
  };

  it("adds the header to GET requests for student pages", async () => {
    setViewAs({ id: "u42", name: "Test Student" });
    expect(await sent("/cohorts/mine")).toBe("u42");
    expect(await sent("/cohorts/abc/members")).toBe("u42");
    expect(await sent("/profiles/xyz")).toBe("u42");
  });

  it("never adds it to writes, admin calls or auth calls", async () => {
    setViewAs({ id: "u42", name: "Test Student" });
    expect(await sent("/cohorts/mine", "post")).toBeNull();
    expect(await sent("/admin/stats")).toBeNull();
    expect(await sent("/auth/me")).toBeNull();
  });

  it("sends nothing once the preview is cleared", async () => {
    setViewAs({ id: "u42", name: "Test Student" });
    setViewAs(null);
    expect(await sent("/cohorts/mine")).toBeNull();
  });
});

describe("apiError", () => {
  it("prefers validation issues", async () => {
    mock.onPost("/x").reply(400, {
      error: { message: "Validation failed", issues: [{ path: "password", message: "Password must be at least 8 characters" }] },
    });
    const err = await http.post("/x").catch((e) => e);
    expect(apiError(err)).toBe("Password must be at least 8 characters");
  });

  it("uses the server message otherwise", async () => {
    mock.onPost("/x").reply(409, { error: { message: "An account with this email already exists." } });
    const err = await http.post("/x").catch((e) => e);
    expect(apiError(err)).toContain("already exists");
  });

  it("explains network failures", async () => {
    mock.onGet("/x").networkError();
    const err = await http.get("/x").catch((e) => e);
    expect(apiError(err)).toMatch(/reach the server/i);
  });

  it("falls back for unknown errors", () => {
    expect(apiError(new Error("boom"), "fallback")).toBe("fallback");
    expect(axios.isAxiosError(new Error())).toBe(false);
  });
});

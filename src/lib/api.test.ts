import { afterEach, describe, expect, it, vi } from "vitest";
import { api, formatBytes, getAuthToken, magnetUri, setAuthToken } from "./api";

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("API Token authentication", () => {
  it("validates the supplied token before saving it and uses it for later requests", async () => {
    setAuthToken("old-token");
    const fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify({
      authenticated: true,
      username: "api-token",
      role: "admin",
      authMethod: "api_token",
    })));
    vi.stubGlobal("fetch", fetchMock);

    await api.loginWithApiToken("  new-token  ");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/auth/me");
    expect(fetchMock.mock.calls[0][1].headers.get("Authorization")).toBe("Bearer new-token");
    expect(getAuthToken()).toBe("new-token");
    await api.me();
    expect(fetchMock.mock.calls[1][1].headers.get("Authorization")).toBe("Bearer new-token");
  });

  it.each([
    { authenticated: false, authMethod: "none" },
    { authenticated: true, authMethod: "oidc" },
    { authenticated: true, authMethod: "disabled" },
  ])("rejects a token when me returns $authMethod", async (session) => {
    setAuthToken("existing-token");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(session))));
    await expect(api.loginWithApiToken("invalid-token")).rejects.toThrow("API Token 无效");
    expect(getAuthToken()).toBe("existing-token");
  });

  it("does not save a token when validation fails over the network", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(api.loginWithApiToken("token")).rejects.toThrow("offline");
    expect(getAuthToken()).toBeNull();
  });

  it("rejects blank input without making a request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(api.loginWithApiToken("  ")).rejects.toThrow("请输入 API Token");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("clears the saved token on logout even if the request fails", async () => {
    setAuthToken("token");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(api.logout()).rejects.toThrow("offline");
    expect(getAuthToken()).toBeNull();
  });
});

describe("formatBytes", () => {
  it("formats byte sizes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1024)).toBe("1.0 KiB");
    expect(formatBytes(1024 * 1024)).toBe("1.0 MiB");
  });
});

describe("magnetUri", () => {
  it("encodes display name", () => {
    expect(magnetUri("abcd", "a b")).toBe("magnet:?xt=urn:btih:abcd&dn=a%20b");
  });
});

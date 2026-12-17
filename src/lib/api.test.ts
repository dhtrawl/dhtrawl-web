import { describe, expect, it } from "vitest";
import { formatBytes, magnetUri } from "./api";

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

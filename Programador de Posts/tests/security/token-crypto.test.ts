import { describe, expect, it } from "vitest";
import { decryptToken, encryptToken } from "@/lib/security/token-crypto";

describe("token crypto", () => {
  const key =
    "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  it("encrypts and decrypts a provider token", () => {
    const encrypted = encryptToken("provider-secret-token", key);
    expect(encrypted).not.toContain("provider-secret-token");
    expect(decryptToken(encrypted, key)).toBe("provider-secret-token");
  });

  it("rejects malformed encrypted payloads", () => {
    expect(() => decryptToken("not-valid", key)).toThrow(
      "Invalid encrypted token",
    );
  });
});

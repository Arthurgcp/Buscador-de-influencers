import { describe, expect, it } from "vitest";
import { buildOAuthStartUrl } from "@/lib/services/oauth-service";

describe("buildOAuthStartUrl", () => {
  it("builds TikTok OAuth URL", () => {
    const url = buildOAuthStartUrl({
      platform: "tiktok",
      clientId: "client_tiktok",
      redirectUri: "https://app.example/api/oauth/tiktok/callback",
      state: "state_123",
    });

    expect(url).toContain("client_key=client_tiktok");
    expect(url).toContain("state=state_123");
  });

  it("builds YouTube OAuth URL with upload scope", () => {
    const url = buildOAuthStartUrl({
      platform: "youtube",
      clientId: "client_google",
      redirectUri: "https://app.example/api/oauth/youtube/callback",
      state: "state_123",
    });

    expect(url).toContain(
      "scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fyoutube.upload",
    );
  });
});

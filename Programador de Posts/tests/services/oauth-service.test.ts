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

  it("builds Instagram OAuth URL with publishing scopes", () => {
    const url = buildOAuthStartUrl({
      platform: "instagram",
      clientId: "client_meta",
      redirectUri: "https://app.example/api/oauth/instagram/callback",
      state: "state_123",
    });

    expect(url).toContain("client_id=client_meta");
    expect(url).toContain("instagram_basic");
    expect(url).toContain("instagram_content_publish");
  });

  it("builds Facebook OAuth URL with page publishing scopes", () => {
    const url = buildOAuthStartUrl({
      platform: "facebook",
      clientId: "client_meta",
      redirectUri: "https://app.example/api/oauth/facebook/callback",
      state: "state_123",
    });

    expect(url).toContain("client_id=client_meta");
    expect(url).toContain("pages_show_list");
    expect(url).toContain("pages_manage_posts");
  });
});

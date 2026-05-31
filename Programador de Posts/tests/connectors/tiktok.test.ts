import { describe, expect, it } from "vitest";
import { tiktokConnector } from "@/lib/connectors/tiktok";

describe("tiktokConnector", () => {
  it("supports short video only", () => {
    expect(tiktokConnector.supports("short_video")).toBe(true);
    expect(tiktokConnector.supports("carousel")).toBe(false);
  });

  it("requires video media", () => {
    const result = tiktokConnector.validate({
      contentFormat: "short_video",
      media: [{ type: "image", mimeType: "image/jpeg", sizeBytes: 1000 }],
      options: {},
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("TikTok requires a video asset");
  });
});

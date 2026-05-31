import { describe, expect, it } from "vitest";
import { instagramConnector } from "@/lib/connectors/instagram";

describe("instagramConnector", () => {
  it("supports reel, image, carousel, and conditional story formats", () => {
    expect(instagramConnector.supports("short_video")).toBe(true);
    expect(instagramConnector.supports("single_image")).toBe(true);
    expect(instagramConnector.supports("carousel")).toBe(true);
    expect(instagramConnector.supports("story")).toBe(true);
    expect(instagramConnector.supports("link")).toBe(false);
  });

  it("requires at least two assets for carousel", () => {
    const result = instagramConnector.validate({
      contentFormat: "carousel",
      media: [{ type: "image", mimeType: "image/jpeg", sizeBytes: 1000 }],
      options: { placement: "feed" },
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain(
      "Instagram carousel requires at least two media assets",
    );
  });
});

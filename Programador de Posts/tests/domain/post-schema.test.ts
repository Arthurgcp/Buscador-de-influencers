import { describe, expect, it } from "vitest";
import { createPostInputSchema } from "@/lib/domain/post-schema";

describe("createPostInputSchema", () => {
  it("accepts a short video post for all Phase 1 platforms", () => {
    const result = createPostInputSchema.safeParse({
      contentFormat: "short_video",
      captionBase: "New launch",
      scheduledAt: "2026-06-01T15:00:00.000Z",
      mediaAssetIds: ["media_1"],
      targets: [
        { platform: "tiktok", options: { privacy: "public" } },
        { platform: "instagram", options: { placement: "reel" } },
        {
          platform: "youtube",
          options: { title: "New launch", visibility: "public" },
        },
        { platform: "facebook", options: { postType: "reel" } },
      ],
    });

    expect(result.success).toBe(true);
  });

  it("rejects TikTok for carousel posts", () => {
    const result = createPostInputSchema.safeParse({
      contentFormat: "carousel",
      captionBase: "Gallery",
      scheduledAt: null,
      mediaAssetIds: ["media_1", "media_2"],
      targets: [{ platform: "tiktok", options: {} }],
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain(
      "does not support carousel",
    );
  });

  it("requires at least two media assets for carousel", () => {
    const result = createPostInputSchema.safeParse({
      contentFormat: "carousel",
      captionBase: "Gallery",
      scheduledAt: null,
      mediaAssetIds: ["media_1"],
      targets: [{ platform: "instagram", options: { placement: "feed" } }],
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain(
      "at least two media assets",
    );
  });
});

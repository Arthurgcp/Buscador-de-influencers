import { describe, expect, it } from "vitest";
import { publishTargets } from "@/lib/services/publish-service";

describe("publishTargets", () => {
  it("publishes each target independently", async () => {
    const result = await publishTargets({
      post: {
        id: "post_1",
        user_id: "user_1",
        content_format: "short_video",
        caption_base: "Launch video",
        scheduled_at: null,
        status: "queued",
        created_at: "2026-05-31T00:00:00.000Z",
      },
      media: [
        {
          type: "video",
          mimeType: "video/mp4",
          sizeBytes: 1000,
          publicUrl: "https://cdn.example/video.mp4",
        },
      ],
      targets: [
        {
          id: "target_tiktok",
          post_id: "post_1",
          platform: "tiktok",
          social_account_id: null,
          status: "queued",
          platform_post_id: null,
          error_message: null,
          options_json: {},
          created_at: "2026-05-31T00:00:00.000Z",
          updated_at: "2026-05-31T00:00:00.000Z",
        },
        {
          id: "target_youtube",
          post_id: "post_1",
          platform: "youtube",
          social_account_id: null,
          status: "queued",
          platform_post_id: null,
          error_message: null,
          options_json: { title: "Launch video" },
          created_at: "2026-05-31T00:00:00.000Z",
          updated_at: "2026-05-31T00:00:00.000Z",
        },
      ],
    });

    expect(result.map((target) => target.status)).toEqual([
      "published",
      "published",
    ]);
    expect(result[0].platform_post_id).toBe("mock_tiktok_target_tiktok");
    expect(result[1].platform_post_id).toBe("mock_youtube_target_youtube");
  });

  it("marks only the invalid target as failed", async () => {
    const result = await publishTargets({
      post: {
        id: "post_1",
        user_id: "user_1",
        content_format: "short_video",
        caption_base: "Launch video",
        scheduled_at: null,
        status: "queued",
        created_at: "2026-05-31T00:00:00.000Z",
      },
      media: [{ type: "image", mimeType: "image/jpeg", sizeBytes: 1000 }],
      targets: [
        {
          id: "target_tiktok",
          post_id: "post_1",
          platform: "tiktok",
          social_account_id: null,
          status: "queued",
          platform_post_id: null,
          error_message: null,
          options_json: {},
          created_at: "2026-05-31T00:00:00.000Z",
          updated_at: "2026-05-31T00:00:00.000Z",
        },
        {
          id: "target_facebook",
          post_id: "post_1",
          platform: "facebook",
          social_account_id: null,
          status: "queued",
          platform_post_id: null,
          error_message: null,
          options_json: {},
          created_at: "2026-05-31T00:00:00.000Z",
          updated_at: "2026-05-31T00:00:00.000Z",
        },
      ],
    });

    expect(result[0].status).toBe("failed");
    expect(result[0].error_message).toContain("TikTok requires a video asset");
    expect(result[1].status).toBe("published");
  });
});

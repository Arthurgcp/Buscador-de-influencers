import { describe, expect, it } from "vitest";
import { createPostDraft } from "@/lib/services/post-service";

describe("createPostDraft", () => {
  it("creates one post target per selected platform", () => {
    const draft = createPostDraft({
      userId: "user_1",
      input: {
        contentFormat: "short_video",
        captionBase: "Launch video",
        scheduledAt: "2026-06-01T15:00:00.000Z",
        mediaAssetIds: ["media_1"],
        targets: [
          { platform: "tiktok", options: {} },
          { platform: "instagram", options: { placement: "reel" } },
          { platform: "youtube", options: { title: "Launch video" } },
          { platform: "facebook", options: { postType: "reel" } },
        ],
      },
    });

    expect(draft.post.status).toBe("scheduled");
    expect(draft.postMedia).toHaveLength(1);
    expect(draft.targets.map((target) => target.platform)).toEqual([
      "tiktok",
      "instagram",
      "youtube",
      "facebook",
    ]);
  });

  it("marks immediate posts as queued", () => {
    const draft = createPostDraft({
      userId: "user_1",
      input: {
        contentFormat: "text",
        captionBase: "Hello Facebook",
        scheduledAt: null,
        mediaAssetIds: [],
        targets: [{ platform: "facebook", options: {} }],
      },
    });

    expect(draft.post.status).toBe("queued");
    expect(draft.targets[0].status).toBe("queued");
  });
});

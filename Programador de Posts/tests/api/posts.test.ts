import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/posts/route";

describe("POST /api/posts", () => {
  it("returns a post draft with platform targets", async () => {
    const request = new Request("http://localhost/api/posts", {
      method: "POST",
      body: JSON.stringify({
        userId: "user_1",
        contentFormat: "text",
        captionBase: "Hello Facebook",
        scheduledAt: null,
        mediaAssetIds: [],
        targets: [{ platform: "facebook", options: {} }],
      }),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.post.content_format).toBe("text");
    expect(body.targets).toHaveLength(1);
  });

  it("returns 400 for incompatible platform targets", async () => {
    const request = new Request("http://localhost/api/posts", {
      method: "POST",
      body: JSON.stringify({
        userId: "user_1",
        contentFormat: "carousel",
        captionBase: "Gallery",
        scheduledAt: null,
        mediaAssetIds: ["media_1", "media_2"],
        targets: [{ platform: "youtube", options: {} }],
      }),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toContain("youtube does not support carousel");
  });
});

import { describe, expect, it } from "vitest";
import { youtubeConnector } from "@/lib/connectors/youtube";

describe("youtubeConnector", () => {
  it("supports video formats only", () => {
    expect(youtubeConnector.supports("short_video")).toBe(true);
    expect(youtubeConnector.supports("video")).toBe(true);
    expect(youtubeConnector.supports("single_image")).toBe(false);
  });

  it("requires a title for publishing", () => {
    const result = youtubeConnector.validate({
      contentFormat: "video",
      media: [{ type: "video", mimeType: "video/mp4", sizeBytes: 1000 }],
      options: { visibility: "public" },
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("YouTube requires a title");
  });
});

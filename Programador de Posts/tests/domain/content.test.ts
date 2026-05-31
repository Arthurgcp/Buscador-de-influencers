import { describe, expect, it } from "vitest";
import {
  getCompatiblePlatforms,
  isFormatSupported,
  platformsForPhaseOne,
} from "@/lib/domain/content";

describe("content compatibility", () => {
  it("enables all phase-one platforms for short video", () => {
    expect(getCompatiblePlatforms("short_video")).toEqual([
      "tiktok",
      "instagram",
      "youtube",
      "facebook",
    ]);
  });

  it("enables only Instagram and Facebook for carousel", () => {
    expect(getCompatiblePlatforms("carousel")).toEqual([
      "instagram",
      "facebook",
    ]);
  });

  it("enables only Facebook for text and link posts", () => {
    expect(getCompatiblePlatforms("text")).toEqual(["facebook"]);
    expect(getCompatiblePlatforms("link")).toEqual(["facebook"]);
  });

  it("checks a platform-format pair", () => {
    expect(isFormatSupported("tiktok", "carousel")).toBe(false);
    expect(isFormatSupported("instagram", "single_image")).toBe(true);
    expect(isFormatSupported("youtube", "video")).toBe(true);
  });

  it("keeps Phase 1 platform order stable", () => {
    expect(platformsForPhaseOne).toEqual([
      "tiktok",
      "instagram",
      "youtube",
      "facebook",
    ]);
  });
});

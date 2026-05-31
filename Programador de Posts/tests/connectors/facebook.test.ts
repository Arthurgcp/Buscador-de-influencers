import { describe, expect, it } from "vitest";
import { facebookConnector } from "@/lib/connectors/facebook";

describe("facebookConnector", () => {
  it("supports Phase 1 Facebook formats", () => {
    expect(facebookConnector.supports("text")).toBe(true);
    expect(facebookConnector.supports("link")).toBe(true);
    expect(facebookConnector.supports("single_image")).toBe(true);
    expect(facebookConnector.supports("carousel")).toBe(true);
    expect(facebookConnector.supports("video")).toBe(true);
  });

  it("requires a URL for link posts", () => {
    const result = facebookConnector.validate({
      contentFormat: "link",
      media: [],
      options: {},
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("Facebook link posts require url");
  });
});

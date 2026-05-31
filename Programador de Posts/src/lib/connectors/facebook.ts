import { validation, type PlatformConnector } from "./types";

const supported = [
  "text",
  "link",
  "single_image",
  "carousel",
  "short_video",
  "video",
  "story",
] as const;

export const facebookConnector: PlatformConnector = {
  platform: "facebook",
  supports: (format) => supported.includes(format as (typeof supported)[number]),
  validate(input) {
    const errors: string[] = [];
    if (!this.supports(input.contentFormat)) {
      errors.push(`Facebook does not support ${input.contentFormat}`);
    }
    if (input.contentFormat === "link" && typeof input.options.url !== "string") {
      errors.push("Facebook link posts require url");
    }
    if (
      input.contentFormat === "single_image" &&
      !input.media.some((asset) => asset.type === "image")
    ) {
      errors.push("Facebook image posts require an image asset");
    }
    if (input.contentFormat === "carousel" && input.media.length < 2) {
      errors.push("Facebook carousel requires at least two media assets");
    }
    return validation(errors);
  },
  async publish(input) {
    return { platformPostId: `mock_facebook_${input.targetId}` };
  },
};

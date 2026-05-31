import { validation, type PlatformConnector } from "./types";

const supported = [
  "short_video",
  "single_image",
  "carousel",
  "story",
] as const;

export const instagramConnector: PlatformConnector = {
  platform: "instagram",
  supports: (format) => supported.includes(format as (typeof supported)[number]),
  validate(input) {
    const errors: string[] = [];
    if (!this.supports(input.contentFormat)) {
      errors.push(`Instagram does not support ${input.contentFormat}`);
    }
    if (input.contentFormat === "carousel" && input.media.length < 2) {
      errors.push("Instagram carousel requires at least two media assets");
    }
    if (
      input.contentFormat === "single_image" &&
      !input.media.some((asset) => asset.type === "image")
    ) {
      errors.push("Instagram single image requires an image asset");
    }
    if (
      input.contentFormat === "short_video" &&
      !input.media.some((asset) => asset.type === "video")
    ) {
      errors.push("Instagram Reels require a video asset");
    }
    return validation(errors);
  },
  async publish(input) {
    return { platformPostId: `mock_instagram_${input.targetId}` };
  },
};

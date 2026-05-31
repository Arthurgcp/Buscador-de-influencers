import { validation, type PlatformConnector } from "./types";

export const tiktokConnector: PlatformConnector = {
  platform: "tiktok",
  supports: (format) => format === "short_video",
  validate(input) {
    const errors: string[] = [];
    if (!this.supports(input.contentFormat)) {
      errors.push(`TikTok does not support ${input.contentFormat}`);
    }
    if (!input.media.some((asset) => asset.type === "video")) {
      errors.push("TikTok requires a video asset");
    }
    return validation(errors);
  },
  async publish(input) {
    return { platformPostId: `mock_tiktok_${input.targetId}` };
  },
};

import { validation, type PlatformConnector } from "./types";

export const youtubeConnector: PlatformConnector = {
  platform: "youtube",
  supports: (format) => format === "short_video" || format === "video",
  validate(input) {
    const errors: string[] = [];
    if (!this.supports(input.contentFormat)) {
      errors.push(`YouTube does not support ${input.contentFormat}`);
    }
    if (!input.media.some((asset) => asset.type === "video")) {
      errors.push("YouTube requires a video asset");
    }
    if (
      typeof input.options.title !== "string" ||
      input.options.title.trim().length === 0
    ) {
      errors.push("YouTube requires a title");
    }
    return validation(errors);
  },
  async publish(input) {
    return { platformPostId: `mock_youtube_${input.targetId}` };
  },
};

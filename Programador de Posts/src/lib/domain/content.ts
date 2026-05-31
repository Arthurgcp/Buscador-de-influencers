export const platformsForPhaseOne = [
  "tiktok",
  "instagram",
  "youtube",
  "facebook",
] as const;

export const contentFormats = [
  "short_video",
  "video",
  "single_image",
  "carousel",
  "story",
  "text",
  "link",
] as const;

export const targetStatuses = [
  "queued",
  "scheduled",
  "publishing",
  "published",
  "failed",
  "cancelled",
] as const;

export type Platform = (typeof platformsForPhaseOne)[number];
export type ContentFormat = (typeof contentFormats)[number];
export type TargetStatus = (typeof targetStatuses)[number];

export const formatCompatibility: Record<ContentFormat, readonly Platform[]> = {
  short_video: ["tiktok", "instagram", "youtube", "facebook"],
  video: ["youtube", "facebook"],
  single_image: ["instagram", "facebook"],
  carousel: ["instagram", "facebook"],
  story: ["instagram", "facebook"],
  text: ["facebook"],
  link: ["facebook"],
};

export function getCompatiblePlatforms(format: ContentFormat): Platform[] {
  return [...formatCompatibility[format]];
}

export function isFormatSupported(
  platform: Platform,
  format: ContentFormat,
): boolean {
  return formatCompatibility[format].includes(platform);
}

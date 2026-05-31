import type { Platform } from "@/lib/domain/content";
import { facebookConnector } from "./facebook";
import { instagramConnector } from "./instagram";
import { tiktokConnector } from "./tiktok";
import type { PlatformConnector } from "./types";
import { youtubeConnector } from "./youtube";

export const connectors: Record<Platform, PlatformConnector> = {
  tiktok: tiktokConnector,
  instagram: instagramConnector,
  youtube: youtubeConnector,
  facebook: facebookConnector,
};

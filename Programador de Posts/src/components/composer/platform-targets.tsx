"use client";

import type { ContentFormat, Platform } from "@/lib/domain/content";
import { isFormatSupported, platformsForPhaseOne } from "@/lib/domain/content";

const labels: Record<Platform, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
};

export function PlatformTargets({ format }: { format: ContentFormat }) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <legend className="mb-2 text-sm font-medium">Platforms</legend>
      {platformsForPhaseOne.map((platform) => {
        const supported = isFormatSupported(platform, format);
        return (
          <label
            key={platform}
            className="flex items-center gap-2 rounded border bg-white p-3"
          >
            <input
              aria-label={labels[platform]}
              type="checkbox"
              disabled={!supported}
              defaultChecked={supported}
            />
            <span>{labels[platform]}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

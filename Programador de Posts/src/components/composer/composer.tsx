"use client";

import { useState } from "react";
import type { ContentFormat } from "@/lib/domain/content";
import { contentFormats } from "@/lib/domain/content";
import { MediaPicker } from "./media-picker";
import { PlatformTargets } from "./platform-targets";

export function Composer() {
  const [format, setFormat] = useState<ContentFormat>("short_video");

  return (
    <section className="grid gap-5">
      <div>
        <h1 className="text-2xl font-semibold">Create post</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Compose once, customize per platform, publish when ready.
        </p>
      </div>
      <div className="grid gap-4 rounded border bg-white p-4">
        <label className="grid gap-2 text-sm font-medium">
          Format
          <select
            className="rounded border px-3 py-2"
            value={format}
            onChange={(event) => setFormat(event.target.value as ContentFormat)}
          >
            {contentFormats.map((item) => (
              <option key={item} value={item}>
                {item.replace("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Caption
          <textarea className="min-h-28 rounded border px-3 py-2" />
        </label>
        <MediaPicker />
        <PlatformTargets format={format} />
      </div>
    </section>
  );
}

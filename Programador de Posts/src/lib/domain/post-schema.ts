import { z } from "zod";
import {
  contentFormats,
  isFormatSupported,
  platformsForPhaseOne,
} from "./content";

const targetSchema = z.object({
  platform: z.enum(platformsForPhaseOne),
  socialAccountId: z.string().min(1).optional(),
  options: z.record(z.string(), z.unknown()).default({}),
});

export const createPostInputSchema = z
  .object({
    contentFormat: z.enum(contentFormats),
    captionBase: z.string().max(2_200).default(""),
    scheduledAt: z.string().datetime().nullable(),
    mediaAssetIds: z.array(z.string().min(1)),
    targets: z.array(targetSchema).min(1),
  })
  .superRefine((value, ctx) => {
    for (const target of value.targets) {
      if (!isFormatSupported(target.platform, value.contentFormat)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["targets"],
          message: `${target.platform} does not support ${value.contentFormat}`,
        });
      }
    }

    if (value.contentFormat === "carousel" && value.mediaAssetIds.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mediaAssetIds"],
        message: "carousel requires at least two media assets",
      });
    }

    if (
      ["short_video", "video", "single_image", "story"].includes(
        value.contentFormat,
      ) &&
      value.mediaAssetIds.length < 1
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mediaAssetIds"],
        message: `${value.contentFormat} requires at least one media asset`,
      });
    }
  });

export type CreatePostInput = z.infer<typeof createPostInputSchema>;

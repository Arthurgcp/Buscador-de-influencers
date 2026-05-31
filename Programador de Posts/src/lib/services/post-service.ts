import type { PostMediaRow, PostRow, PostTargetRow } from "@/lib/db/types";
import {
  createPostInputSchema,
  type CreatePostInput,
} from "@/lib/domain/post-schema";

type CreatePostDraftArgs = {
  userId: string;
  input: CreatePostInput;
};

type PostDraft = {
  post: PostRow;
  postMedia: PostMediaRow[];
  targets: PostTargetRow[];
};

function id(prefix: string, index = 0): string {
  return `${prefix}_${index}_${Date.now()}`;
}

export function createPostDraft(args: CreatePostDraftArgs): PostDraft {
  const input = createPostInputSchema.parse(args.input);
  const now = new Date().toISOString();
  const postId = id("post");
  const status = input.scheduledAt ? "scheduled" : "queued";

  return {
    post: {
      id: postId,
      user_id: args.userId,
      content_format: input.contentFormat,
      caption_base: input.captionBase,
      scheduled_at: input.scheduledAt,
      status,
      created_at: now,
    },
    postMedia: input.mediaAssetIds.map((mediaAssetId, index) => ({
      id: id("post_media", index),
      post_id: postId,
      media_asset_id: mediaAssetId,
      sort_order: index,
      role: index === 0 ? "primary" : "secondary",
    })),
    targets: input.targets.map((target, index) => ({
      id: id("target", index),
      post_id: postId,
      platform: target.platform,
      social_account_id: target.socialAccountId ?? null,
      status,
      platform_post_id: null,
      error_message: null,
      options_json: target.options,
      created_at: now,
      updated_at: now,
    })),
  };
}

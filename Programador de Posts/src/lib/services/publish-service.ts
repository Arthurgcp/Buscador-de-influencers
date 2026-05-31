import { connectors } from "@/lib/connectors";
import type { ConnectorMedia } from "@/lib/connectors/types";
import type { PostRow, PostTargetRow } from "@/lib/db/types";

type PublishTargetsArgs = {
  post: PostRow;
  media: ConnectorMedia[];
  targets: PostTargetRow[];
};

export async function publishTargets(
  args: PublishTargetsArgs,
): Promise<PostTargetRow[]> {
  return Promise.all(
    args.targets.map(async (target) => {
      const connector = connectors[target.platform];
      const validation = connector.validate({
        contentFormat: args.post.content_format,
        media: args.media,
        options: target.options_json,
      });

      if (!validation.ok) {
        return {
          ...target,
          status: "failed",
          error_message: validation.errors.join("; "),
          updated_at: new Date().toISOString(),
        };
      }

      try {
        const published = await connector.publish({
          postId: args.post.id,
          targetId: target.id,
          captionBase: args.post.caption_base,
          contentFormat: args.post.content_format,
          media: args.media,
          options: target.options_json,
        });

        return {
          ...target,
          status: "published",
          platform_post_id: published.platformPostId,
          error_message: null,
          updated_at: new Date().toISOString(),
        };
      } catch (error) {
        return {
          ...target,
          status: "failed",
          error_message:
            error instanceof Error ? error.message : "Unknown publish error",
          updated_at: new Date().toISOString(),
        };
      }
    }),
  );
}

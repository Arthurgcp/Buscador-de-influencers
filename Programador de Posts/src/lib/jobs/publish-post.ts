import type { ConnectorMedia } from "@/lib/connectors/types";
import type { PostRow, PostTargetRow } from "@/lib/db/types";
import { publishTargets } from "@/lib/services/publish-service";

export type PublishPostJobInput = {
  post: PostRow;
  media: ConnectorMedia[];
  targets: PostTargetRow[];
};

export async function runPublishPostJob(
  input: PublishPostJobInput,
): Promise<PostTargetRow[]> {
  return publishTargets(input);
}

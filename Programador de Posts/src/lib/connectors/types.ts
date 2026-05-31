import type { ContentFormat, Platform } from "@/lib/domain/content";

export type ConnectorMedia = {
  type: "video" | "image";
  mimeType: string;
  sizeBytes: number;
  width?: number | null;
  height?: number | null;
  durationS?: number | null;
  publicUrl?: string;
};

export type ConnectorValidationInput = {
  contentFormat: ContentFormat;
  media: ConnectorMedia[];
  options: Record<string, unknown>;
};

export type ConnectorValidationResult =
  | { ok: true; errors: [] }
  | { ok: false; errors: string[] };

export type PublishInput = ConnectorValidationInput & {
  postId: string;
  targetId: string;
  captionBase: string;
};

export type PublishResult = {
  platformPostId: string;
};

export type PlatformConnector = {
  platform: Platform;
  supports(format: ContentFormat): boolean;
  validate(input: ConnectorValidationInput): ConnectorValidationResult;
  publish(input: PublishInput): Promise<PublishResult>;
};

export function validation(errors: string[]): ConnectorValidationResult {
  return errors.length === 0 ? { ok: true, errors: [] } : { ok: false, errors };
}

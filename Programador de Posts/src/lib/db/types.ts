import type {
  ContentFormat,
  Platform,
  TargetStatus,
} from "@/lib/domain/content";

export type UserRow = {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
};

export type SocialAccountRow = {
  id: string;
  user_id: string;
  platform: Platform;
  account_name: string;
  account_external_id: string;
  access_token_enc: string;
  refresh_token_enc: string | null;
  token_expires_at: string | null;
  scopes: string[];
  created_at: string;
};

export type MediaAssetRow = {
  id: string;
  user_id: string;
  storage_key: string;
  public_url: string;
  type: "video" | "image";
  mime_type: string;
  width: number | null;
  height: number | null;
  duration_s: number | null;
  size_bytes: number;
  created_at: string;
};

export type PostRow = {
  id: string;
  user_id: string;
  content_format: ContentFormat;
  caption_base: string;
  scheduled_at: string | null;
  status: TargetStatus;
  created_at: string;
};

export type PostMediaRow = {
  id: string;
  post_id: string;
  media_asset_id: string;
  sort_order: number;
  role: string;
};

export type PostTargetRow = {
  id: string;
  post_id: string;
  platform: Platform;
  social_account_id: string | null;
  status: TargetStatus;
  platform_post_id: string | null;
  error_message: string | null;
  options_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

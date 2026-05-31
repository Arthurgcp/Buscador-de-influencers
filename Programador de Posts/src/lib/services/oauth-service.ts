import type { Platform } from "@/lib/domain/content";

type OAuthStartArgs = {
  platform: Platform;
  clientId: string;
  redirectUri: string;
  state: string;
};

const oauthConfig: Record<
  Platform,
  { baseUrl: string; clientParam: string; scopes: string[] }
> = {
  tiktok: {
    baseUrl: "https://www.tiktok.com/v2/auth/authorize/",
    clientParam: "client_key",
    scopes: ["video.publish", "video.upload", "user.info.basic"],
  },
  instagram: {
    baseUrl: "https://www.facebook.com/v20.0/dialog/oauth",
    clientParam: "client_id",
    scopes: [
      "instagram_basic",
      "instagram_content_publish",
      "pages_show_list",
      "pages_read_engagement",
    ],
  },
  facebook: {
    baseUrl: "https://www.facebook.com/v20.0/dialog/oauth",
    clientParam: "client_id",
    scopes: ["pages_show_list", "pages_read_engagement", "pages_manage_posts"],
  },
  youtube: {
    baseUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    clientParam: "client_id",
    scopes: ["https://www.googleapis.com/auth/youtube.upload"],
  },
};

export function buildOAuthStartUrl(args: OAuthStartArgs): string {
  const config = oauthConfig[args.platform];
  const url = new URL(config.baseUrl);
  url.searchParams.set(config.clientParam, args.clientId);
  url.searchParams.set("redirect_uri", args.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", config.scopes.join(" "));
  url.searchParams.set("state", args.state);
  return url.toString();
}

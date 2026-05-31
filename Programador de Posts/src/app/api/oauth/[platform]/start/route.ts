import { NextResponse } from "next/server";
import { platformsForPhaseOne, type Platform } from "@/lib/domain/content";
import { buildOAuthStartUrl } from "@/lib/services/oauth-service";

function parsePlatform(platform: string): Platform | null {
  return platformsForPhaseOne.includes(platform as Platform)
    ? (platform as Platform)
    : null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ platform: string }> },
) {
  const parsedParams = await params;
  const platform = parsePlatform(parsedParams.platform);
  if (!platform) {
    return NextResponse.json({ error: "Unsupported platform" }, { status: 404 });
  }

  const requestUrl = new URL(request.url);
  const clientId =
    process.env[`${platform.toUpperCase()}_CLIENT_ID`] ?? "missing-client-id";
  const redirectUri = `${requestUrl.origin}/api/oauth/${platform}/callback`;
  const state = crypto.randomUUID();
  const url = buildOAuthStartUrl({ platform, clientId, redirectUri, state });

  return NextResponse.redirect(url);
}

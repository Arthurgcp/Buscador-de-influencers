import { NextResponse } from "next/server";
import { platformsForPhaseOne, type Platform } from "@/lib/domain/content";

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

  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) {
    return NextResponse.json(
      { error: "OAuth code is required" },
      { status: 400 },
    );
  }

  return NextResponse.json({
    platform,
    status: "received_code",
    codePreview: `${code.slice(0, 4)}...`,
  });
}

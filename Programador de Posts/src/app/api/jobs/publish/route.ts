import { NextResponse } from "next/server";
import { runPublishPostJob } from "@/lib/jobs/publish-post";

export async function POST(request: Request) {
  const body = await request.json();
  const targets = await runPublishPostJob(body);
  return NextResponse.json({ targets }, { status: 200 });
}

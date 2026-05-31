import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { createPostDraft } from "@/lib/services/post-service";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, ...input } = body;

    if (typeof userId !== "string" || userId.length === 0) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const draft = createPostDraft({ userId, input });
    return NextResponse.json(draft, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message ?? "Invalid post input" },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Unable to create post" },
      { status: 500 },
    );
  }
}

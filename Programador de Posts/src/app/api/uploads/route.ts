import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json();
  if (typeof body.fileName !== "string" || typeof body.mimeType !== "string") {
    return NextResponse.json(
      { error: "fileName and mimeType are required" },
      { status: 400 },
    );
  }

  return NextResponse.json(
    {
      storageKey: `uploads/${Date.now()}-${body.fileName}`,
      uploadUrl: "/api/uploads/mock-upload",
      publicUrl: `https://cdn.example/${body.fileName}`,
    },
    { status: 201 },
  );
}

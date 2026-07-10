import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { reorderTodos } from "@/lib/todos-service";

const bodySchema = z.object({
  ids: z.array(z.string().uuid()).min(1),
});

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { message: "Invalid JSON body", code: "bad_request" } },
      { status: 400 },
    );
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          message: "Validation failed",
          code: "validation_error",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  try {
    await reorderTodos(auth.userId, parsed.data.ids);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    const isClient =
      message.includes("orderedIds") || message.includes("unknown");
    return NextResponse.json(
      {
        error: {
          message,
          code: isClient ? "bad_request" : "server_error",
        },
      },
      { status: isClient ? 400 : 500 },
    );
  }
}

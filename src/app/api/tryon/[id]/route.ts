import { NextRequest, NextResponse } from "next/server";
import { pollTryOnSession } from "@/lib/clothsy-service";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Missing try-on job id." }, { status: 400 });
    }

    const job = await pollTryOnSession(id);
    if (!job) {
      return NextResponse.json({ error: "Try-on session not found." }, { status: 404 });
    }

    return NextResponse.json({
      id: job.id,
      status: job.status,
      mode: job.mode,
      cached: job.cached,
      garmentTitle: job.garmentTitle,
      resultUrl: job.resultUrl,
      aiLabel: job.aiLabel,
      message: job.message,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to poll try-on status.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

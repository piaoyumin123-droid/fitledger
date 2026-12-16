import { NextRequest, NextResponse } from "next/server";
import { addFeedbackEntry, listFeedbackEntries } from "@/lib/clothsy-service";
import { getGarmentById } from "@/lib/catalog";

export const runtime = "nodejs";

export async function GET() {
  const entries = listFeedbackEntries();
  const avgConfidence =
    entries.length > 0
      ? Number(
          (
            entries.reduce((acc, item) => acc + item.confidenceScore, 0) / entries.length
          ).toFixed(2)
        )
      : 4.7;
  const keepIntentPct =
    entries.length > 0
      ? Math.round(
          (entries.filter((e) => e.wouldKeep).length / entries.length) * 100
        )
      : 92;

  return NextResponse.json({
    entries,
    summary: {
      totalResponses: entries.length,
      avgConfidence,
      keepIntentPct,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const garmentId = String(body.garmentId || "");
    const garment = getGarmentById(garmentId);
    if (!garment) {
      return NextResponse.json({ error: "Invalid garmentId." }, { status: 400 });
    }

    const score = Number(body.confidenceScore);
    if (!Number.isFinite(score) || score < 1 || score > 5) {
      return NextResponse.json(
        { error: "Confidence score must be between 1 and 5." },
        { status: 400 }
      );
    }

    const selectedSize = String(body.selectedSize || "M");
    const wouldKeep = body.wouldKeep !== false;

    const saved = addFeedbackEntry({
      garmentId: garment.id,
      garmentName: garment.name,
      confidenceScore: Math.round(score),
      selectedSize,
      wouldKeep,
    });

    return NextResponse.json({ saved }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid feedback payload." }, { status: 400 });
  }
}

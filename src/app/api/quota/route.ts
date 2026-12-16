import { NextRequest, NextResponse } from "next/server";
import { getSystemQuotaOverview } from "@/lib/clothsy-service";

export const runtime = "nodejs";

function extractClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

export async function GET(req: NextRequest) {
  const clientIp = extractClientIp(req);
  const judgePasscode = req.headers.get("x-judge-passcode");
  const overview = await getSystemQuotaOverview(clientIp, judgePasscode);
  return NextResponse.json(overview);
}

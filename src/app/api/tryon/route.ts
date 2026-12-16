import { NextRequest, NextResponse } from "next/server";
import { MAX_IMAGE_BYTES } from "clothsy-ai";
import { createTryOnSession, getSystemQuotaOverview } from "@/lib/clothsy-service";

export const runtime = "nodejs";

function extractClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

export async function POST(req: NextRequest) {
  try {
    const clientIp = extractClientIp(req);
    const judgePasscode = req.headers.get("x-judge-passcode");
    const contentType = req.headers.get("content-type") || "";

    let garmentId = "";
    let presetModelId: string | undefined;
    let consent = false;
    let preferInstantDemo = false;
    let uploadedPersonBuffer: Buffer | undefined;
    let uploadedPersonMime: "image/jpeg" | "image/png" | undefined;
    let uploadedFilename: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      garmentId = String(formData.get("garmentId") || "");
      presetModelId = formData.get("presetModelId")
        ? String(formData.get("presetModelId"))
        : undefined;
      consent = String(formData.get("consent")) === "true";
      preferInstantDemo = String(formData.get("preferInstantDemo")) === "true";

      const file = formData.get("personImage");
      if (file && file instanceof File && file.size > 0) {
        if (file.size > MAX_IMAGE_BYTES) {
          return NextResponse.json(
            { error: "Uploaded photo exceeds the 4 MB Clothsy API limit." },
            { status: 400 }
          );
        }
        if (file.type !== "image/jpeg" && file.type !== "image/png") {
          return NextResponse.json(
            { error: "Only JPEG and PNG shopper photos are supported." },
            { status: 400 }
          );
        }
        uploadedPersonBuffer = Buffer.from(await file.arrayBuffer());
        uploadedPersonMime = file.type;
        uploadedFilename = file.name || "shopper-upload.jpg";
      }
    } else {
      const body = await req.json();
      garmentId = String(body.garmentId || "");
      presetModelId = body.presetModelId ? String(body.presetModelId) : undefined;
      consent = body.consent === true;
      preferInstantDemo = body.preferInstantDemo === true;
    }

    if (!garmentId) {
      return NextResponse.json({ error: "Missing garmentId." }, { status: 400 });
    }
    if (!consent) {
      return NextResponse.json(
        {
          error:
            "Adult portrait consent is mandatory. Confirm the consent checkbox (consent: true) before running try-on.",
        },
        { status: 400 }
      );
    }

    const job = await createTryOnSession({
      garmentId,
      presetModelId,
      uploadedPersonBuffer,
      uploadedPersonMime,
      uploadedFilename,
      consent: true,
      clientIp,
      judgePasscode,
      preferInstantDemo,
    });

    const quota = await getSystemQuotaOverview(clientIp, judgePasscode);

    return NextResponse.json({
      id: job.id,
      status: job.status,
      mode: job.mode,
      cached: job.cached,
      garmentTitle: job.garmentTitle,
      resultUrl: job.status === "success" ? job.resultUrl : null,
      aiLabel: job.aiLabel,
      quota,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to start try-on session.";
    const status = message.includes("limit") ? 429 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

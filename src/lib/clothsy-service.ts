// 服务端专属：Clothsy AI SDK 集成 + 4 层零废额度防爆架构
// 严禁在浏览器端引用本文件；CLOTHSY_API_KEY 仅存于服务端环境变量

import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { Clothsy, friendlyMessage } from "clothsy-ai";
import {
  findInstantSample,
  getGarmentById,
  getPresetModelById,
  INSTANT_DEMO_SAMPLES,
} from "./catalog";

export interface TryOnJobRecord {
  id: string;
  status: "pending" | "success" | "failed";
  mode: "instant-demo" | "mock" | "live";
  cached: boolean;
  garmentId: string;
  garmentTitle: string;
  resultUrl: string | null;
  aiLabel: "AI-Generated Try-On";
  createdAt: number;
  readyAt?: number;
  message?: string;
  cacheKey?: string;
}

export interface FeedbackEntry {
  id: string;
  garmentId: string;
  garmentName: string;
  confidenceScore: number; // 1-5
  selectedSize: string;
  wouldKeep: boolean;
  createdAt: string;
}

// 进程内轻量状态（支持 Vercel Serverless 热实例复用 + 磁盘缓存兜底）
const globalState = globalThis as unknown as {
  __fitledgerCache?: Map<string, string>;
  __fitledgerJobs?: Map<string, TryOnJobRecord>;
  __fitledgerIpUsage?: Map<string, { date: string; count: number }>;
  __fitledgerFeedback?: FeedbackEntry[];
  __fitledgerCreditsCache?: { value: number | null; fetchedAt: number };
};

const resultCache = (globalState.__fitledgerCache ??= new Map<string, string>());
const jobStore = (globalState.__fitledgerJobs ??= new Map<string, TryOnJobRecord>());
const ipUsageStore = (globalState.__fitledgerIpUsage ??= new Map());
const feedbackStore = (globalState.__fitledgerFeedback ??= [
  {
    id: "fb-seed-1",
    garmentId: "sku-camel-trench",
    garmentName: "Double-Breasted Camel Trench",
    confidenceScore: 5,
    selectedSize: "S",
    wouldKeep: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
  },
  {
    id: "fb-seed-2",
    garmentId: "sku-denim-jacket",
    garmentName: "Cropped Raw Denim Jacket",
    confidenceScore: 5,
    selectedSize: "S",
    wouldKeep: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
  },
  {
    id: "fb-seed-3",
    garmentId: "sku-silk-blazer",
    garmentName: "Structured Ivory Silk Blazer",
    confidenceScore: 4,
    selectedSize: "M",
    wouldKeep: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 11).toISOString(),
  },
]);

export function isMockMode(): boolean {
  const flag = process.env.CLOTHSY_MOCK_MODE;
  // 若明确开启 Mock 或未配置真实 API Key，则自动进入零消耗 Mock 模式
  if (flag === "true") return true;
  if (!process.env.CLOTHSY_API_KEY) return true;
  return false;
}

export function getDailyIpLimit(): number {
  const parsed = Number(process.env.DAILY_IP_TRYON_LIMIT ?? "3");
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 3;
}

export function isJudgePasscodeValid(passcode?: string | null): boolean {
  const expected = process.env.JUDGE_PASSCODE?.trim();
  if (!expected || !passcode) return false;
  return passcode.trim() === expected;
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getIpQuotaStatus(ip: string, isJudge: boolean) {
  const limit = getDailyIpLimit();
  const today = getTodayKey();
  const entry = ipUsageStore.get(ip);
  const used = entry && entry.date === today ? entry.count : 0;
  return {
    limit,
    used,
    remaining: isJudge ? 999 : Math.max(0, limit - used),
    isJudge,
  };
}

function consumeIpQuota(ip: string, isJudge: boolean) {
  if (isJudge) return;
  const today = getTodayKey();
  const entry = ipUsageStore.get(ip);
  if (!entry || entry.date !== today) {
    ipUsageStore.set(ip, { date: today, count: 1 });
  } else {
    entry.count += 1;
  }
}

export function computeContentHash(personKey: Buffer | string, garmentId: string): string {
  const hash = crypto.createHash("sha256");
  hash.update(typeof personKey === "string" ? Buffer.from(personKey) : personKey);
  hash.update("::");
  hash.update(garmentId);
  return hash.digest("hex");
}

function getClothsyClient(): Clothsy {
  const apiKey = process.env.CLOTHSY_API_KEY;
  if (!apiKey) {
    throw new Error("CLOTHSY_API_KEY is not configured on the server.");
  }
  return new Clothsy({ apiKey });
}

/**
 * 将 Clothsy 返回的 24h 临时 resultUrl 服务端拉取并持久化转存
 * 优先转存为可持久化数据 URI（兼容 Vercel 无状态部署，零外链过期风险）
 */
async function persistRemoteResultImage(remoteUrl: string): Promise<string> {
  try {
    const res = await fetch(remoteUrl);
    if (!res.ok) return remoteUrl;
    const contentType = res.headers.get("content-type") || "image/jpeg";
    const arrayBuffer = await res.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    return `data:${contentType};base64,${base64}`;
  } catch {
    return remoteUrl;
  }
}

async function readLocalPublicAsset(publicPath: string): Promise<{
  buffer: Buffer;
  contentType: "image/jpeg" | "image/png";
  filename: string;
}> {
  const cleanRel = publicPath.replace(/^\/+/, "");
  const fullPath = path.join(process.cwd(), "public", cleanRel);
  const buffer = await fs.readFile(fullPath);
  const isPng = fullPath.toLowerCase().endsWith(".png");
  return {
    buffer,
    contentType: isPng ? "image/png" : "image/jpeg",
    filename: path.basename(fullPath),
  };
}

function pickMockFallbackImage(garmentId: string): string {
  const match = INSTANT_DEMO_SAMPLES.find((s) => s.garmentId === garmentId);
  return match ? match.resultUrl : "/images/tryon-claire-denim.png";
}

export async function createTryOnSession(params: {
  garmentId: string;
  presetModelId?: string;
  uploadedPersonBuffer?: Buffer;
  uploadedPersonMime?: "image/jpeg" | "image/png";
  uploadedFilename?: string;
  consent: boolean;
  clientIp: string;
  judgePasscode?: string | null;
  preferInstantDemo?: boolean;
}): Promise<TryOnJobRecord> {
  if (!params.consent) {
    throw new Error("Explicit adult portrait consent (consent: true) is required.");
  }

  const garment = getGarmentById(params.garmentId);
  if (!garment) {
    throw new Error("Requested garment SKU was not found.");
  }

  // Layer 3: Instant Demo Mode（预置模特 + 预置样本，0 消耗秒返）
  if (params.presetModelId && !params.uploadedPersonBuffer && params.preferInstantDemo) {
    const instant = findInstantSample(params.presetModelId, garment.id);
    if (instant) {
      const id = `instant_${crypto.randomBytes(6).toString("hex")}`;
      const record: TryOnJobRecord = {
        id,
        status: "success",
        mode: "instant-demo",
        cached: true,
        garmentId: garment.id,
        garmentTitle: garment.clothsyTitle,
        resultUrl: instant.resultUrl,
        aiLabel: "AI-Generated Try-On",
        createdAt: Date.now(),
      };
      jobStore.set(id, record);
      return record;
    }
  }

  // Layer 2: 内容哈希缓存命中（同人同衣永不重复扣费）
  const personFingerprint = params.uploadedPersonBuffer
    ? params.uploadedPersonBuffer
    : `preset:${params.presetModelId || "model-claire"}`;
  const cacheKey = computeContentHash(personFingerprint, garment.id);
  const cachedResult = resultCache.get(cacheKey);
  if (cachedResult) {
    const id = `cache_${crypto.randomBytes(6).toString("hex")}`;
    const record: TryOnJobRecord = {
      id,
      status: "success",
      mode: isMockMode() ? "mock" : "live",
      cached: true,
      garmentId: garment.id,
      garmentTitle: garment.clothsyTitle,
      resultUrl: cachedResult,
      aiLabel: "AI-Generated Try-On",
      createdAt: Date.now(),
      cacheKey,
    };
    jobStore.set(id, record);
    return record;
  }

  // Layer 4: 实时防刷限流 + 评委通行口令校验
  const isJudge = isJudgePasscodeValid(params.judgePasscode);
  const quota = getIpQuotaStatus(params.clientIp, isJudge);
  if (quota.remaining <= 0) {
    throw new Error(
      `Daily live try-on limit (${quota.limit}/day) reached for this IP. Switch to Instant Demo Mode or enter the Judge Passcode for unlimited testing.`
    );
  }

  // Layer 1: 开发期 Mock 模式（模拟 1.8s 真实轮询，0 消耗 API 额度）
  if (isMockMode()) {
    consumeIpQuota(params.clientIp, isJudge);
    const id = `mock_${crypto.randomBytes(6).toString("hex")}`;
    const instant = params.presetModelId
      ? findInstantSample(params.presetModelId, garment.id)
      : undefined;
    const resultUrl = instant ? instant.resultUrl : pickMockFallbackImage(garment.id);
    const record: TryOnJobRecord = {
      id,
      status: "pending",
      mode: "mock",
      cached: false,
      garmentId: garment.id,
      garmentTitle: garment.clothsyTitle,
      resultUrl,
      aiLabel: "AI-Generated Try-On",
      createdAt: Date.now(),
      readyAt: Date.now() + 1800,
      cacheKey,
    };
    jobStore.set(id, record);
    return record;
  }

  // Live Clothsy AI SDK 调用（真实深度集成）
  try {
    const clothsy = getClothsyClient();

    // 1. 上传人物图到 /api/v1/images（免费，24h 有效）
    let personImageId: string;
    if (params.uploadedPersonBuffer) {
      const uploadedPerson = await clothsy.images.upload(
        new Uint8Array(params.uploadedPersonBuffer),
        {
          filename: params.uploadedFilename || "shopper.jpg",
          contentType: params.uploadedPersonMime || "image/jpeg",
        }
      );
      personImageId = uploadedPerson.id;
    } else {
      const model = getPresetModelById(params.presetModelId || "model-claire")!;
      const localModel = await readLocalPublicAsset(model.imageUrl);
      const uploadedModel = await clothsy.images.upload(
        new Uint8Array(localModel.buffer),
        {
          filename: localModel.filename,
          contentType: localModel.contentType,
        }
      );
      personImageId = uploadedModel.id;
    }

    // 2. 上传服装图到 /api/v1/images
    const localGarment = await readLocalPublicAsset(garment.imageUrl);
    const uploadedGarment = await clothsy.images.upload(
      new Uint8Array(localGarment.buffer),
      {
        filename: localGarment.filename,
        contentType: localGarment.contentType,
      }
    );

    // 3. 创建试穿任务（必传清晰英文品类 title 与 consent: true）
    const created = await clothsy.tryons.create({
      person: { imageId: personImageId },
      garment: { imageId: uploadedGarment.id },
      title: garment.clothsyTitle,
      consent: true,
      idempotencyKey: `fl_${cacheKey.slice(0, 32)}`,
    });

    consumeIpQuota(params.clientIp, isJudge);

    const record: TryOnJobRecord = {
      id: created.id,
      status: created.status,
      mode: "live",
      cached: false,
      garmentId: garment.id,
      garmentTitle: garment.clothsyTitle,
      resultUrl: null,
      aiLabel: "AI-Generated Try-On",
      createdAt: Date.now(),
      cacheKey,
    };
    jobStore.set(created.id, record);
    return record;
  } catch (err) {
    throw new Error(friendlyMessage(err));
  }
}

export async function pollTryOnSession(id: string): Promise<TryOnJobRecord | null> {
  const existing = jobStore.get(id);

  // Mock / Instant / Cache 任务
  if (existing && existing.mode !== "live") {
    if (existing.status === "pending" && existing.readyAt && Date.now() >= existing.readyAt) {
      existing.status = "success";
      if (existing.cacheKey && existing.resultUrl) {
        resultCache.set(existing.cacheKey, existing.resultUrl);
      }
    }
    return {
      ...existing,
      // pending 时不提前暴露结果图
      resultUrl: existing.status === "success" ? existing.resultUrl : null,
    };
  }

  // Live 模式轮询 Clothsy AI
  if (!isMockMode()) {
    try {
      const clothsy = getClothsyClient();
      const liveState = await clothsy.tryons.retrieve(id);

      let persistedUrl = existing?.resultUrl ?? null;
      if (liveState.status === "success" && liveState.resultUrl) {
        if (!persistedUrl) {
          persistedUrl = await persistRemoteResultImage(liveState.resultUrl);
        }
        if (existing?.cacheKey) {
          resultCache.set(existing.cacheKey, persistedUrl);
        }
      }

      const updated: TryOnJobRecord = {
        id: liveState.id,
        status: liveState.status,
        mode: "live",
        cached: false,
        garmentId: existing?.garmentId || "unknown",
        garmentTitle: existing?.garmentTitle || "Virtual Try-On",
        resultUrl: liveState.status === "success" ? persistedUrl : null,
        aiLabel: "AI-Generated Try-On",
        createdAt: existing?.createdAt || Date.now(),
        message: liveState.message,
        cacheKey: existing?.cacheKey,
      };
      jobStore.set(id, updated);
      return updated;
    } catch (err) {
      throw new Error(friendlyMessage(err));
    }
  }

  return existing ?? null;
}

export async function getSystemQuotaOverview(ip: string, judgePasscode?: string | null) {
  const mock = isMockMode();
  const isJudge = isJudgePasscodeValid(judgePasscode);
  const ipQuota = getIpQuotaStatus(ip, isJudge);

  let accountCredits: number | null = mock ? 100 : null;
  if (!mock) {
    const cached = globalState.__fitledgerCreditsCache;
    if (cached && Date.now() - cached.fetchedAt < 60_000) {
      accountCredits = cached.value;
    } else {
      try {
        const clothsy = getClothsyClient();
        accountCredits = await clothsy.account.credits();
        globalState.__fitledgerCreditsCache = {
          value: accountCredits,
          fetchedAt: Date.now(),
        };
      } catch {
        accountCredits = null;
      }
    }
  }

  return {
    mode: mock ? "mock" : "live",
    apiConfigured: Boolean(process.env.CLOTHSY_API_KEY),
    accountCredits,
    cacheEntries: resultCache.size,
    ipQuota,
  };
}

export function listFeedbackEntries(): FeedbackEntry[] {
  return [...feedbackStore];
}

export function addFeedbackEntry(entry: Omit<FeedbackEntry, "id" | "createdAt">): FeedbackEntry {
  const item: FeedbackEntry = {
    ...entry,
    id: `fb_${crypto.randomBytes(4).toString("hex")}`,
    createdAt: new Date().toISOString(),
  };
  feedbackStore.unshift(item);
  if (feedbackStore.length > 50) feedbackStore.pop();
  return item;
}

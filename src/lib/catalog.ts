// FitLedger 商品目录、预置成年人模特与 0 消耗 Instant Demo 样本配置

export interface GarmentSKU {
  id: string;
  skuCode: string;
  name: string;
  /** 传给 Clothsy AI /tryons 的精确英文品类名称，用于显著提升试穿贴合度 */
  clothsyTitle: string;
  brandLine: string;
  category: "Outerwear" | "Tailoring" | "Knitwear";
  priceUsd: number;
  colorway: string;
  fabric: string;
  fitProfile: string;
  sizes: ("XS" | "S" | "M" | "L" | "XL")[];
  imageUrl: string;
  /** 经营学基准数据：用于 Merchant ROI 看板与单品退货分析 */
  baselineReturnRate: number; // e.g., 34.2 (%)
  projectedReturnRate: number; // e.g., 21.8 (%)
  monthlyUnitsSold: number;
  tryOnAdoptionRate: number; // e.g., 46 (%)
  conversionLiftPct: number; // e.g., 28.5 (%)
  reverseLogisticsCostUsd: number;
  sizeAdvice: Record<string, string>;
  completeTheLookIds: string[];
  description: string;
}

export interface PresetModel {
  id: string;
  name: string;
  label: string;
  heightCm: number;
  usualSize: "S" | "M" | "L";
  buildNote: string;
  imageUrl: string;
}

export interface InstantDemoSample {
  id: string;
  modelId: string;
  garmentId: string;
  resultUrl: string;
  fitScore: number;
  recommendedSize: "XS" | "S" | "M" | "L" | "XL";
  fitNotes: string;
  stylingTip: string;
}

export const GARMENTS: GarmentSKU[] = [
  {
    id: "sku-denim-jacket",
    skuCode: "FL-OUT-014",
    name: "Cropped Raw Denim Jacket",
    clothsyTitle: "Cropped Raw Indigo Selvedge Denim Jacket",
    brandLine: "Atelier Core",
    category: "Outerwear",
    priceUsd: 245,
    colorway: "Deep Raw Indigo",
    fabric: "13.5oz Japanese Selvedge Cotton",
    fitProfile: "Boxy cropped silhouette, structured shoulder",
    sizes: ["XS", "S", "M", "L", "XL"],
    imageUrl: "/images/garment-denim-jacket.png",
    baselineReturnRate: 34.5,
    projectedReturnRate: 21.2,
    monthlyUnitsSold: 420,
    tryOnAdoptionRate: 52,
    conversionLiftPct: 31.4,
    reverseLogisticsCostUsd: 24,
    sizeAdvice: {
      XS: "Tailored cropped break right at high-rise waistbands.",
      S: "True-to-size editorial fit with room for a fine tee underneath.",
      M: "Slightly relaxed shoulder drape for layering over light knits.",
      L: "Generous boxy volume; size down for a sharper waist line.",
      XL: "Structured oversized silhouette with full sleeve length.",
    },
    completeTheLookIds: ["sku-cashmere-knit", "sku-camel-trench"],
    description:
      "Architectural cropped denim jacket cut from unwashed Japanese selvedge with matte antique brass hardware.",
  },
  {
    id: "sku-camel-trench",
    skuCode: "FL-OUT-029",
    name: "Double-Breasted Camel Trench",
    clothsyTitle: "Double-Breasted Camel Wool-Blend Trench Coat",
    brandLine: "Signature Outerwear",
    category: "Outerwear",
    priceUsd: 490,
    colorway: "Warm Sand Camel",
    fabric: "78% Virgin Wool, 22% Technical Gabardine",
    fitProfile: "Fluid elongated drape, storm flap back",
    sizes: ["XS", "S", "M", "L", "XL"],
    imageUrl: "/images/garment-camel-trench.png",
    baselineReturnRate: 39.8,
    projectedReturnRate: 23.4,
    monthlyUnitsSold: 295,
    tryOnAdoptionRate: 61,
    conversionLiftPct: 36.2,
    reverseLogisticsCostUsd: 32,
    sizeAdvice: {
      XS: "Clean mid-calf line for frames under 165cm.",
      S: "Balanced drape with effortless room over suiting.",
      M: "Signature runway proportion; belt cinches cleanly at waist.",
      L: "Accommodates heavyweight knitwear without shoulder pull.",
      XL: "Full architectural sweep with extended cuff tabs.",
    },
    completeTheLookIds: ["sku-silk-blazer", "sku-cashmere-knit"],
    description:
      "Full-length double-breasted trench tailored in brushed virgin wool gabardine with genuine horn buttons.",
  },
  {
    id: "sku-silk-blazer",
    skuCode: "FL-TLR-008",
    name: "Structured Ivory Silk Blazer",
    clothsyTitle: "Structured Ivory Silk-Wool Tailored Blazer",
    brandLine: "Evening Tailoring",
    category: "Tailoring",
    priceUsd: 380,
    colorway: "Soft Alabaster Ivory",
    fabric: "62% Virgin Wool, 38% Mulberry Silk",
    fitProfile: "Precision waist suppression, sharp padded shoulder",
    sizes: ["XS", "S", "M", "L", "XL"],
    imageUrl: "/images/garment-silk-blazer.png",
    baselineReturnRate: 36.2,
    projectedReturnRate: 22.0,
    monthlyUnitsSold: 340,
    tryOnAdoptionRate: 57,
    conversionLiftPct: 29.8,
    reverseLogisticsCostUsd: 28,
    sizeAdvice: {
      XS: "Sculpted narrow lapel line for petite shoulders.",
      S: "Crisp single-button closure with zero collar gap.",
      M: "Classic tailored balance across chest and waist.",
      L: "Relaxed executive drape; ideal if between sizes.",
      XL: "Extended torso length with clean back vent.",
    },
    completeTheLookIds: ["sku-camel-trench", "sku-denim-jacket"],
    description:
      "Single-breasted tailored blazer woven from luminous mulberry silk and fine merino wool for crisp structure.",
  },
  {
    id: "sku-cashmere-knit",
    skuCode: "FL-KNT-041",
    name: "Ribbed Charcoal Cashmere Knit",
    clothsyTitle: "Ribbed Charcoal Cashmere Turtleneck Sweater",
    brandLine: "Atelier Knitwear",
    category: "Knitwear",
    priceUsd: 295,
    colorway: "Deep Graphite Charcoal",
    fabric: "100% Grade-A Inner Mongolian Cashmere",
    fitProfile: "Medium-gauge rib, sculpted mock-high neck",
    sizes: ["XS", "S", "M", "L", "XL"],
    imageUrl: "/images/garment-cashmere-knit.png",
    baselineReturnRate: 26.4,
    projectedReturnRate: 17.1,
    monthlyUnitsSold: 510,
    tryOnAdoptionRate: 44,
    conversionLiftPct: 24.5,
    reverseLogisticsCostUsd: 21,
    sizeAdvice: {
      XS: "Close-to-body base layer silhouette.",
      S: "Refined trim fit that tucks smoothly into tailored trousers.",
      M: "Relaxed modern ease across chest and biceps.",
      L: "Comfortable mid-weight knit with natural shoulder drop.",
      XL: "Easy lounge-tailoring proportion with elongated cuffs.",
    },
    completeTheLookIds: ["sku-denim-jacket", "sku-camel-trench"],
    description:
      "Seven-gauge ribbed turtleneck knitted from traceable Grade-A cashmere for breathable structure without bulk.",
  },
];

export const PRESET_MODELS: PresetModel[] = [
  {
    id: "model-claire",
    name: "Claire",
    label: "Claire · 171cm · Usually S",
    heightCm: 171,
    usualSize: "S",
    buildNote: "Slim-athletic frame, standard shoulder width",
    imageUrl: "/images/model-claire-base.png",
  },
  {
    id: "model-marcus",
    name: "Marcus",
    label: "Marcus · 183cm · Usually M",
    heightCm: 183,
    usualSize: "M",
    buildNote: "Tailored medium frame, broad shoulder line",
    imageUrl: "/images/model-marcus-base.png",
  },
];

export const INSTANT_DEMO_SAMPLES: InstantDemoSample[] = [
  {
    id: "demo-claire-denim",
    modelId: "model-claire",
    garmentId: "sku-denim-jacket",
    resultUrl: "/images/tryon-claire-denim.png",
    fitScore: 95,
    recommendedSize: "S",
    fitNotes: "Cropped hem hits cleanly at the high-waist break with balanced sleeve volume.",
    stylingTip: "Pair over a crisp white tee and tailored black trousers to contrast raw indigo texture.",
  },
  {
    id: "demo-claire-trench",
    modelId: "model-claire",
    garmentId: "sku-camel-trench",
    resultUrl: "/images/tryon-claire-trench.png",
    fitScore: 97,
    recommendedSize: "S",
    fitNotes: "Shoulder seam aligns naturally; lapel proportion elongates torso without overwhelming frame.",
    stylingTip: "Leave unbuttoned for movement or knot the belt slightly off-center for editorial drape.",
  },
  {
    id: "demo-claire-blazer",
    modelId: "model-claire",
    garmentId: "sku-silk-blazer",
    resultUrl: "/images/tryon-claire-blazer.png",
    fitScore: 94,
    recommendedSize: "S",
    fitNotes: "Structured shoulder sits flat with zero lapel bowing; clean single-button waist line.",
    stylingTip: "Works seamlessly from daytime studio wear to evening tailoring with monochrome trousers.",
  },
  {
    id: "demo-marcus-cashmere",
    modelId: "model-marcus",
    garmentId: "sku-cashmere-knit",
    resultUrl: "/images/tryon-marcus-cashmere.png",
    fitScore: 96,
    recommendedSize: "M",
    fitNotes: "Ribbed knit contours cleanly across chest and shoulders without pulling at the neck.",
    stylingTip: "Layer under the Double-Breasted Camel Trench or wear solo with charcoal wool trousers.",
  },
];

export function getGarmentById(id: string): GarmentSKU | undefined {
  return GARMENTS.find((g) => g.id === id);
}

export function getPresetModelById(id: string): PresetModel | undefined {
  return PRESET_MODELS.find((m) => m.id === id);
}

export function findInstantSample(
  modelId: string,
  garmentId: string
): InstantDemoSample | undefined {
  return INSTANT_DEMO_SAMPLES.find(
    (s) => s.modelId === modelId && s.garmentId === garmentId
  );
}

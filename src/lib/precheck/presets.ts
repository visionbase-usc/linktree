import type { BuildingType, CorePosition, DesignStage, Material, RiskLevel } from "./types";

/** 建築類型預設載重（kN/m²），簡化假設值，僅供前期估算 */
export const LOAD_PRESETS: Record<
  BuildingType,
  { label: string; deadLoad: number; liveLoad: number }
> = {
  residential: { label: "住宅", deadLoad: 5.0, liveLoad: 2.0 },
  office: { label: "辦公", deadLoad: 5.0, liveLoad: 3.0 },
  classroom: { label: "教室", deadLoad: 5.0, liveLoad: 2.5 },
  retail: { label: "商場", deadLoad: 5.5, liveLoad: 4.0 },
  assembly: { label: "展演空間", deadLoad: 5.5, liveLoad: 5.0 },
  parking: { label: "停車場", deadLoad: 4.5, liveLoad: 3.0 },
  roof: { label: "屋頂", deadLoad: 4.0, liveLoad: 1.0 },
  landscape: { label: "景觀平台", deadLoad: 8.0, liveLoad: 3.0 },
};

export const MATERIAL_LABELS: Record<Material, string> = {
  RC: "RC 鋼筋混凝土",
  Steel: "鋼構",
  Timber: "木構",
  Hybrid: "混合構造",
};

export const CORE_POSITION_LABELS: Record<CorePosition, string> = {
  center: "居中",
  offset: "偏一側",
  corner: "角落",
  none: "無核心筒 / 未定",
};

export const DESIGN_STAGE_LABELS: Record<DesignStage, string> = {
  concept: "概念設計",
  schematic: "方案設計",
  "design-development": "基本設計",
};

export const RISK_LABELS: Record<RiskLevel, string> = {
  green: "綠燈｜初步合理",
  yellow: "黃燈｜可行但需注意",
  orange: "橘燈｜高風險，建議調整",
  red: "紅燈｜需結構技師優先確認",
};

export const RISK_COLORS: Record<RiskLevel, string> = {
  green: "var(--vb-green)",
  yellow: "var(--vb-yellow)",
  orange: "var(--vb-orange)",
  red: "var(--vb-pink)",
};

/**
 * 跨距風險門檻（m）：[綠→黃, 黃→橘, 橘→紅]
 * 依規格書 7.2 風險分級表，按材料系統調整。
 */
export const SPAN_THRESHOLDS: Record<Material, [number, number, number]> = {
  RC: [6, 9, 12],
  Steel: [9, 12, 16],
  Timber: [6, 8, 10],
  Hybrid: [7, 10, 13],
};

/**
 * 梁深估算比值（連續梁假設）：[深值 L/n（淺）, 淺值 L/n（深）]
 * 例：RC [16, 12] → 梁深介於 L/16 與 L/12。
 */
export const BEAM_DEPTH_RATIOS: Record<Material, [number, number]> = {
  RC: [16, 12],
  Steel: [20, 15],
  Timber: [18, 12],
  Hybrid: [18, 14],
};

/** 懸挑梁深比值：L/8 至 L/5 */
export const CANTILEVER_DEPTH_RATIOS: [number, number] = [8, 5];

/**
 * 碳排係數（粗估，僅供趨勢比較）：
 * 混凝土 kgCO2e/m³、鋼筋與型鋼 kgCO2e/kg、木材（集成材，製造階段）kgCO2e/m³。
 * 未計入木材生物性固碳效益。
 */
export const CARBON_FACTORS = {
  concretePerM3: 320,
  rebarPerKg: 1.2,
  steelPerKg: 2.0,
  timberPerM3: 250,
};

/** 材料密度與估算係數 */
export const QUANTITY_FACTORS = {
  concreteDensity: 2.4, // t/m³
  steelDensity: 7.85, // t/m³
  timberDensity: 0.5, // t/m³
  /** RC 每 m³ 混凝土鋼筋量（kg），前期粗估 */
  rebarPerConcreteM3: 110,
};

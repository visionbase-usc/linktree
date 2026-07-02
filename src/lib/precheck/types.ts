/**
 * 建築方案前期結構快速評估工具 — 資料結構
 *
 * 本工具僅供方案前期評估與溝通參考，不取代結構技師簽證。
 */

export type Material = "RC" | "Steel" | "Timber" | "Hybrid";

export type RiskLevel = "green" | "yellow" | "orange" | "red";

export type BuildingType =
  | "residential"
  | "office"
  | "classroom"
  | "retail"
  | "assembly"
  | "parking"
  | "roof"
  | "landscape";

export type CorePosition = "center" | "offset" | "corner" | "none";

export type DesignStage = "concept" | "schematic" | "design-development";

export type Edge = "north" | "south" | "east" | "west";

export interface PrecheckInput {
  /** 專案基本資訊 */
  projectName: string;
  buildingType: BuildingType;
  floors: number;
  floorHeight: number; // m
  material: Material;
  designStage: DesignStage;
  notes: string;

  /** 柱網：各向相鄰柱距（m），例如 [8, 8, 6] */
  spansX: number[];
  spansY: number[];

  /** 懸挑長度（m），四個邊各一 */
  cantilevers: Record<Edge, number>;

  /** 樓板開口比例（0–1） */
  openingRatio: number;

  /** 核心筒位置 */
  corePosition: CorePosition;

  /** 是否存在轉換層 / 上下柱位不連續 */
  hasTransferFloor: boolean;

  /** 是否有明顯挑空或軟弱層 */
  hasSoftStory: boolean;

  /** 載重（kN/m²）；由建築類型帶入預設，可覆寫 */
  deadLoad: number;
  liveLoad: number;
}

export interface ColumnGridResult {
  maxSpanX: number;
  maxSpanY: number;
  averageSpan: number;
  /** 柱距變異係數（0 = 完全規律） */
  irregularityScore: number;
  columnCount: number;
  planWidth: number; // X 向總寬（m）
  planDepth: number; // Y 向總深（m）
  riskLevel: RiskLevel;
  notes: string[];
}

export interface SpanCheckResult {
  maxSpan: number;
  riskLevel: RiskLevel;
  /** 各跨的風險（依 X、Y 向柱距逐一評估） */
  perSpanX: RiskLevel[];
  perSpanY: RiskLevel[];
  notes: string[];
}

export interface BeamDepthResult {
  span: number;
  suggestedDepthMin: number; // mm
  suggestedDepthMax: number; // mm
  /** 梁深 / 樓高 比例（以深值估） */
  depthToFloorHeightRatio: number;
  riskLevel: RiskLevel;
  notes: string[];
}

export interface CantileverEdgeResult {
  edge: Edge;
  length: number;
  adjacentSpan: number;
  ratio: number; // 懸挑長度 / 相鄰主跨
  suggestedDepthMin: number; // mm（懸挑梁 L/8）
  suggestedDepthMax: number; // mm（懸挑梁 L/5）
  riskLevel: RiskLevel;
}

export interface CantileverResult {
  edges: CantileverEdgeResult[];
  riskLevel: RiskLevel;
  notes: string[];
}

export interface SlabSystemResult {
  type: "one-way" | "two-way";
  mainDirection: "X" | "Y";
  aspectRatio: number;
  flatSlabFeasible: boolean;
  needsSecondaryBeams: boolean;
  estimatedThickness: number; // mm
  openingRiskLevel: RiskLevel;
  riskLevel: RiskLevel;
  notes: string[];
}

export interface LateralStabilityResult {
  buildingHeight: number; // m
  slendernessRatio: number; // 高寬比 H / min(B)
  corePosition: CorePosition;
  riskLevel: RiskLevel;
  notes: string[];
}

export interface MaterialQuantityResult {
  floorArea: number; // 單層樓地板面積 m²
  totalFloorArea: number; // 總樓地板面積 m²
  concreteVolume: number; // m³
  rebarWeight: number; // ton
  structuralSteelWeight: number; // ton
  timberVolume: number; // m³
  formworkArea: number; // m²
  structureSelfWeight: number; // ton
  notes: string[];
}

export interface CarbonResult {
  totalEmbodiedCarbon: number; // ton CO2e
  carbonPerFloorArea: number; // kg CO2e/m²
  breakdown: { label: string; value: number }[]; // ton CO2e
  notes: string[];
}

export interface RiskComponent {
  key:
    | "span"
    | "cantilever"
    | "column_irregularity"
    | "lateral_stability"
    | "slab_opening"
    | "material_efficiency";
  label: string;
  weight: number; // 佔總分權重
  level: RiskLevel;
  score: number; // 0–weight，越高越危險
}

export interface Warning {
  type: string;
  level: RiskLevel;
  location: string;
  message: string;
}

export interface PrecheckResult {
  input: PrecheckInput;
  columnGrid: ColumnGridResult;
  spanCheck: SpanCheckResult;
  beamDepth: { x: BeamDepthResult; y: BeamDepthResult };
  cantilever: CantileverResult;
  slabSystem: SlabSystemResult;
  lateralStability: LateralStabilityResult;
  materialQuantity: MaterialQuantityResult;
  carbon: CarbonResult;
  riskComponents: RiskComponent[];
  /** 總風險分數 0–100，越高越危險 */
  totalRiskScore: number;
  overallLevel: RiskLevel;
  warnings: Warning[];
}

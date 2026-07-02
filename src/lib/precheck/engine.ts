/**
 * 建築方案前期結構快速評估 — 規則引擎
 *
 * 全部為簡化模型與經驗規則推估，僅供設計前期溝通參考，
 * 不作為正式結構計算、簽證或施工依據。
 */

import {
  BEAM_DEPTH_RATIOS,
  CANTILEVER_DEPTH_RATIOS,
  CARBON_FACTORS,
  CORE_POSITION_LABELS,
  QUANTITY_FACTORS,
  SPAN_THRESHOLDS,
} from "./presets";
import type {
  BeamDepthResult,
  CantileverEdgeResult,
  CantileverResult,
  CarbonResult,
  ColumnGridResult,
  Edge,
  LateralStabilityResult,
  Material,
  MaterialQuantityResult,
  PrecheckInput,
  PrecheckResult,
  RiskComponent,
  RiskLevel,
  SlabSystemResult,
  SpanCheckResult,
  Warning,
} from "./types";

const LEVEL_ORDER: RiskLevel[] = ["green", "yellow", "orange", "red"];

function levelIndex(level: RiskLevel): number {
  return LEVEL_ORDER.indexOf(level);
}

export function worstLevel(...levels: RiskLevel[]): RiskLevel {
  return levels.reduce((worst, l) =>
    levelIndex(l) > levelIndex(worst) ? l : worst
  );
}

function bumpLevel(level: RiskLevel, steps = 1): RiskLevel {
  return LEVEL_ORDER[Math.min(levelIndex(level) + steps, LEVEL_ORDER.length - 1)];
}

/** 依材料門檻將單一跨距分級 */
export function spanRiskLevel(span: number, material: Material): RiskLevel {
  const [g, y, o] = SPAN_THRESHOLDS[material];
  if (span <= g) return "green";
  if (span <= y) return "yellow";
  if (span <= o) return "orange";
  return "red";
}

/** X 向格線編號 1,2,3…；Y 向格線編號 A,B,C… */
export function gridLabelX(i: number): string {
  return String(i + 1);
}
export function gridLabelY(i: number): string {
  return String.fromCharCode(65 + (i % 26));
}

// ---------------------------------------------------------------------------
// 7.1 柱網分析
// ---------------------------------------------------------------------------

export function analyzeColumnGrid(input: PrecheckInput): ColumnGridResult {
  const spans = [...input.spansX, ...input.spansY];
  const maxSpanX = Math.max(...input.spansX);
  const maxSpanY = Math.max(...input.spansY);
  const averageSpan = spans.reduce((a, b) => a + b, 0) / spans.length;

  // 變異係數：柱距標準差 / 平均，0 表示完全規律
  const variance =
    spans.reduce((acc, s) => acc + (s - averageSpan) ** 2, 0) / spans.length;
  const irregularityScore = Math.sqrt(variance) / averageSpan;

  const notes: string[] = [];
  let riskLevel: RiskLevel =
    irregularityScore < 0.15
      ? "green"
      : irregularityScore < 0.35
        ? "yellow"
        : "orange";

  if (irregularityScore >= 0.35) {
    notes.push("柱距變異大，梁尺寸與配筋難以標準化，建議檢討柱網規律性。");
  } else if (irregularityScore >= 0.15) {
    notes.push("柱距略有變化，尚可接受，建議統一主要跨距模矩。");
  } else {
    notes.push("柱網規律，有利於構件標準化與施工。");
  }

  if (input.hasTransferFloor) {
    riskLevel = worstLevel(riskLevel, "red");
    notes.push(
      "存在轉換層或上下柱位不連續：垂直力傳遞路徑中斷，為結構技師優先確認事項。"
    );
  }

  return {
    maxSpanX,
    maxSpanY,
    averageSpan,
    irregularityScore,
    columnCount: (input.spansX.length + 1) * (input.spansY.length + 1),
    planWidth: input.spansX.reduce((a, b) => a + b, 0),
    planDepth: input.spansY.reduce((a, b) => a + b, 0),
    riskLevel,
    notes,
  };
}

// ---------------------------------------------------------------------------
// 7.2 跨距檢查
// ---------------------------------------------------------------------------

export function analyzeSpans(input: PrecheckInput): SpanCheckResult {
  const perSpanX = input.spansX.map((s) => spanRiskLevel(s, input.material));
  const perSpanY = input.spansY.map((s) => spanRiskLevel(s, input.material));
  const maxSpan = Math.max(...input.spansX, ...input.spansY);
  const riskLevel = worstLevel(...perSpanX, ...perSpanY);

  const [g, y, o] = SPAN_THRESHOLDS[input.material];
  const notes: string[] = [];
  if (riskLevel === "green") {
    notes.push(`最大跨距 ${maxSpan.toFixed(1)}m，在 ${input.material} 系統合理範圍內（≤ ${g}m）。`);
  } else if (riskLevel === "yellow") {
    notes.push(`最大跨距 ${maxSpan.toFixed(1)}m，${input.material} 系統可行但梁深與造價需注意（${g}–${y}m）。`);
  } else if (riskLevel === "orange") {
    notes.push(`最大跨距 ${maxSpan.toFixed(1)}m，對 ${input.material} 系統偏大（${y}–${o}m），建議加柱或改變結構系統。`);
  } else {
    notes.push(`最大跨距 ${maxSpan.toFixed(1)}m 超過 ${o}m，需特殊結構系統（預力、桁架、格子梁等），應及早與結構技師討論。`);
  }
  return { maxSpan, riskLevel, perSpanX, perSpanY, notes };
}

// ---------------------------------------------------------------------------
// 7.3 梁深初估（連續梁假設）
// ---------------------------------------------------------------------------

export function estimateBeamDepth(
  span: number,
  material: Material,
  floorHeight: number
): BeamDepthResult {
  const [shallow, deep] = BEAM_DEPTH_RATIOS[material];
  const suggestedDepthMin = Math.round(((span * 1000) / shallow) / 10) * 10;
  const suggestedDepthMax = Math.round(((span * 1000) / deep) / 10) * 10;
  const depthToFloorHeightRatio = suggestedDepthMax / (floorHeight * 1000);

  let riskLevel: RiskLevel;
  if (depthToFloorHeightRatio <= 0.18) riskLevel = "green";
  else if (depthToFloorHeightRatio <= 0.22) riskLevel = "yellow";
  else if (depthToFloorHeightRatio <= 0.26) riskLevel = "orange";
  else riskLevel = "red";

  const notes: string[] = [
    `跨距 ${span.toFixed(1)}m（連續梁假設）建議梁深約 L/${shallow}–L/${deep} = ${suggestedDepthMin}–${suggestedDepthMax}mm。`,
  ];
  if (riskLevel !== "green") {
    notes.push(
      `梁深達樓高的 ${(depthToFloorHeightRatio * 100).toFixed(0)}%，可能壓縮天花淨高與設備空間，請檢討剖面。`
    );
  }
  return {
    span,
    suggestedDepthMin,
    suggestedDepthMax,
    depthToFloorHeightRatio,
    riskLevel,
    notes,
  };
}

// ---------------------------------------------------------------------------
// 7.4 懸挑檢查
// ---------------------------------------------------------------------------

const EDGE_LABELS: Record<Edge, string> = {
  north: "北側",
  south: "南側",
  east: "東側",
  west: "西側",
};

export function analyzeCantilevers(input: PrecheckInput): CantileverResult {
  const edges: CantileverEdgeResult[] = [];
  const notes: string[] = [];

  const adjacentSpanFor = (edge: Edge): number => {
    // 相鄰主跨取該邊界最外一跨（懸挑背跨）
    if (edge === "west") return input.spansX[0];
    if (edge === "east") return input.spansX[input.spansX.length - 1];
    if (edge === "north") return input.spansY[0];
    return input.spansY[input.spansY.length - 1];
  };

  for (const edge of Object.keys(input.cantilevers) as Edge[]) {
    const length = input.cantilevers[edge];
    if (!length || length <= 0) continue;
    const adjacentSpan = adjacentSpanFor(edge);
    const ratio = length / adjacentSpan;

    let riskLevel: RiskLevel;
    if (ratio < 1 / 4) riskLevel = "green";
    else if (ratio <= 1 / 3) riskLevel = "yellow";
    else if (ratio <= 1 / 2) riskLevel = "orange";
    else riskLevel = "red";

    // 絕對長度加嚴：RC 懸挑超過 2.5m 端部變形與振動需特別注意
    if (input.material !== "Steel" && length > 2.5 && riskLevel === "green") {
      riskLevel = "yellow";
    }

    const [shallow, deep] = CANTILEVER_DEPTH_RATIOS;
    edges.push({
      edge,
      length,
      adjacentSpan,
      ratio,
      suggestedDepthMin: Math.round(((length * 1000) / shallow) / 10) * 10,
      suggestedDepthMax: Math.round(((length * 1000) / deep) / 10) * 10,
      riskLevel,
    });

    if (riskLevel === "yellow") {
      notes.push(
        `${EDGE_LABELS[edge]}懸挑 ${length.toFixed(1)}m 約為背跨 1/${Math.round(1 / ratio)}，端部變形與欄杆、帷幕構造需注意。`
      );
    } else if (riskLevel === "orange") {
      notes.push(
        `${EDGE_LABELS[edge]}懸挑 ${length.toFixed(1)}m 超過背跨 1/3，屬高風險，建議加設斜撐、拉桿或縮短懸挑。`
      );
    } else if (riskLevel === "red") {
      notes.push(
        `${EDGE_LABELS[edge]}懸挑 ${length.toFixed(1)}m 超過背跨 1/2，需特殊結構系統，應優先與結構技師確認。`
      );
    }
  }

  if (edges.length === 0) notes.push("無懸挑或懸挑長度為 0。");

  return {
    edges,
    riskLevel: edges.length ? worstLevel(...edges.map((e) => e.riskLevel)) : "green",
    notes,
  };
}

// ---------------------------------------------------------------------------
// 7.5 樓板方向判斷
// ---------------------------------------------------------------------------

export function analyzeSlabSystem(input: PrecheckInput): SlabSystemResult {
  const maxX = Math.max(...input.spansX);
  const maxY = Math.max(...input.spansY);
  const long = Math.max(maxX, maxY);
  const short = Math.min(maxX, maxY);
  const aspectRatio = long / short;

  const type = aspectRatio >= 2 ? "one-way" : "two-way";
  // 板的主要受力方向為短向：短跨落在哪一向，主方向即該向
  const mainDirection: "X" | "Y" = maxX <= maxY ? "X" : "Y";

  // 板跨超過實務範圍時，假設以次梁將板跨分割至約 3.5m
  const needsSecondaryBeams =
    (type === "one-way" && short > 4) || (type === "two-way" && short > 8);
  const effectiveSlabSpan = needsSecondaryBeams
    ? short / Math.ceil(short / 3.5)
    : short;
  const flatSlabFeasible =
    input.material === "RC" && long <= 8 && input.openingRatio <= 0.1;

  // 板厚粗估：雙向板 L/30、單向板 L/28，下限 150mm
  const estimatedThickness = Math.max(
    150,
    Math.round(
      ((effectiveSlabSpan * 1000) /
        (type === "two-way" && !needsSecondaryBeams ? 30 : 28)) /
        10
    ) * 10
  );

  let openingRiskLevel: RiskLevel;
  if (input.openingRatio < 0.1) openingRiskLevel = "green";
  else if (input.openingRatio < 0.2) openingRiskLevel = "yellow";
  else if (input.openingRatio < 0.3) openingRiskLevel = "orange";
  else openingRiskLevel = "red";

  const notes: string[] = [
    type === "two-way"
      ? `典型格間長寬比 ${aspectRatio.toFixed(2)}，以雙向板行為為主。`
      : `典型格間長寬比 ${aspectRatio.toFixed(2)} ≥ 2，以單向板行為為主，主要受力方向為 ${mainDirection} 向（短跨向）。`,
    needsSecondaryBeams
      ? `假設以次梁將板跨分割至約 ${effectiveSlabSpan.toFixed(1)}m，樓板厚度粗估約 ${estimatedThickness}mm。`
      : `樓板厚度粗估約 ${estimatedThickness}mm。`,
  ];
  if (needsSecondaryBeams) notes.push("板跨偏大，建議配置次梁分割板跨。");
  if (flatSlabFeasible) notes.push("跨距與開口條件下無梁版（flat slab）可列為替代方案。");
  if (openingRiskLevel !== "green") {
    notes.push(
      `樓板開口比例 ${(input.openingRatio * 100).toFixed(0)}%，樓板橫隔作用與力流連續性需檢討，開口周邊需加強。`
    );
  }

  return {
    type,
    mainDirection,
    aspectRatio,
    flatSlabFeasible,
    needsSecondaryBeams,
    estimatedThickness,
    openingRiskLevel,
    riskLevel: worstLevel(needsSecondaryBeams ? "yellow" : "green", openingRiskLevel),
    notes,
  };
}

// ---------------------------------------------------------------------------
// 7.6 側向穩定初檢
// ---------------------------------------------------------------------------

export function analyzeLateralStability(
  input: PrecheckInput,
  planWidth: number,
  planDepth: number
): LateralStabilityResult {
  const buildingHeight = input.floors * input.floorHeight;
  const minPlanDim = Math.min(planWidth, planDepth);
  const slendernessRatio = buildingHeight / minPlanDim;

  let level: RiskLevel;
  if (slendernessRatio < 3) level = "green";
  else if (slendernessRatio < 5) level = "yellow";
  else if (slendernessRatio < 7) level = "orange";
  else level = "red";

  const notes: string[] = [
    `建築高度約 ${buildingHeight.toFixed(1)}m，短向高寬比 ${slendernessRatio.toFixed(1)}。`,
  ];

  switch (input.corePosition) {
    case "center":
      notes.push("核心筒居中，扭轉效應較小。");
      break;
    case "offset":
      level = bumpLevel(level);
      notes.push("核心筒偏一側，平面剛心與質心偏離，扭轉與短向剛度需結構技師確認。");
      break;
    case "corner":
      level = worstLevel(bumpLevel(level), "orange");
      notes.push("核心筒位於角落，明顯偏心，扭轉不規則風險高，建議增設剪力牆平衡剛度。");
      break;
    case "none":
      level = worstLevel(level, input.floors > 3 ? "red" : "yellow");
      notes.push(
        input.floors > 3
          ? "無核心筒且樓層數偏高，側向抵抗系統缺乏，需優先確立剪力牆或斜撐配置。"
          : "無核心筒：低層建築可以構架抵抗側力，但仍應確認梁柱勁度是否足夠。"
      );
      break;
  }

  if (input.hasSoftStory) {
    level = worstLevel(bumpLevel(level), "orange");
    notes.push("存在挑空或軟弱層：勁度沿高度突變，為耐震弱點，需結構技師優先檢討。");
  }
  if (input.hasTransferFloor) {
    notes.push("轉換層同時影響側向系統的連續性，列入結構技師確認清單。");
  }

  return {
    buildingHeight,
    slendernessRatio,
    corePosition: input.corePosition,
    riskLevel: level,
    notes,
  };
}

// ---------------------------------------------------------------------------
// 7.8 材料量估算
// ---------------------------------------------------------------------------

export function estimateQuantities(
  input: PrecheckInput,
  slabThickness: number,
  beamDepthMax: number
): MaterialQuantityResult {
  const planWidth = input.spansX.reduce((a, b) => a + b, 0);
  const planDepth = input.spansY.reduce((a, b) => a + b, 0);
  const floorArea = planWidth * planDepth;
  const totalFloorArea = floorArea * input.floors;

  // 每層梁總長：所有格線長度
  const beamLength =
    (input.spansY.length + 1) * planWidth + (input.spansX.length + 1) * planDepth;
  const columnCount = (input.spansX.length + 1) * (input.spansY.length + 1);

  const notes: string[] = [];
  let concreteVolume = 0;
  let rebarWeight = 0;
  let structuralSteelWeight = 0;
  let timberVolume = 0;
  let formworkArea = 0;

  const isConcrete = input.material === "RC" || input.material === "Hybrid";

  if (isConcrete) {
    const slabVol = floorArea * (slabThickness / 1000) * input.floors;
    const beamWidth = Math.max(0.25, (beamDepthMax / 1000) * 0.5);
    const beamVol =
      beamLength *
      beamWidth *
      Math.max(0, beamDepthMax / 1000 - slabThickness / 1000) *
      input.floors;
    // 柱尺寸粗估：軸力 / (0.25 f'c)，f'c 取 28 MPa
    const tributaryArea = floorArea / columnCount;
    const axialLoad =
      tributaryArea * input.floors * (input.deadLoad + input.liveLoad) * 1.2; // kN
    const columnArea = Math.max(0.16, axialLoad / (0.25 * 28 * 1000)); // m²，下限 400×400
    const columnVol = columnCount * columnArea * input.floorHeight * input.floors;

    concreteVolume = slabVol + beamVol + columnVol;
    rebarWeight = (concreteVolume * QUANTITY_FACTORS.rebarPerConcreteM3) / 1000;
    formworkArea = totalFloorArea * 2.2; // 粗估：板底 + 梁側 + 柱面
    notes.push(
      `柱斷面粗估約 ${(Math.sqrt(columnArea) * 100).toFixed(0)}cm 見方（軸力 / 0.25f'c 估）。`
    );
  }

  if (input.material === "Steel" || input.material === "Hybrid") {
    // 鋼構單位重經驗值：隨最大跨距 6m→60、15m→130 kg/m² 線性內插
    const maxSpan = Math.max(...input.spansX, ...input.spansY);
    const unitWeight = Math.min(140, Math.max(55, 60 + (maxSpan - 6) * 8));
    const share = input.material === "Hybrid" ? 0.5 : 1;
    structuralSteelWeight = (totalFloorArea * unitWeight * share) / 1000;
    notes.push(`鋼構單位重經驗值約 ${unitWeight.toFixed(0)} kg/m²（依最大跨距內插）。`);
    if (input.material === "Steel") {
      // 鋼承板 + 混凝土面層
      concreteVolume = totalFloorArea * 0.12;
      notes.push("含鋼承鈑上混凝土面層粗估（平均 120mm）。");
    }
  }

  if (input.material === "Timber") {
    timberVolume = totalFloorArea * 0.08; // 木構整體用材經驗值 m³/m²
    notes.push("木構以整體用材率 0.08 m³/m² 粗估（含梁柱與 CLT/木地板系統）。");
  }

  const structureSelfWeight =
    concreteVolume * QUANTITY_FACTORS.concreteDensity +
    structuralSteelWeight +
    rebarWeight +
    timberVolume * QUANTITY_FACTORS.timberDensity;

  return {
    floorArea,
    totalFloorArea,
    concreteVolume,
    rebarWeight,
    structuralSteelWeight,
    timberVolume,
    formworkArea,
    structureSelfWeight,
    notes,
  };
}

// ---------------------------------------------------------------------------
// 7.9 碳排粗估
// ---------------------------------------------------------------------------

export function estimateCarbon(
  q: MaterialQuantityResult
): CarbonResult {
  const breakdown = [
    {
      label: "混凝土",
      value: (q.concreteVolume * CARBON_FACTORS.concretePerM3) / 1000,
    },
    {
      label: "鋼筋",
      value: (q.rebarWeight * 1000 * CARBON_FACTORS.rebarPerKg) / 1000,
    },
    {
      label: "型鋼",
      value: (q.structuralSteelWeight * 1000 * CARBON_FACTORS.steelPerKg) / 1000,
    },
    {
      label: "木材（製造階段）",
      value: (q.timberVolume * CARBON_FACTORS.timberPerM3) / 1000,
    },
  ].filter((b) => b.value > 0.05);

  const totalEmbodiedCarbon = breakdown.reduce((a, b) => a + b.value, 0);
  return {
    totalEmbodiedCarbon,
    carbonPerFloorArea: (totalEmbodiedCarbon * 1000) / q.totalFloorArea,
    breakdown,
    notes: [
      "僅計結構體主要材料之生產階段碳排（A1–A3 粗估），未含運輸、施工與木材生物性固碳。",
    ],
  };
}

// ---------------------------------------------------------------------------
// 8. 風險評分
// ---------------------------------------------------------------------------

const LEVEL_FACTOR: Record<RiskLevel, number> = {
  green: 0,
  yellow: 1 / 3,
  orange: 2 / 3,
  red: 1,
};

function component(
  key: RiskComponent["key"],
  label: string,
  weight: number,
  level: RiskLevel
): RiskComponent {
  return { key, label, weight, level, score: weight * LEVEL_FACTOR[level] };
}

// ---------------------------------------------------------------------------
// 主流程
// ---------------------------------------------------------------------------

export function analyze(input: PrecheckInput): PrecheckResult {
  const columnGrid = analyzeColumnGrid(input);
  const spanCheck = analyzeSpans(input);
  const beamDepth = {
    x: estimateBeamDepth(columnGrid.maxSpanX, input.material, input.floorHeight),
    y: estimateBeamDepth(columnGrid.maxSpanY, input.material, input.floorHeight),
  };
  const cantilever = analyzeCantilevers(input);
  const slabSystem = analyzeSlabSystem(input);
  const lateralStability = analyzeLateralStability(
    input,
    columnGrid.planWidth,
    columnGrid.planDepth
  );
  const beamDepthMax = Math.max(
    beamDepth.x.suggestedDepthMax,
    beamDepth.y.suggestedDepthMax
  );
  const materialQuantity = estimateQuantities(
    input,
    slabSystem.estimatedThickness,
    beamDepthMax
  );
  const carbon = estimateCarbon(materialQuantity);

  const materialEfficiencyLevel = worstLevel(
    beamDepth.x.riskLevel,
    beamDepth.y.riskLevel
  );

  const riskComponents: RiskComponent[] = [
    component("span", "跨距", 25, spanCheck.riskLevel),
    component("cantilever", "懸挑", 15, cantilever.riskLevel),
    component("column_irregularity", "柱網規律性", 20, columnGrid.riskLevel),
    component("lateral_stability", "側向穩定", 25, lateralStability.riskLevel),
    component("slab_opening", "樓板與開口", 10, slabSystem.riskLevel),
    component("material_efficiency", "材料效率", 5, materialEfficiencyLevel),
  ];

  const totalRiskScore = Math.round(
    riskComponents.reduce((a, c) => a + c.score, 0)
  );

  let overallLevel: RiskLevel;
  if (totalRiskScore < 10) overallLevel = "green";
  else if (totalRiskScore < 40) overallLevel = "yellow";
  else if (totalRiskScore < 65) overallLevel = "orange";
  else overallLevel = "red";
  // 任一單項紅燈時，總體至少橘燈
  if (riskComponents.some((c) => c.level === "red")) {
    overallLevel = worstLevel(overallLevel, "orange");
  }

  const warnings = collectWarnings(input, {
    columnGrid,
    spanCheck,
    beamDepth,
    cantilever,
    slabSystem,
    lateralStability,
  });

  return {
    input,
    columnGrid,
    spanCheck,
    beamDepth,
    cantilever,
    slabSystem,
    lateralStability,
    materialQuantity,
    carbon,
    riskComponents,
    totalRiskScore,
    overallLevel,
    warnings,
  };
}

function collectWarnings(
  input: PrecheckInput,
  r: {
    columnGrid: ColumnGridResult;
    spanCheck: SpanCheckResult;
    beamDepth: { x: BeamDepthResult; y: BeamDepthResult };
    cantilever: CantileverResult;
    slabSystem: SlabSystemResult;
    lateralStability: LateralStabilityResult;
  }
): Warning[] {
  const warnings: Warning[] = [];

  const spanMessage = (span: number, level: RiskLevel) => {
    if (level === "yellow")
      return `跨距 ${span.toFixed(1)}m 在 ${input.material} 系統屬可行但需注意範圍，梁深與造價需留意。`;
    if (level === "orange")
      return `跨距 ${span.toFixed(1)}m 對 ${input.material} 系統偏大，建議加柱或調整結構系統。`;
    return `跨距 ${span.toFixed(1)}m 超出 ${input.material} 系統建議範圍，需特殊結構系統。`;
  };
  r.spanCheck.perSpanX.forEach((level, i) => {
    if (level === "green") return;
    warnings.push({
      type: "span",
      level,
      location: `格線 ${gridLabelX(i)}–${gridLabelX(i + 1)}（X 向）`,
      message: spanMessage(input.spansX[i], level),
    });
  });
  r.spanCheck.perSpanY.forEach((level, i) => {
    if (level === "green") return;
    warnings.push({
      type: "span",
      level,
      location: `格線 ${gridLabelY(i)}–${gridLabelY(i + 1)}（Y 向）`,
      message: spanMessage(input.spansY[i], level),
    });
  });

  for (const e of r.cantilever.edges) {
    if (e.riskLevel === "green") continue;
    warnings.push({
      type: "cantilever",
      level: e.riskLevel,
      location: EDGE_LABELS[e.edge],
      message: `懸挑 ${e.length.toFixed(1)}m 為背跨的 ${(e.ratio * 100).toFixed(0)}%，建議梁深 ${e.suggestedDepthMin}–${e.suggestedDepthMax}mm。`,
    });
  }

  if (input.hasTransferFloor) {
    warnings.push({
      type: "column_grid",
      level: "red",
      location: "全棟",
      message: "轉換層 / 柱位不連續：垂直力流中斷，需結構技師優先確認。",
    });
  }
  if (input.hasSoftStory) {
    warnings.push({
      type: "lateral",
      level: "orange",
      location: "全棟",
      message: "挑空或軟弱層：勁度沿高度突變，為耐震弱點。",
    });
  }
  if (r.lateralStability.riskLevel !== "green") {
    warnings.push({
      type: "lateral",
      level: r.lateralStability.riskLevel,
      location: "全棟",
      message: r.lateralStability.notes.slice(1).join(" ") || "側向穩定需注意。",
    });
  }
  if (r.slabSystem.openingRiskLevel !== "green") {
    warnings.push({
      type: "slab_opening",
      level: r.slabSystem.openingRiskLevel,
      location: "樓板",
      message: `開口比例 ${(input.openingRatio * 100).toFixed(0)}%，橫隔作用需檢討。`,
    });
  }
  const worstBeam = worstLevel(r.beamDepth.x.riskLevel, r.beamDepth.y.riskLevel);
  if (worstBeam !== "green") {
    warnings.push({
      type: "beam_depth",
      level: worstBeam,
      location: "大跨格間",
      message: "建議梁深佔樓高比例偏高，天花淨高與設備整合需檢討。",
    });
  }

  const order: RiskLevel[] = ["red", "orange", "yellow", "green"];
  warnings.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
  return warnings;
}

// ---------------------------------------------------------------------------
// 9.5 JSON 輸出
// ---------------------------------------------------------------------------

export function toExportJson(r: PrecheckResult): object {
  return {
    tool: "structural-precheck",
    version: "0.1.0",
    disclaimer:
      "本結果為簡化模型與經驗規則推估，僅供方案前期評估與溝通，不得作為正式結構設計、簽證或施工依據。",
    project: {
      name: r.input.projectName,
      building_type: r.input.buildingType,
      floors: r.input.floors,
      floor_height: r.input.floorHeight,
      structure_type: r.input.material,
      design_stage: r.input.designStage,
      notes: r.input.notes,
    },
    load_case: {
      dead_load: r.input.deadLoad,
      live_load: r.input.liveLoad,
      unit: "kN/m2",
    },
    column_grid: {
      spans_x: r.input.spansX,
      spans_y: r.input.spansY,
      max_span_x: r.columnGrid.maxSpanX,
      max_span_y: r.columnGrid.maxSpanY,
      average_span: round2(r.columnGrid.averageSpan),
      irregularity_score: round2(r.columnGrid.irregularityScore),
      column_count: r.columnGrid.columnCount,
      risk_level: r.columnGrid.riskLevel,
    },
    span_check: { max_span: r.spanCheck.maxSpan, risk_level: r.spanCheck.riskLevel },
    beam_depth_estimation: (["x", "y"] as const).map((d) => ({
      direction: d.toUpperCase(),
      span: r.beamDepth[d].span,
      material: r.input.material,
      suggested_depth_min: r.beamDepth[d].suggestedDepthMin,
      suggested_depth_max: r.beamDepth[d].suggestedDepthMax,
      unit: "mm",
      risk_level: r.beamDepth[d].riskLevel,
    })),
    cantilever_check: r.cantilever.edges.map((e) => ({
      edge: e.edge,
      length: e.length,
      back_span: e.adjacentSpan,
      ratio: round2(e.ratio),
      risk_level: e.riskLevel,
    })),
    slab_system: {
      type: r.slabSystem.type,
      main_direction: r.slabSystem.mainDirection,
      estimated_thickness_mm: r.slabSystem.estimatedThickness,
      flat_slab_feasible: r.slabSystem.flatSlabFeasible,
      opening_ratio: r.input.openingRatio,
      risk_level: r.slabSystem.riskLevel,
    },
    lateral_stability: {
      building_height: round2(r.lateralStability.buildingHeight),
      slenderness_ratio: round2(r.lateralStability.slendernessRatio),
      core_position: r.lateralStability.corePosition,
      core_position_label: CORE_POSITION_LABELS[r.lateralStability.corePosition],
      soft_story: r.input.hasSoftStory,
      transfer_floor: r.input.hasTransferFloor,
      risk_level: r.lateralStability.riskLevel,
    },
    material_quantity: {
      floor_area_m2: round2(r.materialQuantity.floorArea),
      total_floor_area_m2: round2(r.materialQuantity.totalFloorArea),
      concrete_volume_m3: round2(r.materialQuantity.concreteVolume),
      rebar_weight_ton: round2(r.materialQuantity.rebarWeight),
      structural_steel_weight_ton: round2(r.materialQuantity.structuralSteelWeight),
      timber_volume_m3: round2(r.materialQuantity.timberVolume),
      structure_self_weight_ton: round2(r.materialQuantity.structureSelfWeight),
    },
    carbon_estimation: {
      total_embodied_carbon_tco2e: round2(r.carbon.totalEmbodiedCarbon),
      carbon_per_floor_area_kgco2e_m2: round2(r.carbon.carbonPerFloorArea),
      breakdown: r.carbon.breakdown.map((b) => ({
        label: b.label,
        value_tco2e: round2(b.value),
      })),
    },
    risk_score: Object.fromEntries([
      ...r.riskComponents.map((c) => [`${c.key}_risk`, Math.round(c.score)]),
      ["total_score", r.totalRiskScore],
    ]),
    risk_summary: { overall: r.overallLevel, score: r.totalRiskScore },
    warnings: r.warnings.map((w) => ({
      type: w.type,
      level: w.level,
      location: w.location,
      message: w.message,
    })),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

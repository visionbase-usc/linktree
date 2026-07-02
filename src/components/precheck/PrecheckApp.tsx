"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { analyze, toExportJson } from "@/lib/precheck/engine";
import {
  CORE_POSITION_LABELS,
  DESIGN_STAGE_LABELS,
  LOAD_PRESETS,
  MATERIAL_LABELS,
  RISK_COLORS,
  RISK_LABELS,
} from "@/lib/precheck/presets";
import type {
  BuildingType,
  CorePosition,
  DesignStage,
  Edge,
  Material,
  PrecheckInput,
  RiskLevel,
} from "@/lib/precheck/types";
import { GridPlan } from "./GridPlan";

/** 解析「8, 8, 6」形式的跨距字串 */
function parseSpans(text: string): number[] | null {
  const values = text
    .split(/[,，\s]+/)
    .filter(Boolean)
    .map(Number);
  if (values.length === 0 || values.length > 20) return null;
  if (values.some((v) => !Number.isFinite(v) || v < 1 || v > 30)) return null;
  return values;
}

function parseNum(text: string, min: number, max: number): number | null {
  const v = Number(text);
  if (!Number.isFinite(v) || v < min || v > max) return null;
  return v;
}

const EDGE_LABELS: Record<Edge, string> = {
  north: "北",
  south: "南",
  east: "東",
  west: "西",
};

export function PrecheckApp() {
  // 專案資訊
  const [projectName, setProjectName] = useState("未命名方案");
  const [buildingType, setBuildingType] = useState<BuildingType>("residential");
  const [floors, setFloors] = useState("12");
  const [floorHeight, setFloorHeight] = useState("3.4");
  const [material, setMaterial] = useState<Material>("RC");
  const [designStage, setDesignStage] = useState<DesignStage>("concept");
  const [notes, setNotes] = useState("");

  // 幾何
  const [spansXText, setSpansXText] = useState("8, 8, 8");
  const [spansYText, setSpansYText] = useState("7, 7");
  const [cant, setCant] = useState<Record<Edge, string>>({
    north: "0",
    south: "1.5",
    east: "0",
    west: "0",
  });
  const [openingPct, setOpeningPct] = useState("5");
  const [corePosition, setCorePosition] = useState<CorePosition>("center");
  const [hasTransferFloor, setHasTransferFloor] = useState(false);
  const [hasSoftStory, setHasSoftStory] = useState(false);

  // 載重（選建築類型時帶入預設，可再覆寫）
  const [deadLoad, setDeadLoad] = useState(String(LOAD_PRESETS.residential.deadLoad));
  const [liveLoad, setLiveLoad] = useState(String(LOAD_PRESETS.residential.liveLoad));

  function applyBuildingType(type: BuildingType) {
    setBuildingType(type);
    setDeadLoad(String(LOAD_PRESETS[type].deadLoad));
    setLiveLoad(String(LOAD_PRESETS[type].liveLoad));
  }

  const parsed = useMemo(() => {
    const errors: string[] = [];
    const spansX = parseSpans(spansXText);
    const spansY = parseSpans(spansYText);
    if (!spansX) errors.push("X 向柱距格式不正確（各跨 1–30m，最多 20 跨，以逗號分隔）。");
    if (!spansY) errors.push("Y 向柱距格式不正確（各跨 1–30m，最多 20 跨，以逗號分隔）。");

    const nFloors = parseNum(floors, 1, 80);
    if (nFloors === null) errors.push("樓層數需為 1–80。");
    const fh = parseNum(floorHeight, 2.2, 12);
    if (fh === null) errors.push("樓高需為 2.2–12m。");
    const dl = parseNum(deadLoad, 0.5, 30);
    if (dl === null) errors.push("靜載重需為 0.5–30 kN/m²。");
    const ll = parseNum(liveLoad, 0.5, 30);
    if (ll === null) errors.push("活載重需為 0.5–30 kN/m²。");
    const opening = parseNum(openingPct, 0, 50);
    if (opening === null) errors.push("開口比例需為 0–50%。");

    const cantilevers = {} as Record<Edge, number>;
    for (const edge of Object.keys(cant) as Edge[]) {
      const v = cant[edge].trim() === "" ? 0 : parseNum(cant[edge], 0, 10);
      if (v === null) {
        errors.push(`${EDGE_LABELS[edge]}側懸挑需為 0–10m。`);
      } else {
        cantilevers[edge] = v;
      }
    }

    if (errors.length > 0 || !spansX || !spansY) return { errors, input: null };

    const input: PrecheckInput = {
      projectName: projectName.trim() || "未命名方案",
      buildingType,
      floors: Math.round(nFloors!),
      floorHeight: fh!,
      material,
      designStage,
      notes,
      spansX,
      spansY,
      cantilevers,
      openingRatio: opening! / 100,
      corePosition,
      hasTransferFloor,
      hasSoftStory,
      deadLoad: dl!,
      liveLoad: ll!,
    };
    return { errors, input };
  }, [
    projectName, buildingType, floors, floorHeight, material, designStage, notes,
    spansXText, spansYText, cant, openingPct, corePosition,
    hasTransferFloor, hasSoftStory, deadLoad, liveLoad,
  ]);

  const result = useMemo(
    () => (parsed.input ? analyze(parsed.input) : null),
    [parsed.input]
  );

  function downloadJson() {
    if (!result) return;
    const blob = new Blob([JSON.stringify(toExportJson(result), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `precheck_${result.input.projectName.replace(/\s+/g, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      {/* 頁首 */}
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <Link href="/" className="text-xs text-vb-muted hover:text-vb-white">
            ← VISION BASE Lab
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            結構預檢 <span className="text-vb-muted">Structural Pre-check</span>
          </h1>
          <p className="mt-1 text-sm text-vb-muted">
            建築方案前期結構快速評估工具 — 柱網、跨距、梁深、懸挑與側向穩定初檢
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={downloadJson}
            disabled={!result}
            className="rounded-md border border-vb-hairline px-4 py-2 text-sm text-vb-muted transition-colors hover:border-vb-white hover:text-vb-white disabled:opacity-40"
          >
            下載 JSON
          </button>
          <button
            onClick={() => window.print()}
            disabled={!result}
            className="rounded-md border border-vb-white bg-vb-white px-4 py-2 text-sm font-medium text-vb-black transition-opacity hover:opacity-85 disabled:opacity-40"
          >
            列印 / 匯出 PDF
          </button>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
        {/* 輸入面板 */}
        <aside className="space-y-6 print:hidden">
          <Section title="1. 專案設定">
            <Field label="專案名稱">
              <input value={projectName} onChange={(e) => setProjectName(e.target.value)} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="建築類型">
                <select
                  value={buildingType}
                  onChange={(e) => applyBuildingType(e.target.value as BuildingType)}
                  className={inputCls}
                >
                  {Object.entries(LOAD_PRESETS).map(([key, p]) => (
                    <option key={key} value={key}>{p.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="設計階段">
                <select
                  value={designStage}
                  onChange={(e) => setDesignStage(e.target.value as DesignStage)}
                  className={inputCls}
                >
                  {Object.entries(DESIGN_STAGE_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </Field>
              <Field label="樓層數">
                <input value={floors} onChange={(e) => setFloors(e.target.value)} inputMode="numeric" className={inputCls} />
              </Field>
              <Field label="樓高（m）">
                <input value={floorHeight} onChange={(e) => setFloorHeight(e.target.value)} inputMode="decimal" className={inputCls} />
              </Field>
            </div>
            <Field label="結構材料">
              <select
                value={material}
                onChange={(e) => setMaterial(e.target.value as Material)}
                className={inputCls}
              >
                {Object.entries(MATERIAL_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </Field>
            <Field label="備註">
              <input value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} placeholder="選填" />
            </Field>
          </Section>

          <Section title="2. 柱網與樓板">
            <Field label="X 向柱距（m，逗號分隔）" hint="由西到東，例：8, 8, 8">
              <input value={spansXText} onChange={(e) => setSpansXText(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Y 向柱距（m，逗號分隔）" hint="由北到南，例：7, 7">
              <input value={spansYText} onChange={(e) => setSpansYText(e.target.value)} className={inputCls} />
            </Field>
            <Field label="樓板開口比例（%）" hint="樓梯、電梯、挑空佔樓板面積比">
              <input value={openingPct} onChange={(e) => setOpeningPct(e.target.value)} inputMode="decimal" className={inputCls} />
            </Field>
          </Section>

          <Section title="3. 懸挑（m）">
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(EDGE_LABELS) as Edge[]).map((edge) => (
                <Field key={edge} label={EDGE_LABELS[edge]}>
                  <input
                    value={cant[edge]}
                    onChange={(e) => setCant((prev) => ({ ...prev, [edge]: e.target.value }))}
                    inputMode="decimal"
                    className={inputCls}
                  />
                </Field>
              ))}
            </div>
          </Section>

          <Section title="4. 側向系統">
            <Field label="核心筒位置">
              <select
                value={corePosition}
                onChange={(e) => setCorePosition(e.target.value as CorePosition)}
                className={inputCls}
              >
                {Object.entries(CORE_POSITION_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </Field>
            <label className="flex items-center gap-2 text-sm text-vb-muted">
              <input
                type="checkbox"
                checked={hasTransferFloor}
                onChange={(e) => setHasTransferFloor(e.target.checked)}
                className="accent-white"
              />
              有轉換層 / 上下柱位不連續
            </label>
            <label className="flex items-center gap-2 text-sm text-vb-muted">
              <input
                type="checkbox"
                checked={hasSoftStory}
                onChange={(e) => setHasSoftStory(e.target.checked)}
                className="accent-white"
              />
              有明顯挑空 / 軟弱層
            </label>
          </Section>

          <Section title="5. 載重（kN/m²）">
            <div className="grid grid-cols-2 gap-3">
              <Field label="靜載重 DL">
                <input value={deadLoad} onChange={(e) => setDeadLoad(e.target.value)} inputMode="decimal" className={inputCls} />
              </Field>
              <Field label="活載重 LL">
                <input value={liveLoad} onChange={(e) => setLiveLoad(e.target.value)} inputMode="decimal" className={inputCls} />
              </Field>
            </div>
            <p className="text-xs text-vb-muted">
              預設值依建築類型帶入，為簡化假設，可自行覆寫。
            </p>
          </Section>

          {parsed.errors.length > 0 && (
            <div className="rounded-md border border-vb-pink/50 bg-vb-card p-4 text-sm">
              <p className="mb-1 font-medium" style={{ color: RISK_COLORS.red }}>輸入有誤：</p>
              <ul className="list-inside list-disc space-y-0.5 text-vb-muted">
                {parsed.errors.map((e) => <li key={e}>{e}</li>)}
              </ul>
            </div>
          )}
        </aside>

        {/* 結果面板（同時是列印報告內容） */}
        {result ? (
          <ReportPanel result={result} />
        ) : (
          <div className="flex min-h-64 items-center justify-center rounded-md border border-vb-hairline text-sm text-vb-muted">
            修正左側輸入後即可顯示分析結果。
          </div>
        )}
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-md border border-vb-hairline bg-vb-card px-3 py-2 text-sm text-vb-white outline-none transition-colors focus:border-vb-white";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-md border border-vb-hairline bg-vb-card-alt p-4">
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-vb-white">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-vb-muted">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] text-vb-muted/80">{hint}</span> : null}
    </label>
  );
}

function RiskBadge({ level }: { level: RiskLevel }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span
        aria-hidden
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={{ background: RISK_COLORS[level] }}
      />
      {RISK_LABELS[level]}
    </span>
  );
}

function ReportPanel({ result }: { result: NonNullable<ReturnType<typeof analyze>> }) {
  const { input } = result;
  return (
    <div id="precheck-report" className="space-y-6">
      {/* 總體風險 */}
      <section
        className="rounded-md border p-5"
        style={{ borderColor: RISK_COLORS[result.overallLevel] }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-vb-muted">
              {input.projectName}｜{LOAD_PRESETS[input.buildingType].label}｜
              {input.floors}F × {input.floorHeight}m｜{MATERIAL_LABELS[input.material]}｜
              {DESIGN_STAGE_LABELS[input.designStage]}
            </p>
            <h2 className="mt-1 text-xl font-bold">
              總體風險：<RiskBadge level={result.overallLevel} />
            </h2>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold tabular-nums">{result.totalRiskScore}</p>
            <p className="text-xs text-vb-muted">風險分數 / 100（越高越需注意）</p>
          </div>
        </div>

        {/* 分項風險 */}
        <div className="mt-4 space-y-1.5">
          {result.riskComponents.map((c) => (
            <div key={c.key} className="flex items-center gap-3 text-xs">
              <span className="w-24 shrink-0 text-vb-muted">{c.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-vb-card">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(c.score / c.weight) * 100}%`,
                    background: RISK_COLORS[c.level],
                    minWidth: c.score > 0 ? "4px" : 0,
                  }}
                />
              </div>
              <span className="w-14 shrink-0 text-right tabular-nums text-vb-muted">
                {Math.round(c.score)} / {c.weight}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 平面示意 */}
      <Card title="柱網平面風險示意" badge={result.spanCheck.riskLevel}>
        <GridPlan input={input} result={result} />
        <p className="text-xs text-vb-muted">
          格間依跨距風險著色；虛線為懸挑範圍；藍框為核心筒示意位置。上方為北。
        </p>
      </Card>

      {/* 主要警示 */}
      <Card title="主要問題與警示" badge={result.overallLevel}>
        {result.warnings.length === 0 ? (
          <p className="text-sm text-vb-muted">未發現明顯結構風險項目。</p>
        ) : (
          <ul className="space-y-2">
            {result.warnings.map((w, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm">
                <span
                  aria-hidden
                  className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full"
                  style={{ background: RISK_COLORS[w.level] }}
                />
                <span>
                  <span className="text-vb-muted">{w.location}：</span>
                  {w.message}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* 模組結果 */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card title="柱網分析" badge={result.columnGrid.riskLevel}>
          <Stats
            rows={[
              ["X 向最大跨距", `${result.columnGrid.maxSpanX.toFixed(1)} m`],
              ["Y 向最大跨距", `${result.columnGrid.maxSpanY.toFixed(1)} m`],
              ["平均跨距", `${result.columnGrid.averageSpan.toFixed(1)} m`],
              ["柱距變異係數", result.columnGrid.irregularityScore.toFixed(2)],
              ["柱數（每層）", `${result.columnGrid.columnCount} 支`],
              ["平面尺寸", `${result.columnGrid.planWidth.toFixed(1)} × ${result.columnGrid.planDepth.toFixed(1)} m`],
            ]}
          />
          <Notes notes={result.columnGrid.notes} />
        </Card>

        <Card title="跨距檢查" badge={result.spanCheck.riskLevel}>
          <Stats rows={[["最大跨距", `${result.spanCheck.maxSpan.toFixed(1)} m`]]} />
          <Notes notes={result.spanCheck.notes} />
        </Card>

        <Card
          title="梁深初估"
          badge={
            result.beamDepth.x.riskLevel === "green" && result.beamDepth.y.riskLevel === "green"
              ? "green"
              : result.beamDepth.x.suggestedDepthMax >= result.beamDepth.y.suggestedDepthMax
                ? result.beamDepth.x.riskLevel
                : result.beamDepth.y.riskLevel
          }
        >
          <Stats
            rows={[
              [
                `X 向（跨 ${result.beamDepth.x.span.toFixed(1)}m）`,
                `${result.beamDepth.x.suggestedDepthMin}–${result.beamDepth.x.suggestedDepthMax} mm`,
              ],
              [
                `Y 向（跨 ${result.beamDepth.y.span.toFixed(1)}m）`,
                `${result.beamDepth.y.suggestedDepthMin}–${result.beamDepth.y.suggestedDepthMax} mm`,
              ],
            ]}
          />
          <Notes notes={[...result.beamDepth.x.notes, ...result.beamDepth.y.notes]} />
        </Card>

        <Card title="懸挑檢查" badge={result.cantilever.riskLevel}>
          {result.cantilever.edges.length > 0 && (
            <Stats
              rows={result.cantilever.edges.map((e) => [
                `${EDGE_LABELS[e.edge]}側 ${e.length.toFixed(1)}m`,
                `背跨比 ${(e.ratio * 100).toFixed(0)}%｜梁深 ${e.suggestedDepthMin}–${e.suggestedDepthMax}mm`,
              ])}
            />
          )}
          <Notes notes={result.cantilever.notes} />
        </Card>

        <Card title="樓板系統判斷" badge={result.slabSystem.riskLevel}>
          <Stats
            rows={[
              ["板行為", result.slabSystem.type === "two-way" ? "雙向板" : "單向板"],
              ["主要受力方向", `${result.slabSystem.mainDirection} 向`],
              ["格間長寬比", result.slabSystem.aspectRatio.toFixed(2)],
              ["板厚粗估", `${result.slabSystem.estimatedThickness} mm`],
              ["無梁版可行性", result.slabSystem.flatSlabFeasible ? "可列為替代方案" : "不建議"],
            ]}
          />
          <Notes notes={result.slabSystem.notes} />
        </Card>

        <Card title="側向穩定初檢" badge={result.lateralStability.riskLevel}>
          <Stats
            rows={[
              ["建築高度", `${result.lateralStability.buildingHeight.toFixed(1)} m`],
              ["短向高寬比", result.lateralStability.slendernessRatio.toFixed(1)],
              ["核心筒位置", CORE_POSITION_LABELS[result.lateralStability.corePosition]],
            ]}
          />
          <Notes notes={result.lateralStability.notes} />
        </Card>

        <Card title="材料量粗估">
          <Stats
            rows={[
              ["單層樓地板面積", `${result.materialQuantity.floorArea.toFixed(0)} m²`],
              ["總樓地板面積", `${result.materialQuantity.totalFloorArea.toFixed(0)} m²`],
              ...(result.materialQuantity.concreteVolume > 0
                ? [["混凝土體積", `${result.materialQuantity.concreteVolume.toFixed(0)} m³`] as [string, string]]
                : []),
              ...(result.materialQuantity.rebarWeight > 0
                ? [["鋼筋粗估", `${result.materialQuantity.rebarWeight.toFixed(1)} t`] as [string, string]]
                : []),
              ...(result.materialQuantity.structuralSteelWeight > 0
                ? [["型鋼粗估", `${result.materialQuantity.structuralSteelWeight.toFixed(1)} t`] as [string, string]]
                : []),
              ...(result.materialQuantity.timberVolume > 0
                ? [["木材體積", `${result.materialQuantity.timberVolume.toFixed(0)} m³`] as [string, string]]
                : []),
              ...(result.materialQuantity.formworkArea > 0
                ? [["模板面積粗估", `${result.materialQuantity.formworkArea.toFixed(0)} m²`] as [string, string]]
                : []),
              ["結構體自重粗估", `${result.materialQuantity.structureSelfWeight.toFixed(0)} t`],
            ]}
          />
          <Notes notes={result.materialQuantity.notes} />
        </Card>

        <Card title="碳排粗估">
          <Stats
            rows={[
              ["總隱含碳排", `${result.carbon.totalEmbodiedCarbon.toFixed(0)} t CO₂e`],
              ["單位面積碳排", `${result.carbon.carbonPerFloorArea.toFixed(0)} kg CO₂e/m²`],
              ...result.carbon.breakdown.map(
                (b) => [`— ${b.label}`, `${b.value.toFixed(0)} t CO₂e`] as [string, string]
              ),
            ]}
          />
          <Notes notes={result.carbon.notes} />
        </Card>
      </div>

      {/* 給結構技師的確認清單 */}
      <Card title="建議與結構技師確認事項">
        <ul className="list-inside list-disc space-y-1 text-sm text-vb-muted">
          {result.warnings.slice(0, 8).map((w, i) => (
            <li key={i}>{w.location}：{w.message}</li>
          ))}
          <li>載重假設（DL {input.deadLoad} / LL {input.liveLoad} kN/m²）是否符合實際使用。</li>
          <li>耐震系統選型、韌性配置與法規檢核（本工具不含）。</li>
          <li>基礎形式與地質條件（本工具不含）。</li>
        </ul>
      </Card>

      {/* 免責聲明 */}
      <section className="rounded-md border border-vb-hairline p-4 text-[11px] leading-relaxed text-vb-muted">
        <p className="mb-1 font-semibold">免責聲明</p>
        <p>
          本工具僅供建築方案前期評估、設計溝通與概念階段決策參考。所有分析結果、尺寸建議、材料估算與風險分級皆為簡化模型與經驗規則推估，不應作為正式工程設計、施工圖、結構簽證、招標文件或施工依據。所有正式結構設計、耐震設計、構件尺寸、接頭設計、基礎設計與施工安全，仍須由合格結構技師依當地法規、設計規範、地質條件與完整工程資料進行專業判斷與簽證。
        </p>
      </section>
    </div>
  );
}

function Card({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: RiskLevel;
  children: React.ReactNode;
}) {
  return (
    <section className="break-inside-avoid rounded-md border border-vb-hairline bg-vb-card-alt p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {badge ? <RiskBadge level={badge} /> : null}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Stats({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="space-y-1">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-3 text-sm">
          <dt className="text-vb-muted">{k}</dt>
          <dd className="text-right font-medium tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Notes({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <ul className="space-y-1 border-t border-vb-hairline pt-2 text-xs leading-relaxed text-vb-muted">
      {notes.map((n) => (
        <li key={n}>{n}</li>
      ))}
    </ul>
  );
}

"use client";

import { gridLabelX, gridLabelY, spanRiskLevel, worstLevel } from "@/lib/precheck/engine";
import { RISK_COLORS } from "@/lib/precheck/presets";
import type { PrecheckInput, PrecheckResult } from "@/lib/precheck/types";

/**
 * 柱網平面示意圖（上方為北）：
 * 格間依跨距風險著色、柱位以方點表示、懸挑以虛線區域表示、核心筒以框線表示。
 */
export function GridPlan({
  input,
  result,
}: {
  input: PrecheckInput;
  result: PrecheckResult;
}) {
  const { spansX, spansY, cantilevers } = input;

  const width = spansX.reduce((a, b) => a + b, 0);
  const depth = spansY.reduce((a, b) => a + b, 0);

  // 累計座標（m）
  const xs = spansX.reduce<number[]>((acc, s) => [...acc, acc[acc.length - 1] + s], [0]);
  const ys = spansY.reduce<number[]>((acc, s) => [...acc, acc[acc.length - 1] + s], [0]);

  const margin = Math.max(2, cantilevers.north, cantilevers.south, cantilevers.east, cantilevers.west) + 2.5;
  const vb = {
    x: -margin,
    y: -margin,
    w: width + margin * 2,
    h: depth + margin * 2,
  };

  const columnSize = Math.min(0.6, Math.max(0.35, width / 60));
  const fontSize = Math.max(0.8, vb.w / 45);

  return (
    <svg
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      className="h-auto w-full"
      role="img"
      aria-label="柱網平面風險示意圖"
    >
      {/* 格間著色：取該格 X、Y 兩向跨距風險較高者 */}
      {spansX.map((_, i) =>
        spansY.map((_, j) => {
          const level = worstLevel(
            spanRiskLevel(spansX[i], input.material),
            spanRiskLevel(spansY[j], input.material)
          );
          return (
            <rect
              key={`bay-${i}-${j}`}
              x={xs[i]}
              y={ys[j]}
              width={spansX[i]}
              height={spansY[j]}
              fill={RISK_COLORS[level]}
              opacity={0.16}
            />
          );
        })
      )}

      {/* 懸挑區域（虛線） */}
      {cantilevers.north > 0 && (
        <CantileverZone x={0} y={-cantilevers.north} w={width} h={cantilevers.north} level={result} edge="north" />
      )}
      {cantilevers.south > 0 && (
        <CantileverZone x={0} y={depth} w={width} h={cantilevers.south} level={result} edge="south" />
      )}
      {cantilevers.west > 0 && (
        <CantileverZone x={-cantilevers.west} y={0} w={cantilevers.west} h={depth} level={result} edge="west" />
      )}
      {cantilevers.east > 0 && (
        <CantileverZone x={width} y={0} w={cantilevers.east} h={depth} level={result} edge="east" />
      )}

      {/* 格線 */}
      {xs.map((x, i) => (
        <line key={`gx-${i}`} x1={x} y1={0} x2={x} y2={depth} stroke="var(--vb-hairline)" strokeWidth={0.06} />
      ))}
      {ys.map((y, j) => (
        <line key={`gy-${j}`} x1={0} y1={y} x2={width} y2={y} stroke="var(--vb-hairline)" strokeWidth={0.06} />
      ))}

      {/* 樓板外緣 */}
      <rect x={0} y={0} width={width} height={depth} fill="none" stroke="var(--vb-muted)" strokeWidth={0.1} />

      {/* 核心筒 */}
      <CoreOutline input={input} width={width} depth={depth} />

      {/* 柱位 */}
      {xs.map((x, i) =>
        ys.map((y, j) => (
          <rect
            key={`col-${i}-${j}`}
            x={x - columnSize / 2}
            y={y - columnSize / 2}
            width={columnSize}
            height={columnSize}
            fill="var(--vb-white)"
          />
        ))
      )}

      {/* 格線標註：X 向 1,2,3…（上緣）、Y 向 A,B,C…（左緣） */}
      {xs.map((x, i) => (
        <text
          key={`lx-${i}`}
          x={x}
          y={-margin + fontSize}
          textAnchor="middle"
          fontSize={fontSize}
          fill="var(--vb-muted)"
        >
          {gridLabelX(i)}
        </text>
      ))}
      {ys.map((y, j) => (
        <text
          key={`ly-${j}`}
          x={-margin + fontSize * 0.4}
          y={y + fontSize * 0.35}
          textAnchor="start"
          fontSize={fontSize}
          fill="var(--vb-muted)"
        >
          {gridLabelY(j)}
        </text>
      ))}

      {/* 跨距標註 */}
      {spansX.map((s, i) => (
        <text
          key={`sx-${i}`}
          x={xs[i] + s / 2}
          y={depth + Math.max(cantilevers.south, 0) + fontSize * 1.6}
          textAnchor="middle"
          fontSize={fontSize * 0.85}
          fill="var(--vb-muted)"
        >
          {s}m
        </text>
      ))}
      {spansY.map((s, j) => (
        <text
          key={`sy-${j}`}
          x={width + Math.max(cantilevers.east, 0) + fontSize * 0.5}
          y={ys[j] + s / 2 + fontSize * 0.35}
          textAnchor="start"
          fontSize={fontSize * 0.85}
          fill="var(--vb-muted)"
        >
          {s}m
        </text>
      ))}

      {/* 指北：N 朝上 */}
      <text
        x={vb.x + fontSize}
        y={vb.y + fontSize * 1.4}
        fontSize={fontSize}
        fill="var(--vb-muted)"
      >
        N ↑
      </text>
    </svg>
  );
}

function CantileverZone({
  x,
  y,
  w,
  h,
  level,
  edge,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  level: PrecheckResult;
  edge: "north" | "south" | "east" | "west";
}) {
  const edgeResult = level.cantilever.edges.find((e) => e.edge === edge);
  const color = edgeResult ? RISK_COLORS[edgeResult.riskLevel] : "var(--vb-muted)";
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={color} opacity={0.14} />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill="none"
        stroke={color}
        strokeWidth={0.08}
        strokeDasharray="0.4 0.25"
      />
    </g>
  );
}

function CoreOutline({
  input,
  width,
  depth,
}: {
  input: PrecheckInput;
  width: number;
  depth: number;
}) {
  if (input.corePosition === "none") return null;
  const w = Math.max(3, width * 0.16);
  const h = Math.max(3, depth * 0.2);
  let cx = width / 2;
  let cy = depth / 2;
  if (input.corePosition === "offset") cx = width * 0.82 - w / 2;
  if (input.corePosition === "corner") {
    cx = w / 2 + width * 0.02;
    cy = h / 2 + depth * 0.02;
  }
  return (
    <g>
      <rect
        x={cx - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        fill="var(--vb-blue)"
        opacity={0.18}
      />
      <rect
        x={cx - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        fill="none"
        stroke="var(--vb-blue)"
        strokeWidth={0.12}
      />
      <text
        x={cx}
        y={cy + 0.35}
        textAnchor="middle"
        fontSize={Math.min(w, h) * 0.28}
        fill="var(--vb-blue)"
      >
        CORE
      </text>
    </g>
  );
}

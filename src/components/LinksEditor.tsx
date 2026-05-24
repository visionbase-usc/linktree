"use client";

import { useState, useTransition } from "react";
import { saveLinks, type SaveLinksResult } from "@/app/actions";
import type { LinkItem } from "@/lib/links-store";

type Row = LinkItem & { _key: string };

function withKey(item: LinkItem): Row {
  return { ...item, _key: item.id || crypto.randomUUID() };
}

function emptyRow(): Row {
  const key = crypto.randomUUID();
  return { _key: key, id: key, label: "", sublabel: "", href: "" };
}

export function LinksEditor({ initial }: { initial: LinkItem[] }) {
  const [rows, setRows] = useState<Row[]>(initial.map(withKey));
  const [status, setStatus] = useState<SaveLinksResult | null>(null);
  const [pending, startTransition] = useTransition();

  function updateRow(key: string, patch: Partial<Row>) {
    setRows((prev) =>
      prev.map((row) => (row._key === key ? { ...row, ...patch } : row))
    );
  }

  function deleteRow(key: string) {
    setRows((prev) => prev.filter((row) => row._key !== key));
  }

  function moveRow(key: string, dir: -1 | 1) {
    setRows((prev) => {
      const i = prev.findIndex((row) => row._key === key);
      if (i < 0) return prev;
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function addRow() {
    setRows((prev) => [...prev, emptyRow()]);
  }

  function handleSave() {
    setStatus(null);
    startTransition(async () => {
      const cleaned: LinkItem[] = rows.map(
        ({ _key, ...rest }) => rest as LinkItem
      );
      const result = await saveLinks(cleaned);
      setStatus(result);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {rows.map((row, i) => (
          <li
            key={row._key}
            className="rounded-md border border-vb-hairline bg-vb-card p-4"
          >
            <div className="flex flex-col gap-2">
              <Input
                label="Label"
                value={row.label}
                onChange={(v) => updateRow(row._key, { label: v })}
                placeholder="顯示名稱（必填）"
              />
              <Input
                label="Sublabel"
                value={row.sublabel ?? ""}
                onChange={(v) => updateRow(row._key, { sublabel: v })}
                placeholder="副標（選填）"
              />
              <Input
                label="URL"
                value={row.href}
                onChange={(v) => updateRow(row._key, { href: v })}
                placeholder="https://... 或 mailto:..."
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-xs">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => moveRow(row._key, -1)}
                  disabled={i === 0}
                  className="rounded border border-vb-hairline px-2 py-1 text-vb-muted transition-colors hover:border-vb-white hover:text-vb-white disabled:opacity-30"
                  aria-label="上移"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveRow(row._key, 1)}
                  disabled={i === rows.length - 1}
                  className="rounded border border-vb-hairline px-2 py-1 text-vb-muted transition-colors hover:border-vb-white hover:text-vb-white disabled:opacity-30"
                  aria-label="下移"
                >
                  ↓
                </button>
              </div>
              <button
                type="button"
                onClick={() => deleteRow(row._key)}
                className="rounded border border-vb-hairline px-3 py-1 text-vb-muted transition-colors hover:border-vb-pink hover:text-vb-pink"
              >
                刪除
              </button>
            </div>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={addRow}
        className="w-full rounded-md border border-dashed border-vb-hairline px-5 py-3 text-sm text-vb-muted transition-colors hover:border-vb-white hover:text-vb-white"
      >
        + 新增連結
      </button>

      <div className="sticky bottom-4 mt-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={pending}
          className="w-full rounded-md bg-vb-white px-5 py-3 text-base font-medium text-vb-black transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save"}
        </button>

        {status?.ok === true ? (
          <p className="rounded-md border border-vb-green/40 bg-vb-green/10 px-4 py-3 text-sm text-vb-white">
            ✓ {status.message}
          </p>
        ) : null}
        {status?.ok === false ? (
          <p className="rounded-md border border-vb-pink/40 bg-vb-pink/10 px-4 py-3 text-sm text-vb-white">
            ✗ {status.error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-vb-muted">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="rounded border border-vb-hairline bg-vb-card-alt px-3 py-2 text-sm text-vb-white placeholder:text-vb-muted focus:border-vb-white focus:outline-none"
      />
    </label>
  );
}

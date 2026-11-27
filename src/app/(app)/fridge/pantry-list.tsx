"use client";

import { useState, useTransition } from "react";
import type { PantryItem } from "@/lib/data";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { UNITS, formatQuantity, isUnit } from "@/lib/units";
import { deleteItem, updateItem } from "./actions";

type Props = {
  items: PantryItem[];
  locale: string;
  t: Dictionary["fridge"];
  units: Dictionary["units"];
  common: Dictionary["common"];
};

export function PantryList({ items, locale, t, units, common }: Props) {
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <ul className="card divide-y divide-border p-0">
      {items.map((item) => (
        <li key={item.id} className="px-4 py-3">
          {editing === item.id ? (
            <EditRow item={item} units={units} common={common} onDone={() => setEditing(null)} />
          ) : (
            <button
              type="button"
              className="flex w-full items-center gap-3 text-left"
              onClick={() => setEditing(item.id)}
              aria-label={`${t.edit}: ${item.name}`}
            >
              {item.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image_url} alt="" className="size-10 shrink-0 rounded-lg bg-surface-2 object-contain" />
              ) : (
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface-2 text-lg font-semibold text-muted">
                  {item.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{item.name}</span>
                {item.brand && <span className="block truncate text-xs text-muted">{item.brand}</span>}
              </span>
              {item.quantity != null && (
                <span className="shrink-0 text-sm text-muted">
                  {formatQuantity(item.quantity, locale)} {item.unit && isUnit(item.unit) ? units[item.unit] : ""}
                </span>
              )}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function EditRow({
  item, units, common, onDone,
}: { item: PantryItem; units: Dictionary["units"]; common: Dictionary["common"]; onDone: () => void }) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-2"
      action={(formData) =>
        startTransition(async () => {
          await updateItem(item.id, formData);
          onDone();
        })
      }
    >
      <p className="font-medium">{item.name}</p>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <input
          className="input"
          name="quantity"
          inputMode="decimal"
          defaultValue={item.quantity ?? ""}
          aria-label="quantity"
          autoFocus
        />
        <select className="input" name="unit" defaultValue={item.unit ?? "pcs"} aria-label="unit">
          {UNITS.map((u) => (<option key={u} value={u}>{units[u]}</option>))}
        </select>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          className="btn-danger px-2"
          disabled={pending}
          onClick={() => startTransition(async () => { await deleteItem(item.id); onDone(); })}
        >
          {common.delete}
        </button>
        <button type="button" className="btn-secondary px-2" onClick={onDone} disabled={pending}>{common.cancel}</button>
        <button className="btn-primary px-2" disabled={pending}>{common.save}</button>
      </div>
    </form>
  );
}

"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { BarcodeProduct } from "@/lib/openfoodfacts";
import { UNITS } from "@/lib/units";
import { addItem, type AddState } from "../actions";

type Props = {
  t: Dictionary["scan"];
  fridge: Dictionary["fridge"];
  units: Dictionary["units"];
  common: Dictionary["common"];
};

type Lookup =
  | { status: "idle" }
  | { status: "loading"; code: string }
  | { status: "found"; product: BarcodeProduct }
  | { status: "notFound"; code: string }
  | { status: "error" };

export function Scanner({ t, fridge, units, common }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraError, setCameraError] = useState(false);
  const [lookup, setLookup] = useState<Lookup>({ status: "idle" });
  const [manual, setManual] = useState("");
  const scanning = lookup.status === "idle";

  const lookUp = useCallback(async (code: string) => {
    setLookup({ status: "loading", code });
    try {
      const res = await fetch(`/api/barcode/${encodeURIComponent(code)}`);
      if (!res.ok) throw new Error(String(res.status));
      const { product } = (await res.json()) as { product: BarcodeProduct | null };
      setLookup(product ? { status: "found", product } : { status: "notFound", code });
    } catch {
      setLookup({ status: "error" });
    }
  }, []);

  // Run the camera only while waiting for a code.
  useEffect(() => {
    if (!scanning || !videoRef.current) return;
    let stop: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import("@zxing/browser"),
          import("@zxing/library"),
        ]);
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
        ]);
        const reader = new BrowserMultiFormatReader(hints);
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: "environment" } } },
          videoRef.current!,
          (result, _err, ctrl) => {
            if (result) {
              ctrl.stop();
              navigator.vibrate?.(50);
              lookUp(result.getText());
            }
          },
        );
        if (cancelled) controls.stop();
        else stop = () => controls.stop();
      } catch {
        if (!cancelled) setCameraError(true);
      }
    })();

    return () => {
      cancelled = true;
      stop?.();
    };
  }, [scanning, lookUp]);

  const reset = () => {
    setManual("");
    setLookup({ status: "idle" });
  };

  return (
    <div className="space-y-4">
      {scanning && !cameraError && (
        <div className="relative overflow-hidden rounded-2xl bg-black">
          <video ref={videoRef} className="aspect-[3/4] w-full object-cover" muted playsInline />
          <div className="pointer-events-none absolute inset-x-8 top-1/2 h-28 -translate-y-1/2 rounded-xl border-2 border-white/80 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]" />
          <p className="absolute inset-x-0 bottom-3 text-center text-sm text-white">{t.hint}</p>
        </div>
      )}
      {scanning && cameraError && <p className="card text-sm text-muted">{t.cameraError}</p>}

      {scanning && (
        <form
          className="card flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const code = manual.replace(/\D/g, "");
            if (code.length >= 8) lookUp(code);
          }}
        >
          <input
            className="input"
            inputMode="numeric"
            placeholder={t.manualCode}
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            aria-label={t.manualCode}
          />
          <button className="btn-secondary shrink-0">{t.lookup}</button>
        </form>
      )}

      {lookup.status === "loading" && <p className="card text-center text-muted">{t.looking}</p>}
      {lookup.status === "error" && (
        <div className="card space-y-3 text-center">
          <p className="text-danger">{common.error}</p>
          <button className="btn-secondary w-full" onClick={reset}>{t.again}</button>
        </div>
      )}
      {(lookup.status === "found" || lookup.status === "notFound") && (
        <ProductForm
          key={lookup.status === "found" ? lookup.product.barcode : lookup.code}
          product={lookup.status === "found" ? lookup.product : null}
          barcode={lookup.status === "found" ? lookup.product.barcode : lookup.code}
          t={t}
          fridge={fridge}
          units={units}
          common={common}
          onAgain={reset}
        />
      )}
    </div>
  );
}

function ProductForm({
  product, barcode, t, fridge, units, common, onAgain,
}: {
  product: BarcodeProduct | null;
  barcode: string;
  onAgain: () => void;
} & Props) {
  const [state, action, pending] = useActionState<AddState, FormData>(addItem, null);

  return (
    <form action={action} className="card space-y-3">
      {product ? (
        <div className="flex items-center gap-3">
          {product.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.imageUrl} alt="" className="size-16 rounded-xl bg-surface-2 object-contain" />
          )}
          <div>
            <p className="text-xs font-medium uppercase text-accent">{t.found}</p>
            <p className="font-semibold">{product.name}</p>
            {product.brand && <p className="text-sm text-muted">{product.brand}</p>}
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted">{t.notFound}</p>
      )}

      <input type="hidden" name="barcode" value={barcode} />
      <input type="hidden" name="then" value="fridge" />
      {product?.brand && <input type="hidden" name="brand" value={product.brand} />}
      {product?.imageUrl && <input type="hidden" name="image_url" value={product.imageUrl} />}

      <div>
        <label className="label" htmlFor="scan-name">{fridge.name}</label>
        <input className="input" id="scan-name" name="name" defaultValue={product?.name ?? ""} maxLength={80} required />
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div>
          <label className="label" htmlFor="scan-qty">{fridge.quantity}</label>
          <input className="input" id="scan-qty" name="quantity" inputMode="decimal" defaultValue={product?.quantity ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="scan-unit">{fridge.unit}</label>
          <select className="input" id="scan-unit" name="unit" defaultValue={product?.unit ?? "pcs"}>
            {UNITS.map((u) => (<option key={u} value={u}>{units[u]}</option>))}
          </select>
        </div>
      </div>
      {state?.error && <p role="alert" className="text-sm text-danger">{common.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{t.addToFridge}</button>
      <button type="button" className="btn-secondary w-full" onClick={onAgain}>{t.again}</button>
      {product && <p className="text-center text-xs text-muted">{t.source}</p>}
    </form>
  );
}

"use client";

// Export, as the last section of the right panel (like Figma's): pick a format, then Copy or Download.
// The code itself isn't shown.

import { ChevronDown } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EXPORT_FORMATS, EXPORT_LABELS } from "./exportJsx";
import { dense, focusRing, panelButton, panelSection, sectionTitle, select } from "./styles";
import type { AnimationTesting } from "./useAnimationTesting";

export function ExportSection({ t }: { t: AnimationTesting }) {
  const formatId = useId();
  return (
    <section aria-labelledby={`${formatId}-title`} className={cn(panelSection, "border-b-0")}>
      <h3 id={`${formatId}-title`} className={sectionTitle}>Export{t.hasB ? ` variant ${t.session.editTarget}` : ""}</h3>
      <div>
        <label htmlFor={formatId} className="sr-only">Format</label>
        <div className="relative">
          <select
            id={formatId}
            value={t.exportFormat}
            onChange={(e) => {
              const format = EXPORT_FORMATS.find((f) => f === e.target.value);
              if (format) t.setExportFormat(format);
            }}
            className={cn(select, focusRing)}
          >
            {EXPORT_FORMATS.map((f) => <option key={f} value={f}>{EXPORT_LABELS[f]}</option>)}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={t.copyExport} className={cn(focusRing, dense)}>Copy code</Button>
        <Button onClick={t.downloadExport} className={cn(panelButton, focusRing)}>Download</Button>
      </div>
      <p role="status" aria-live="polite" className="min-h-4 text-xs text-muted-foreground">{t.message}</p>
    </section>
  );
}

"use client";

// The right panel, Figma-style: full height, scrolls on its own, sections divided by rules.
// Component → variant → state values → transition → interactions → export. Rows come from the registry; the edit target
// decides which variant they write to.

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { EASE_LABELS, STATE_LABELS } from "./config";
import { ComponentDialog } from "./ComponentDialog";
import { EaseRow } from "./EaseRow";
import { ExportSection } from "./ExportSection";
import { ParamRow, type OtherValue } from "./ParamRow";
import { getAt } from "./paths";
import { lastKey, variantOf } from "./reducer";
import { rowsForState, type ParamRowDef } from "./registry";
import { Segmented } from "./Segmented";
import { describeSource } from "./source";
import { dense, focusRing, panelButton, panelSection, sectionTitle } from "./styles";
import { easeChoice, isPhysics } from "./transition";
import { STATE_NAMES, VARIANT_IDS, type VariantId } from "./types";
import type { AnimationTesting } from "./useAnimationTesting";

const TARGET_OPTIONS = VARIANT_IDS.map((id) => ({ value: id, label: `Variant ${id}` }));

export function Inspector({ t }: { t: AnimationTesting }) {
  const { session, editing, hasB } = t;
  const state = session.activeState;
  const id = session.editTarget;
  const otherId: VariantId = id === "A" ? "B" : "A";
  const other = hasB ? variantOf(session, otherId) : null;
  const spec = editing.spec[state];
  const otherState = other?.spec[state];
  const missingStates = STATE_NAMES.filter((s) => !editing.spec[s]);
  const stateCount = STATE_NAMES.length - missingStates.length;
  const stateLabel = STATE_LABELS[state];
  const [picking, setPicking] = useState(false);

  const rows = rowsForState(state).filter((row) => getAt(editing.spec, row.path) !== undefined);
  const otherFor = (row: ParamRowDef): OtherValue | null => other && {
    id: otherId,
    value: getAt(other.spec, row.path),
    missing: otherState ? EASE_LABELS[easeChoice(otherState.transition)] : `no ${stateLabel.toLowerCase()}`,
  };
  const renderRow = (row: ParamRowDef) => {
    const value = getAt(editing.spec, row.path);
    if (value === undefined) return null;
    return (
      <ParamRow
        key={row.path}
        def={row}
        value={value}
        other={otherFor(row)}
        last={session.last[lastKey(id, row.path)]}
        gestureActive={session.gesture?.path === row.path}
        onBegin={() => t.beginGesture(row.path)}
        onChange={(v) => t.setValue(row.path, v)}
        onEnd={t.endGesture}
        onFlip={() => t.flip(row.path)}
      />
    );
  };

  return (
    <div className="[&_:is(input,select,button)]:scroll-my-4">
      <h2 className="sr-only">Inspector</h2>

      <section aria-label="Component" className={panelSection}>
        <div className="flex items-center justify-between gap-2">
          <h3 className={sectionTitle}>Component</h3>
          <Button onClick={() => setPicking(true)} aria-label="Change component" className={cn(panelButton, focusRing, "px-3")}>Change</Button>
        </div>
        <p className="truncate text-sm text-muted-foreground lg:text-xs">{describeSource(session.source)}</p>
        <ComponentDialog open={picking} source={session.source} onApply={t.setSource} onClose={() => setPicking(false)} />
      </section>

      <section aria-label="Variant" className={panelSection}>
        {hasB
          ? <Segmented legend="Editing" hideLegend value={id} options={TARGET_OPTIONS} onChange={t.setEditTarget} />
          : <h3 className={sectionTitle}>Variant A</h3>}
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={t.randomize} className={cn(focusRing, dense)}>Randomize</Button>
          <Button onClick={t.reset} className={cn(panelButton, focusRing)}>Reset</Button>
        </div>
      </section>

      {spec ? (
        <>
          <section aria-label={`${stateLabel} values`} className={panelSection}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={sectionTitle}>{stateLabel}</h3>
              <Button
                onClick={() => t.removeState(state, id)}
                disabled={stateCount <= 1}
                aria-label={`Remove ${stateLabel}${hasB ? ` from ${id}` : ""}`}
                className={cn(panelButton, focusRing, "px-3")}
              >
                Remove
              </Button>
            </div>
            {rows.filter((r) => r.group === "values").map(renderRow)}
          </section>

          <section aria-label="Transition" className={panelSection}>
            <h3 className={sectionTitle}>Transition</h3>
            <EaseRow
              value={easeChoice(spec.transition)}
              other={other ? { id: otherId, value: otherState ? easeChoice(otherState.transition) : null } : null}
              onChange={(choice) => t.setEase(state, choice)}
            />
            {spec.transition.type === "spring" && (
              <Switch checked={isPhysics(spec.transition)} onCheckedChange={(on) => t.setAdvanced(state, on)} className={cn(focusRing, dense, "w-full justify-start text-left")}>
                Advanced physics
              </Switch>
            )}
            {rows.filter((r) => r.group === "transition").map(renderRow)}
          </section>
        </>
      ) : (
        <section aria-label={stateLabel} className={panelSection}>
          <h3 className={sectionTitle}>{stateLabel}</h3>
          <p className="text-sm text-muted-foreground lg:text-xs">Variant {id} has no {stateLabel.toLowerCase()} state.</p>
          <Button onClick={() => t.addState(state, id)} className={cn(focusRing, dense, "w-full")}>Add {stateLabel} to {id}</Button>
        </section>
      )}

      {missingStates.length > 0 && (
        <section aria-label="Add interaction" className={panelSection}>
          <h3 className={sectionTitle}>Interactions</h3>
          <div className="flex flex-wrap gap-2">
            {missingStates.map((s) => (
              <Button key={s} onClick={() => t.addState(s, id)} className={cn(panelButton, focusRing, "flex-1")}>+ {STATE_LABELS[s]}</Button>
            ))}
          </div>
        </section>
      )}

      <ExportSection t={t} />
    </div>
  );
}

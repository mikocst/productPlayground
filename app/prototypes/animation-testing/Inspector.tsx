"use client";

// The single shared inspector. Rows come from the registry; the edit target decides which variant they write to.

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { EASE_LABELS, STATE_LABELS } from "./config";
import { EaseRow } from "./EaseRow";
import { ParamRow, type OtherValue } from "./ParamRow";
import { getAt } from "./paths";
import { lastKey, variantOf } from "./reducer";
import { rowsForState, type ParamRowDef } from "./registry";
import { Segmented } from "./Segmented";
import { focusRing, label, panel, secondaryButton } from "./styles";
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

  const rows = rowsForState(state).filter((row) => getAt(editing.spec, row.path) !== undefined);
  const otherFor = (row: ParamRowDef): OtherValue | null => other && {
    id: otherId,
    value: getAt(other.spec, row.path),
    missing: otherState ? EASE_LABELS[easeChoice(otherState.transition)] : `no ${STATE_LABELS[state].toLowerCase()}`,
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
    // On mobile the stage is sticky; the scroll margin keeps a focused control from scrolling under it.
    <section aria-labelledby="inspector-title" className={cn(panel, "space-y-5 p-4 [&_:is(input,select,button)]:scroll-mt-80 lg:[&_:is(input,select,button)]:scroll-mt-6")}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="inspector-title" className="text-base font-semibold">Inspector</h2>
        {!hasB && <span className="text-sm text-muted-foreground">{STATE_LABELS[state]}</span>}
      </div>

      {hasB && <Segmented legend="Editing" value={id} options={TARGET_OPTIONS} onChange={t.setEditTarget} />}

      {spec ? (
        <>
          <div className="space-y-3">
            <h3 className={label}>{STATE_LABELS[state]} values</h3>
            {rows.filter((r) => r.group === "values").map(renderRow)}
          </div>
          <div className="space-y-3">
            <h3 className={label}>Transition</h3>
            <EaseRow
              value={easeChoice(spec.transition)}
              other={other ? { id: otherId, value: otherState ? easeChoice(otherState.transition) : null } : null}
              onChange={(choice) => t.setEase(state, choice)}
            />
            {spec.transition.type === "spring" && (
              <Switch checked={isPhysics(spec.transition)} onCheckedChange={(on) => t.setAdvanced(state, on)} className={cn(focusRing, "w-full justify-start text-left")}>
                Advanced physics
              </Switch>
            )}
            {rows.filter((r) => r.group === "transition").map(renderRow)}
          </div>
          <Button
            onClick={() => t.removeState(state, id)}
            disabled={stateCount <= 1}
            className={cn(secondaryButton, focusRing, "w-full")}
          >
            Remove {STATE_LABELS[state]}{hasB ? ` from ${id}` : ""}
          </Button>
        </>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Variant {id} has no {STATE_LABELS[state].toLowerCase()} state.</p>
          <Button onClick={() => t.addState(state, id)} className={cn(focusRing, "w-full")}>Add {STATE_LABELS[state]} to {id}</Button>
        </div>
      )}

      {missingStates.length > 0 && (
        <div>
          <h3 className={label}>Add interaction</h3>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {missingStates.map((s) => (
              <Button key={s} onClick={() => t.addState(s, id)} className={cn(secondaryButton, focusRing, "flex-1")}>+ {STATE_LABELS[s]}</Button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 border-t border-border pt-4">
        <Button onClick={t.randomize} className={focusRing}>Randomize</Button>
        <Button onClick={t.reset} className={cn(secondaryButton, focusRing)}>Reset</Button>
      </div>
    </section>
  );
}

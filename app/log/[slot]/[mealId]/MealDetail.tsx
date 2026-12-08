"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Label } from "@/components/ui/Label";
import { Bar } from "@/components/ui/Bar";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { addRefillAction, finishMealAction, deleteMealAction, moveMealAction } from "../../actions";
import { SLOTS, slotLabel } from "@/lib/slots";
import type { ResolvedItem } from "@/lib/nutrition";

type Item = { name: string; portion: string; cooking?: string };

type Meal = {
  id: string;
  slot: string;
  items: Item[];
  kcalLow: number;
  kcalHigh: number;
  kcalBest: number;
  proteinLow: number;
  proteinHigh: number;
  carbsLow: number;
  carbsHigh: number;
  fibreLow: number;
  fibreHigh: number;
  confidence: number;
  breakdown: ResolvedItem[] | null;
  openedAt: string;
  closedAt: string | null;
};

type Refill = {
  id: string;
  text: string;
  kcalLowBefore: number;
  kcalHighBefore: number;
  kcalLowAfter: number;
  kcalHighAfter: number;
  isLate: boolean;
  createdAt: string;
};

const REFILL_CHIPS = ["+1 roti", "+1 katori", "+1 spoon ghee", "+1 bowl curd", "+1 glass chaas"];
const REFILL_WINDOW_MINUTES = 60;

export function MealDetail({
  meal: initialMeal,
  refills: initialRefills,
  isAdmin,
}: {
  meal: Meal;
  refills: Refill[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [meal, setMeal] = useState(initialMeal);
  const [refillList, setRefillList] = useState(initialRefills);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [testMinutes, setTestMinutes] = useState<string>("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [showMoveMenu, setShowMoveMenu] = useState(false);
  const [moveBusy, setMoveBusy] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  const realMinutesElapsed = (now - new Date(meal.openedAt).getTime()) / 60_000;
  const overrideMinutes =
    isAdmin && testMinutes.trim() !== "" ? Number(testMinutes) : null;
  const minutesElapsed = overrideMinutes ?? realMinutesElapsed;
  const isOpen = !meal.closedAt && minutesElapsed <= REFILL_WINDOW_MINUTES;
  const minutesLeft = Math.max(0, Math.ceil(REFILL_WINDOW_MINUTES - minutesElapsed));

  async function submitRefill(refillText: string) {
    if (!refillText.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { meal: updatedMeal, estimate } = await addRefillAction(
        meal.id,
        refillText.trim(),
        overrideMinutes ?? undefined
      );
      setMeal({
        ...meal,
        items: updatedMeal.items,
        kcalLow: updatedMeal.kcalLow,
        kcalHigh: updatedMeal.kcalHigh,
        kcalBest: updatedMeal.kcalBest,
        proteinLow: updatedMeal.proteinLow,
        proteinHigh: updatedMeal.proteinHigh,
        carbsLow: updatedMeal.carbsLow,
        carbsHigh: updatedMeal.carbsHigh,
        fibreLow: updatedMeal.fibreLow,
        fibreHigh: updatedMeal.fibreHigh,
        confidence: updatedMeal.confidence,
        breakdown: (updatedMeal.breakdown as ResolvedItem[] | null) ?? meal.breakdown,
      });
      setRefillList((prev) => [
        ...prev,
        {
          id: `${Date.now()}`,
          text: refillText.trim(),
          kcalLowBefore: estimate.calories_range[0],
          kcalHighBefore: estimate.calories_range[1],
          kcalLowAfter: updatedMeal.kcalLow,
          kcalHighAfter: updatedMeal.kcalHigh,
          isLate: !isOpen,
          createdAt: new Date().toISOString(),
        },
      ]);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save that refill. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDone() {
    await finishMealAction(meal.id);
    router.push("/today");
  }

  async function handleDelete() {
    setDeleteBusy(true);
    await deleteMealAction(meal.id);
    router.push("/today");
  }

  async function handleMove(newSlot: string) {
    setMoveBusy(true);
    setMoveError(null);
    const result = await moveMealAction(meal.id, newSlot);
    if (result?.error) {
      setMoveError(result.error);
      setMoveBusy(false);
    } else {
      router.push("/today");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <ul className="flex flex-col gap-1 mb-3">
          {meal.items.map((item, i) => (
            <li key={i} className="text-[15px]">
              {item.name} — {item.portion}
              {item.cooking ? `, ${item.cooking}` : ""}
            </li>
          ))}
        </ul>
        {meal.breakdown && meal.breakdown.length > 0 && (
          <div className="flex flex-col gap-1 mb-3 text-[13px] text-ink-2 border-t border-line pt-2">
            {meal.breakdown.map((b, i) => (
              <div key={i} className="flex justify-between">
                <span>
                  {b.name} ({Math.round(b.gramsBest)} g){b.unverified ? " · unverified" : ""}
                </span>
                <span>{b.kcalBest} kcal</span>
              </div>
            ))}
          </div>
        )}
        <p className="text-[34px] font-bold text-green leading-none">
          {meal.kcalLow} to {meal.kcalHigh}
        </p>
        <p className="text-[13px] text-ink-2 mb-3">
          kcal, estimated range (best guess {meal.kcalBest})
        </p>
        <div className="flex items-center justify-between mb-1">
          <span className="text-[15px]">How sure</span>
          <span className="text-[15px] font-semibold">
            {Math.round(meal.confidence * 100)}%
          </span>
        </div>
        <Bar fraction={meal.confidence} />
        <div className="flex flex-col gap-1 mt-3 text-[15px] text-ink-2">
          <div className="flex justify-between">
            <span>Protein</span>
            <span>{meal.proteinLow} to {meal.proteinHigh} g</span>
          </div>
          <div className="flex justify-between">
            <span>Carbs</span>
            <span>{meal.carbsLow} to {meal.carbsHigh} g</span>
          </div>
          <div className="flex justify-between">
            <span>Fibre</span>
            <span>{meal.fibreLow} to {meal.fibreHigh} g</span>
          </div>
        </div>
      </Card>

      <Card className={isOpen ? "bg-green-tint border-none" : undefined}>
        {isOpen ? (
          <p className="text-[15px] font-semibold">
            Meal open, add more food for {minutesLeft} min
          </p>
        ) : (
          <p className="text-[15px] font-semibold text-ink-2">
            Meal closed — a late refill can still be added below
          </p>
        )}
      </Card>

      {refillList.length > 0 && (
        <Card>
          <p className="text-[15px] font-semibold mb-2">Refills so far</p>
          <div className="flex flex-col gap-2">
            {refillList.map((r) => (
              <div key={r.id} className="text-[14px] text-ink-2 border-b border-line pb-2 last:border-0">
                <span className="text-ink">{r.text}</span>
                {r.isLate && <span className="text-alert"> (late)</span>}
                <div>
                  {r.kcalLowBefore}–{r.kcalHighBefore} → {r.kcalLowAfter}–{r.kcalHighAfter} kcal
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-[15px] font-semibold">Had more?</p>
        <div className="flex flex-wrap gap-2">
          {REFILL_CHIPS.map((chip) => (
            <Chip key={chip} type="button" disabled={busy} onClick={() => submitRefill(chip)}>
              {chip}
            </Chip>
          ))}
        </div>
        <label className="text-[15px] text-ink-2 mt-2">Had more? Type or speak it.</label>
        <p className="text-[13px] text-ink-2">
          Tap the mic on your keyboard to speak, in English or Hindi.
        </p>
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="2 more rotis with ghee, 1 bowl curd"
            className="flex-1 bg-card border border-line rounded-[16px] px-4 py-3 text-[15px]"
          />
          <button
            type="button"
            disabled={!text.trim() || busy}
            onClick={() => submitRefill(text)}
            className="rounded-full bg-green text-white font-semibold px-4 py-2 disabled:opacity-50"
          >
            Add
          </button>
        </div>
        {error && <p className="text-[14px] text-alert">{error}</p>}
      </div>

      {isAdmin && (
        <Card className="border-dashed">
          <Label className="mb-2">Testing only</Label>
          <label className="text-[13px] text-ink-2">
            Simulate minutes elapsed since this meal opened
          </label>
          <input
            type="number"
            value={testMinutes}
            onChange={(e) => setTestMinutes(e.target.value)}
            placeholder={`e.g. 65 (real: ${Math.round(realMinutesElapsed)})`}
            className="mt-1 bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px] w-full"
          />
        </Card>
      )}

      <PrimaryButton type="button" onClick={handleDone}>
        Done
      </PrimaryButton>

      <div className="flex flex-col gap-2 items-center">
        {!showMoveMenu ? (
          <button
            type="button"
            onClick={() => setShowMoveMenu(true)}
            className="text-[13px] text-green font-semibold underline"
          >
            Move to another slot
          </button>
        ) : (
          <Card>
            <p className="text-[14px] font-semibold mb-2">Move to</p>
            <div className="flex flex-wrap gap-2">
              {SLOTS.filter((s) => s.slug !== meal.slot).map((s) => (
                <Chip key={s.slug} type="button" disabled={moveBusy} onClick={() => handleMove(s.slug)}>
                  {s.label}
                </Chip>
              ))}
            </div>
            {moveError && <p className="text-[13px] text-alert mt-2">{moveError}</p>}
          </Card>
        )}

        {!showDeleteConfirm ? (
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="text-[13px] text-alert underline"
          >
            Delete this meal
          </button>
        ) : (
          <Card>
            <p className="text-[15px] mb-3">
              Delete {slotLabel(meal.slot)}, about {meal.kcalBest} kcal? This can&apos;t be undone.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={handleDelete}
                className="rounded-full bg-alert text-white font-semibold text-[14px] px-4 py-2 disabled:opacity-50"
              >
                {deleteBusy ? "Deleting…" : "Delete"}
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="text-[14px] text-ink-2 underline"
              >
                Cancel
              </button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

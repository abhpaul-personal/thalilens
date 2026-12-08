"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  adminAddRefillAction,
  adminSaveSpotCheckAction,
  adminDeleteMealAction,
  adminMoveMealAction,
} from "@/app/admin/testers/[testerCode]/actions";
import type { MealEstimate } from "@/lib/ai/estimate";
import type { ResolvedItem } from "@/lib/nutrition";
import { SLOTS } from "@/lib/slots";

const SPOT_CHECK_SOURCES = ["weighed", "label", "tester count", "nutritionist"];

type Refill = {
  id: string;
  text: string;
  kcalLowBefore: number;
  kcalHighBefore: number;
  kcalLowAfter: number;
  kcalHighAfter: number;
  isLate: boolean;
  loggedBy: string;
};

type SpotCheck = { id: string; referenceKcal: number; source: string };

type Meal = {
  id: string;
  slot: string;
  entryType: string;
  date: string;
  items: { name: string; portion: string; cooking?: string }[];
  kcalLow: number;
  kcalHigh: number;
  kcalBest: number;
  confidence: number;
  question: { text: string } | null;
  answer: string | null;
  pickedOption: string | null;
  corrected: boolean;
  loggedBy: string;
  initialEstimate: MealEstimate;
  breakdown: ResolvedItem[] | null;
};

function gapPct(reference: number, best: number): number {
  if (best === 0) return 0;
  return Math.round(((reference - best) / best) * 100);
}

function insideRange(reference: number, low: number, high: number): boolean {
  return reference >= low && reference <= high;
}

export function AdminMealRow({
  testerCode,
  meal,
  refills,
  spotChecks,
}: {
  testerCode: string;
  meal: Meal;
  refills: Refill[];
  spotChecks: SpotCheck[];
}) {
  const [refillText, setRefillText] = useState("");
  const [refillBusy, setRefillBusy] = useState(false);
  const [refillError, setRefillError] = useState<string | null>(null);

  const [referenceKcal, setReferenceKcal] = useState("");
  const [source, setSource] = useState(SPOT_CHECK_SOURCES[0]);
  const [checkBusy, setCheckBusy] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [moveBusy, setMoveBusy] = useState(false);
  const router = useRouter();

  async function submitRefill() {
    if (!refillText.trim() || refillBusy) return;
    setRefillBusy(true);
    setRefillError(null);
    const result = await adminAddRefillAction({ testerCode, mealId: meal.id, text: refillText.trim() });
    if (result.error) setRefillError(result.error);
    else setRefillText("");
    setRefillBusy(false);
  }

  async function handleDelete() {
    setDeleteBusy(true);
    await adminDeleteMealAction({ testerCode, mealId: meal.id });
    router.refresh();
  }

  async function handleMove(newSlot: string) {
    setMoveBusy(true);
    await adminMoveMealAction({ testerCode, mealId: meal.id, slot: newSlot });
    router.refresh();
  }

  async function submitSpotCheck() {
    const n = Number(referenceKcal);
    if (!n || checkBusy) return;
    setCheckBusy(true);
    await adminSaveSpotCheckAction({ testerCode, mealId: meal.id, referenceKcal: n, source });
    setReferenceKcal("");
    setCheckBusy(false);
  }

  return (
    <div className="border-b border-line pb-4 last:border-0">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[15px] font-semibold">
          {meal.date} · {meal.slot} ({meal.entryType}
          {meal.loggedBy === "admin" ? ", logged by admin" : ""}
          {meal.corrected ? ", corrected" : ""})
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <select
            value=""
            disabled={moveBusy}
            onChange={(e) => e.target.value && handleMove(e.target.value)}
            className="bg-bg border border-line rounded-[10px] px-2 py-1 text-[12px]"
          >
            <option value="">Move to…</option>
            {SLOTS.filter((s) => s.slug !== meal.slot).map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="text-[12px] text-alert underline"
          >
            Delete
          </button>
        </div>
      </div>
      {showDeleteConfirm && (
        <div className="mt-2 rounded-[10px] bg-bg border border-line p-2 flex items-center gap-3">
          <p className="text-[13px]">
            Delete this meal ({meal.kcalBest} kcal)? This can&apos;t be undone.
          </p>
          <button
            type="button"
            disabled={deleteBusy}
            onClick={handleDelete}
            className="rounded-full bg-alert text-white font-semibold text-[12px] px-3 py-1 disabled:opacity-50"
          >
            {deleteBusy ? "Deleting…" : "Delete"}
          </button>
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(false)}
            className="text-[12px] text-ink-2 underline"
          >
            Cancel
          </button>
        </div>
      )}
      <p className="text-[14px] text-ink-2 mt-1">
        Current: {meal.kcalLow}–{meal.kcalHigh} kcal (best {meal.kcalBest}), confidence {meal.confidence}
      </p>
      <p className="text-[14px] text-ink-2">
        Initial estimate: {meal.initialEstimate.calories_range[0]}–{meal.initialEstimate.calories_range[1]} kcal
        (best {meal.initialEstimate.calories_best})
      </p>
      <p className="text-[14px] text-ink-2">
        Items: {meal.items.map((i) => `${i.name} (${i.portion})`).join(", ")}
      </p>
      {meal.question && (
        <p className="text-[14px] text-ink-2">
          Question: {meal.question.text} → {meal.answer ?? meal.pickedOption ?? "(no answer)"}
        </p>
      )}

      {meal.breakdown && meal.breakdown.length > 0 && (
        <div className="mt-2 rounded-[12px] border border-dashed border-line p-2">
          <p className="text-[12px] text-label uppercase font-bold mb-1">Per-item breakdown</p>
          {meal.breakdown.map((b, i) => (
            <p key={i} className="text-[13px] text-ink-2">
              {b.name} — {Math.round(b.gramsBest)} g: {b.kcalBest} kcal
              {b.unverified ? " (unverified)" : ""}
            </p>
          ))}
        </div>
      )}

      {refills.length > 0 && (
        <div className="mt-2">
          <p className="text-[13px] text-label uppercase font-bold">Refills</p>
          <ul className="text-[14px] text-ink-2 flex flex-col gap-1">
            {refills.map((r) => (
              <li key={r.id}>
                {r.text}: {r.kcalLowBefore}–{r.kcalHighBefore} → {r.kcalLowAfter}–{r.kcalHighAfter} kcal
                {r.isLate ? " (late)" : ""}
                {r.loggedBy === "admin" ? " (by admin)" : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-2 flex gap-2">
        <input
          value={refillText}
          onChange={(e) => setRefillText(e.target.value)}
          placeholder="Add a refill on this tester's behalf"
          className="flex-1 bg-bg border border-line rounded-[12px] px-3 py-1.5 text-[14px]"
        />
        <button
          type="button"
          disabled={refillBusy || !refillText.trim()}
          onClick={submitRefill}
          className="rounded-full bg-green text-white font-semibold text-[13px] px-3 py-1.5 disabled:opacity-50"
        >
          Add
        </button>
      </div>
      {refillError && <p className="text-[13px] text-alert">{refillError}</p>}

      <div className="mt-3 rounded-[12px] border border-dashed border-line p-2">
        <p className="text-[12px] text-label uppercase font-bold mb-1">Spot check</p>
        {spotChecks.map((c) => (
          <p key={c.id} className="text-[13px] text-ink-2">
            Reference {c.referenceKcal} kcal ({c.source}) — vs current:{" "}
            {insideRange(c.referenceKcal, meal.kcalLow, meal.kcalHigh) ? "inside range" : "outside range"},
            gap {gapPct(c.referenceKcal, meal.kcalBest)}% — vs initial:{" "}
            {insideRange(
              c.referenceKcal,
              meal.initialEstimate.calories_range[0],
              meal.initialEstimate.calories_range[1]
            )
              ? "inside range"
              : "outside range"}
            , gap {gapPct(c.referenceKcal, meal.initialEstimate.calories_best)}%
          </p>
        ))}
        <div className="flex gap-2 mt-1">
          <input
            type="number"
            value={referenceKcal}
            onChange={(e) => setReferenceKcal(e.target.value)}
            placeholder="Reference kcal"
            className="w-32 bg-bg border border-line rounded-[12px] px-3 py-1.5 text-[14px]"
          />
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="bg-bg border border-line rounded-[12px] px-3 py-1.5 text-[14px]"
          >
            {SPOT_CHECK_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={checkBusy || !referenceKcal}
            onClick={submitSpotCheck}
            className="rounded-full border-2 border-green text-green font-semibold text-[13px] px-3 py-1.5 disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Label } from "@/components/ui/Label";
import { Bar } from "@/components/ui/Bar";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { resizeImageToBase64 } from "@/lib/resizeImage";
import { logMealAction, correctMealAction } from "../actions";
import type { MealEstimate } from "@/lib/ai/estimate";

type Item = { name: string; portion: string; cooking?: string };
type Step = "capture" | "loading" | "question" | "topguess" | "result" | "editing";

export function SnapFlow({
  slot,
  slotLabel,
  date,
  isPractice,
}: {
  slot: string;
  slotLabel: string;
  date: string;
  isPractice: boolean;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("capture");
  const [note, setNote] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<MealEstimate | null>(null);
  const [highConfidence, setHighConfidence] = useState(false);
  const [mealId, setMealId] = useState<string | null>(null);
  const [editItems, setEditItems] = useState<Item[]>([]);
  const [typedDish, setTypedDish] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function runEstimate(b64: string, noteText: string): Promise<MealEstimate> {
    const res = await fetch("/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: b64, note: noteText }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Something went wrong. Please try again.");
    }
    return data as MealEstimate;
  }

  async function persist(
    finalEstimate: MealEstimate,
    answer: string | null,
    pickedOption: string | null
  ) {
    setStep("loading");
    try {
      const { id } = await logMealAction({
        slot,
        date,
        estimate: finalEstimate,
        answer,
        pickedOption,
        isPractice,
      });
      setEstimate(finalEstimate);
      setMealId(id);
      setEditItems(finalEstimate.items);
      setStep("result");
    } catch {
      setError("Couldn't save your meal. Please try again.");
      setStep("capture");
    }
  }

  function routeByConfidence(result: MealEstimate) {
    if (result.confidence >= 0.85) {
      setHighConfidence(true);
      void persist(result, null, null);
    } else {
      setHighConfidence(false);
      setEstimate(result);
      setStep(result.confidence >= 0.6 ? "question" : "topguess");
    }
  }

  async function handleFile(file: File) {
    setError(null);
    setStep("loading");
    try {
      const b64 = await resizeImageToBase64(file);
      setImageBase64(b64);
      const result = await runEstimate(b64, note);
      routeByConfidence(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStep("capture");
    }
  }

  async function handleAnswerChip(option: string) {
    if (!imageBase64 || !estimate?.question) return;
    setStep("loading");
    try {
      const noteWithAnswer = `${note ? note + ". " : ""}${estimate.question.text} ${option}`;
      const result = await runEstimate(imageBase64, noteWithAnswer);
      await persist(result, option, null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStep("capture");
    }
  }

  function handleNotSure() {
    if (!estimate) return;
    void persist(estimate, "I'm not sure", null);
  }

  async function handlePickedGuess(dish: string) {
    if (!imageBase64 || !dish.trim()) return;
    setStep("loading");
    try {
      const noteWithDish = `${note ? note + ". " : ""}Main dish is ${dish.trim()}.`;
      const result = await runEstimate(imageBase64, noteWithDish);
      await persist(result, null, dish.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStep("capture");
    }
  }

  async function handleSaveCorrection() {
    if (!mealId) return;
    await correctMealAction(mealId, editItems);
    router.push("/today");
  }

  function updateItem(index: number, next: Item) {
    setEditItems((prev) => prev.map((it, i) => (i === index ? next : it)));
  }

  function removeItem(index: number) {
    setEditItems((prev) => prev.filter((_, i) => i !== index));
  }

  function addItem() {
    setEditItems((prev) => [...prev, { name: "", portion: "" }]);
  }

  if (step === "capture") {
    return (
      <div className="flex flex-col gap-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded-[20px] border-2 border-dashed border-line bg-card h-48 flex items-center justify-center text-ink-2 text-[15px] px-6 text-center"
        >
          Tap to take a photo, or choose one from your gallery
        </button>
        <div className="flex flex-col gap-2">
          <label className="text-[15px] font-semibold">
            Anything the photo can&apos;t show?
          </label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="For example, cooked in ghee."
            className="bg-card border border-line rounded-[16px] px-4 py-3 text-[15px]"
          />
        </div>
        {error && <p className="text-[14px] text-alert">{error}</p>}
      </div>
    );
  }

  if (step === "loading") {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <p className="text-[17px] text-ink-2">Reading your plate…</p>
      </div>
    );
  }

  if (step === "question" && estimate?.question) {
    return (
      <Card className="bg-amber-tint border-none">
        <p className="text-[17px] font-bold mb-3">{estimate.question.text}</p>
        <div className="flex flex-wrap gap-2">
          {estimate.question.options.map((opt) => (
            <Chip key={opt} type="button" onClick={() => handleAnswerChip(opt)}>
              {opt}
            </Chip>
          ))}
          <Chip type="button" onClick={handleNotSure}>
            I&apos;m not sure
          </Chip>
        </div>
      </Card>
    );
  }

  if (step === "topguess" && estimate) {
    return (
      <Card>
        <p className="text-[17px] font-semibold mb-3">Which of these is closest?</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {estimate.top_guesses?.map((guess) => (
            <Chip key={guess} type="button" onClick={() => handlePickedGuess(guess)}>
              {guess}
            </Chip>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-[15px] text-ink-2">Or type the dish</label>
          <div className="flex gap-2">
            <input
              value={typedDish}
              onChange={(e) => setTypedDish(e.target.value)}
              className="flex-1 bg-bg border border-line rounded-[16px] px-3 py-2 text-[15px]"
            />
            <button
              type="button"
              disabled={!typedDish.trim()}
              onClick={() => handlePickedGuess(typedDish)}
              className="rounded-full bg-green text-white font-semibold px-4 py-2 disabled:opacity-50"
            >
              Go
            </button>
          </div>
        </div>
      </Card>
    );
  }

  if (step === "editing") {
    return (
      <div className="flex flex-col gap-4">
        <Card>
          <p className="text-[17px] font-semibold mb-3">Edit items and portions</p>
          <div className="flex flex-col gap-3">
            {editItems.map((item, i) => (
              <div key={i} className="flex flex-col gap-2 border-b border-line pb-3 last:border-0">
                <input
                  value={item.name}
                  onChange={(e) => updateItem(i, { ...item, name: e.target.value })}
                  placeholder="Dish name"
                  className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
                />
                <input
                  value={item.portion}
                  onChange={(e) => updateItem(i, { ...item, portion: e.target.value })}
                  placeholder="Portion (e.g. 1 katori)"
                  className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
                />
                <button
                  type="button"
                  onClick={() => removeItem(i)}
                  className="text-[13px] text-alert self-start"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addItem}
            className="mt-3 text-[13px] text-green font-semibold underline"
          >
            + Add item
          </button>
        </Card>
        <PrimaryButton type="button" onClick={handleSaveCorrection}>
          Save
        </PrimaryButton>
      </div>
    );
  }

  if (step === "result" && estimate) {
    return (
      <div className="flex flex-col gap-4">
        <Card>
          <div className="flex items-center justify-between mb-2">
            <Label>{slotLabel}</Label>
            {highConfidence && (
              <button
                type="button"
                onClick={() => setStep("editing")}
                className="text-[13px] text-green font-semibold underline"
              >
                Edit
              </button>
            )}
          </div>
          <ul className="flex flex-col gap-1 mb-3">
            {estimate.items.map((item, i) => (
              <li key={i} className="text-[15px]">
                {item.name} — {item.portion}
                {item.cooking ? `, ${item.cooking}` : ""}
              </li>
            ))}
          </ul>
          <p className="text-[34px] font-bold text-green leading-none">
            {estimate.calories_range[0]} to {estimate.calories_range[1]}
          </p>
          <p className="text-[13px] text-ink-2 mb-3">
            kcal, estimated range (best guess {estimate.calories_best})
          </p>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[15px]">How sure</span>
            <span className="text-[15px] font-semibold">
              {Math.round(estimate.confidence * 100)}%
            </span>
          </div>
          <Bar fraction={estimate.confidence} />
          <div className="flex flex-col gap-1 mt-3 text-[15px] text-ink-2">
            <div className="flex justify-between">
              <span>Protein</span>
              <span>
                {estimate.protein_g_range[0]} to {estimate.protein_g_range[1]} g
              </span>
            </div>
            <div className="flex justify-between">
              <span>Carbs</span>
              <span>
                {estimate.carbs_g_range[0]} to {estimate.carbs_g_range[1]} g
              </span>
            </div>
            <div className="flex justify-between">
              <span>Fibre</span>
              <span>
                {estimate.fibre_g_range[0]} to {estimate.fibre_g_range[1]} g
              </span>
            </div>
          </div>
        </Card>

        <div className="flex flex-col gap-2">
          <p className="text-[15px] font-semibold">Was this about right?</p>
          <div className="flex gap-2">
            <Chip type="button" onClick={() => router.push("/today")}>
              Yes
            </Chip>
            <Chip type="button" onClick={() => setStep("editing")}>
              Not quite
            </Chip>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

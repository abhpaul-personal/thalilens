"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Label } from "@/components/ui/Label";
import { Bar } from "@/components/ui/Bar";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { resizeImageToBase64 } from "@/lib/resizeImage";
import { logMealAction, correctMealAction } from "../actions";
import { runSampleEstimateAction } from "./sampleActions";
import type { MealEstimate } from "@/lib/ai/estimate";
import { applyQuestionAnswer, type ResolvedItem } from "@/lib/nutrition";
import type { SampleMeal } from "@/lib/samples";

type Item = { name: string; portion: string; cooking?: string };
type QuestionOption = { label: string; gramsLow: number; gramsBest: number; gramsHigh: number };
type Step = "capture" | "describe" | "loading" | "question" | "topguess" | "result" | "editing";

export function SnapFlow({
  slot,
  slotLabel,
  date,
  isPractice,
  sampleMeals,
}: {
  slot: string;
  slotLabel: string;
  date: string;
  isPractice: boolean;
  sampleMeals: SampleMeal[];
}) {
  const router = useRouter();
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("capture");
  const [note, setNote] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [inputMode, setInputMode] = useState<"photo" | "text" | "sample">("photo");
  const [estimate, setEstimate] = useState<MealEstimate | null>(null);
  const [breakdown, setBreakdown] = useState<ResolvedItem[] | null>(null);
  const [highConfidence, setHighConfidence] = useState(false);
  const [mealId, setMealId] = useState<string | null>(null);
  const [editItems, setEditItems] = useState<Item[]>([]);
  const [typedDish, setTypedDish] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function runEstimate(
    b64: string,
    noteText: string
  ): Promise<{ estimate: MealEstimate; breakdown: ResolvedItem[] }> {
    const res = await fetch("/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: b64, note: noteText }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Something went wrong. Please try again.");
    }
    return data as { estimate: MealEstimate; breakdown: ResolvedItem[] };
  }

  async function runTextEstimate(
    desc: string,
    noteText: string
  ): Promise<{ estimate: MealEstimate; breakdown: ResolvedItem[] }> {
    const res = await fetch("/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: desc, note: noteText }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Something went wrong. Please try again.");
    }
    return data as { estimate: MealEstimate; breakdown: ResolvedItem[] };
  }

  // Re-runs with the current input (photo or typed description) plus extra
  // note text, used only by the top-guess follow-up (a genuinely new
  // recognition pass) — answering the one-item question never re-runs the
  // model, see handleAnswerChip.
  function rerun(extraNoteText: string): Promise<{ estimate: MealEstimate; breakdown: ResolvedItem[] }> {
    return inputMode === "photo" && imageBase64
      ? runEstimate(imageBase64, extraNoteText)
      : runTextEstimate(description, extraNoteText);
  }

  async function persist(
    finalEstimate: MealEstimate,
    finalBreakdown: ResolvedItem[] | null,
    answer: string | null,
    pickedOption: string | null
  ) {
    setStep("loading");
    try {
      const { id } = await logMealAction({
        slot,
        date,
        entryType: inputMode === "photo" ? "photo" : inputMode === "sample" ? "sample" : "described",
        estimate: finalEstimate,
        breakdown: finalBreakdown,
        answer,
        pickedOption,
        isPractice,
      });
      setEstimate(finalEstimate);
      setBreakdown(finalBreakdown);
      setMealId(id);
      setEditItems(finalEstimate.items);
      setStep("result");
    } catch {
      setError("Couldn't save your meal. Please try again.");
      setStep("capture");
    }
  }

  function routeByConfidence(result: MealEstimate, resultBreakdown: ResolvedItem[]) {
    setBreakdown(resultBreakdown);
    if (result.confidence >= 0.85) {
      setHighConfidence(true);
      void persist(result, resultBreakdown, null, null);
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
      setInputMode("photo");
      const { estimate: result, breakdown: resultBreakdown } = await runEstimate(b64, note);
      routeByConfidence(result, resultBreakdown);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStep("capture");
    }
  }

  async function handleDescribe() {
    if (!description.trim()) return;
    setError(null);
    setStep("loading");
    try {
      setInputMode("text");
      const { estimate: result, breakdown: resultBreakdown } = await runTextEstimate(description, note);
      routeByConfidence(result, resultBreakdown);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStep("describe");
    }
  }

  async function handleSample(sampleId: string) {
    setError(null);
    setStep("loading");
    try {
      setInputMode("sample");
      const result = await runSampleEstimateAction(sampleId);
      if ("error" in result) throw new Error(result.error);
      routeByConfidence(result.estimate, result.breakdown);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStep("capture");
    }
  }

  // Deterministic — no model call. The answer only changes the one item's
  // grams, recalculated in code, so it can never make the model invent a
  // different number for the rest of the meal.
  function handleAnswerChip(option: QuestionOption) {
    if (!estimate?.question || !breakdown) return;
    const { estimate: result, breakdown: resultBreakdown } = applyQuestionAnswer(
      breakdown,
      estimate.confidence,
      estimate.question.itemIndex,
      option
    );
    void persist(result, resultBreakdown, option.label, null);
  }

  function handleNotSure() {
    if (!estimate) return;
    void persist(estimate, breakdown, "I'm not sure", null);
  }

  async function handlePickedGuess(dish: string) {
    if (!dish.trim()) return;
    setStep("loading");
    try {
      const noteWithDish = `${note ? note + ". " : ""}Main dish is ${dish.trim()}.`;
      const { estimate: result, breakdown: resultBreakdown } = await rerun(noteWithDish);
      await persist(result, resultBreakdown, null, dish.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStep(inputMode === "photo" ? "capture" : "describe");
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
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        {sampleMeals.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-[15px] font-semibold">Try a sample meal</p>
            <div className="flex gap-3 overflow-x-auto">
              {sampleMeals.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => void handleSample(sample.id)}
                  className="flex flex-col items-center gap-1 shrink-0 w-[76px]"
                >
                  <Image
                    src={`/samples/${sample.file}`}
                    alt={sample.label}
                    width={76}
                    height={76}
                    className="w-[76px] h-[76px] rounded-[16px] object-cover border border-line"
                  />
                  <span className="text-[12px] text-ink-2 text-center leading-tight">{sample.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="rounded-[20px] border-2 border-dashed border-line bg-card h-48 flex flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-[15px] text-ink-2">Take a photo, or choose one from your gallery</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="rounded-full bg-green text-white font-semibold text-[15px] px-4 py-2"
            >
              Take photo
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="rounded-full border-2 border-green text-green font-semibold text-[15px] px-4 py-2"
            >
              Choose from gallery
            </button>
          </div>
        </div>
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
          <p className="text-[13px] text-ink-2">
            Type it here before you take or choose the photo — it&apos;s sent with the estimate automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setStep("describe")}
          className="text-[13px] text-green font-semibold underline self-start"
        >
          Can&apos;t take a photo? Describe it instead
        </button>
        {error && <p className="text-[14px] text-alert">{error}</p>}
      </div>
    );
  }

  if (step === "describe") {
    return (
      <div className="flex flex-col gap-4">
        <Card>
          <p className="text-[15px] font-semibold mb-2">Describe the meal</p>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="For example, a cafe creme and one sugar"
            className="bg-bg border border-line rounded-[16px] px-4 py-3 text-[15px] w-full"
            autoFocus
          />
        </Card>
        <div className="flex flex-col gap-2">
          <label className="text-[15px] font-semibold">
            Anything else to add?
          </label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="For example, cooked in ghee."
            className="bg-card border border-line rounded-[16px] px-4 py-3 text-[15px]"
          />
        </div>
        <PrimaryButton type="button" disabled={!description.trim()} onClick={handleDescribe}>
          Estimate
        </PrimaryButton>
        <button
          type="button"
          onClick={() => setStep("capture")}
          className="text-[13px] text-green font-semibold underline self-start"
        >
          Take a photo instead
        </button>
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
            <Chip key={opt.label} type="button" onClick={() => handleAnswerChip(opt)}>
              {opt.label}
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
          {breakdown && breakdown.length > 0 && (
            <div className="flex flex-col gap-1 mb-3 text-[13px] text-ink-2 border-t border-line pt-2">
              {breakdown.map((b, i) => (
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

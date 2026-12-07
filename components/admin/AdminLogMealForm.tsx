"use client";

import { useRef, useState } from "react";
import { resizeImageToBase64 } from "@/lib/resizeImage";
import { SLOTS } from "@/lib/slots";
import { adminLogMealAction } from "@/app/admin/testers/[testerCode]/actions";

export function AdminLogMealForm({
  testerCode,
  defaultDate,
}: {
  testerCode: string;
  defaultDate: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState(defaultDate);
  const [slot, setSlot] = useState<string>(SLOTS[0].slug);
  const [mode, setMode] = useState<"photo" | "text">("photo");
  const [description, setDescription] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function submitPhoto(file: File) {
    setBusy(true);
    setError(null);
    setSuccess(false);
    try {
      const imageBase64 = await resizeImageToBase64(file);
      const result = await adminLogMealAction({ testerCode, date, slot, note, imageBase64 });
      if (result.error) setError(result.error);
      else setSuccess(true);
    } catch {
      setError("Couldn't save that meal. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitDescription() {
    if (!description.trim()) return;
    setBusy(true);
    setError(null);
    setSuccess(false);
    try {
      const result = await adminLogMealAction({ testerCode, date, slot, note, description });
      if (result.error) setError(result.error);
      else {
        setSuccess(true);
        setDescription("");
      }
    } catch {
      setError("Couldn't save that meal. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-[13px] text-ink-2">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[13px] text-ink-2">Slot</label>
          <select
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
            className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
          >
            {SLOTS.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode("photo")}
          className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${
            mode === "photo" ? "bg-green text-white" : "border-2 border-green text-green"
          }`}
        >
          Photo
        </button>
        <button
          type="button"
          onClick={() => setMode("text")}
          className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${
            mode === "text" ? "bg-green text-white" : "border-2 border-green text-green"
          }`}
        >
          Describe
        </button>
      </div>

      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note (optional)"
        className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
      />

      {mode === "photo" ? (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void submitPhoto(file);
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-full bg-green text-white font-semibold text-[14px] px-4 py-2 disabled:opacity-50 self-start"
          >
            {busy ? "Reading…" : "Choose photo"}
          </button>
        </>
      ) : (
        <div className="flex gap-2">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the meal"
            className="flex-1 bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
          />
          <button
            type="button"
            disabled={busy || !description.trim()}
            onClick={submitDescription}
            className="rounded-full bg-green text-white font-semibold text-[14px] px-4 py-2 disabled:opacity-50"
          >
            {busy ? "Reading…" : "Log"}
          </button>
        </div>
      )}

      {success && <p className="text-[13px] text-green font-semibold">Logged — marked "logged by admin".</p>}
      {error && <p className="text-[13px] text-alert">{error}</p>}
    </div>
  );
}

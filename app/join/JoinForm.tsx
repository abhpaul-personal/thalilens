"use client";

import { useRef, useState, useTransition } from "react";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Chip } from "@/components/ui/Chip";
import { joinAction, logJoinFunnelEvent } from "./actions";

const AGE_BANDS = ["18 to 30", "30 to 40", "40 to 50", "50 to 60", "60+"];
const PHONE_TYPES = ["iPhone", "Android"];
const HOME_FOOD_OPTIONS = ["Most meals", "About half", "Rarely"];
const AVAILABILITY_OPTIONS = ["Yes", "Not sure"];
const HOW_HEARD_OPTIONS = ["LinkedIn", "WhatsApp group", "A friend shared it", "Other"];

const CONSENT_TEXT =
  "I'm happy for Abhijit to contact me on WhatsApp about this test. My details are used only for this test and deleted by 28 February 2027.";

function ChipGroup({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string | null;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <Chip key={opt} selected={value === opt} onClick={() => onChange(opt)}>
          {opt}
        </Chip>
      ))}
    </div>
  );
}

export function JoinForm({ src }: { src?: string }) {
  const [firstName, setFirstName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [city, setCity] = useState("");
  const [ageBand, setAgeBand] = useState<string | null>(null);
  const [phoneType, setPhoneType] = useState<string | null>(null);
  const [homeFood, setHomeFood] = useState<string | null>(null);
  const [availability, setAvailability] = useState<string | null>(null);
  const [howHeard, setHowHeard] = useState<string | null>(null);
  const [howHeardOther, setHowHeardOther] = useState("");
  const [referredBy, setReferredBy] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const startedRef = useRef(false);

  function markStarted() {
    if (startedRef.current) return;
    startedRef.current = true;
    void logJoinFunnelEvent("join_form_started", src);
  }

  const whatsappValid = /^[6-9]\d{9}$/.test(whatsappNumber.trim());
  const canSubmit =
    firstName.trim() &&
    whatsappValid &&
    ageBand &&
    phoneType &&
    consent;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setError(null);
    const formData = new FormData();
    formData.set("firstName", firstName.trim());
    formData.set("whatsappNumber", whatsappNumber.trim());
    formData.set("city", city.trim());
    formData.set("ageBand", ageBand ?? "");
    formData.set("phoneType", phoneType ?? "");
    formData.set("homeFood", homeFood ?? "");
    formData.set("availability", availability ?? "");
    formData.set("howHeard", howHeard === "Other" ? howHeardOther.trim() : howHeard ?? "");
    formData.set("referredBy", referredBy.trim());
    if (src) formData.set("src", src);
    formData.set("contactConsent", consent ? "1" : "");
    startTransition(async () => {
      const result = await joinAction(formData);
      if (result?.error) setError(result.error);
      // On success the action itself redirects, so there's no success case here.
    });
  }

  return (
    <form onSubmit={handleSubmit} onFocusCapture={markStarted} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <label className="text-[15px] font-semibold">First name</label>
        <input
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          required
          className="bg-card border border-line rounded-[16px] px-4 py-3 text-[15px]"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[15px] font-semibold">WhatsApp number</label>
        <input
          value={whatsappNumber}
          onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
          inputMode="numeric"
          placeholder="10-digit mobile number"
          required
          className="bg-card border border-line rounded-[16px] px-4 py-3 text-[15px]"
        />
        {whatsappNumber.length > 0 && !whatsappValid && (
          <p className="text-[13px] text-alert">Enter a valid 10-digit Indian mobile number.</p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[15px] font-semibold">City (optional)</label>
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="bg-card border border-line rounded-[16px] px-4 py-3 text-[15px]"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-[15px] font-semibold">Age band</label>
        <ChipGroup options={AGE_BANDS} value={ageBand} onChange={setAgeBand} />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-[15px] font-semibold">Phone</label>
        <ChipGroup options={PHONE_TYPES} value={phoneType} onChange={setPhoneType} />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-[15px] font-semibold">How often do you eat home-cooked food? (optional)</label>
        <ChipGroup options={HOME_FOOD_OPTIONS} value={homeFood} onChange={setHomeFood} />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-[15px] font-semibold">Can you log meals for 7 days in December? (optional)</label>
        <ChipGroup options={AVAILABILITY_OPTIONS} value={availability} onChange={setAvailability} />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-[15px] font-semibold">How did you hear about it? (optional)</label>
        <ChipGroup options={HOW_HEARD_OPTIONS} value={howHeard} onChange={setHowHeard} />
        {howHeard === "Other" && (
          <input
            value={howHeardOther}
            onChange={(e) => setHowHeardOther(e.target.value)}
            placeholder="Tell us where"
            className="bg-card border border-line rounded-[16px] px-4 py-3 text-[15px]"
          />
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[15px] font-semibold">Who shared it with you? (optional)</label>
        <input
          value={referredBy}
          onChange={(e) => setReferredBy(e.target.value)}
          className="bg-card border border-line rounded-[16px] px-4 py-3 text-[15px]"
        />
      </div>

      <label className="flex items-start gap-3 text-[14px] text-ink">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 h-5 w-5 accent-[var(--green)]"
        />
        <span>{CONSENT_TEXT}</span>
      </label>

      <PrimaryButton type="submit" disabled={isPending || !canSubmit}>
        {isPending ? "Joining…" : "Join ThaliLens Alpha"}
      </PrimaryButton>
      {error && <p className="text-[14px] text-alert">{error}</p>}
    </form>
  );
}

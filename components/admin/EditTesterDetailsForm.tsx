"use client";

import { useState, useTransition } from "react";
import { Chip } from "@/components/ui/Chip";
import { adminEditTesterDetailsAction } from "@/app/admin/actions";
import type { AdminSignupEditFields } from "@/lib/data";

const AGE_BANDS = ["18 to 30", "30 to 40", "40 to 50", "50 to 60", "60+"];
const PHONE_TYPES = ["iPhone", "Android"];
const HOME_FOOD_OPTIONS = ["Most meals", "About half", "Rarely"];
const AVAILABILITY_OPTIONS = ["Yes", "Not sure"];
const HOW_HEARD_OPTIONS = ["LinkedIn", "WhatsApp group", "A friend shared it"];

export type EditableTesterDetails = {
  firstName: string;
  whatsappNumber: string;
  city: string;
  ageBand: string | null;
  phoneType: string | null;
  homeFood: string | null;
  availability: string | null;
  howHeard: string;
  referredBy: string;
  startDate: string;
  adminEditedAt: Date | null;
};

function ClearableChipGroup({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <Chip key={opt} selected={value === opt} onClick={() => onChange(value === opt ? null : opt)}>
          {opt}
        </Chip>
      ))}
    </div>
  );
}

export function EditTesterDetailsForm({
  testerId,
  initial,
}: {
  testerId: string;
  initial: EditableTesterDetails;
}) {
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState(initial.firstName);
  const [whatsappNumber, setWhatsappNumber] = useState(initial.whatsappNumber);
  const [city, setCity] = useState(initial.city);
  const [ageBand, setAgeBand] = useState<string | null>(initial.ageBand);
  const [phoneType, setPhoneType] = useState<string | null>(initial.phoneType);
  const [homeFood, setHomeFood] = useState<string | null>(initial.homeFood);
  const [availability, setAvailability] = useState<string | null>(initial.availability);
  const [howHeard, setHowHeard] = useState(initial.howHeard);
  const [referredBy, setReferredBy] = useState(initial.referredBy);
  const [startDate, setStartDate] = useState(initial.startDate);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(initial.adminEditedAt);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    const fields: AdminSignupEditFields = {
      firstName: firstName.trim(),
      whatsappNumber: whatsappNumber.trim(),
      city: city.trim(),
      ageBand,
      phoneType,
      homeFood,
      availability,
      howHeard: howHeard.trim(),
      referredBy: referredBy.trim(),
      startDate,
    };
    startTransition(async () => {
      const result = await adminEditTesterDetailsAction(testerId, fields);
      if (result?.error) setError(result.error);
      else {
        setSavedAt(new Date());
        setOpen(false);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="text-[13px] text-green font-semibold underline self-start"
      >
        {open ? "Close" : "Edit details"}
      </button>
      {savedAt && (
        <p className="text-[12px] text-ink-2">
          Edited by admin on {savedAt.toISOString().slice(0, 10)}
        </p>
      )}

      {open && (
        <div className="flex flex-col gap-3 bg-bg border border-line rounded-[14px] p-4 mt-1 min-w-[280px]">
          <div className="flex flex-col gap-1">
            <label className="text-[13px] font-semibold">First name</label>
            <input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="bg-card border border-line rounded-[10px] px-3 py-2 text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[13px] font-semibold">WhatsApp number</label>
            <input
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
              inputMode="numeric"
              placeholder="10-digit mobile number"
              className="bg-card border border-line rounded-[10px] px-3 py-2 text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[13px] font-semibold">City</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="bg-card border border-line rounded-[10px] px-3 py-2 text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-semibold">Age band</label>
            <ClearableChipGroup options={AGE_BANDS} value={ageBand} onChange={setAgeBand} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-semibold">Phone</label>
            <ClearableChipGroup options={PHONE_TYPES} value={phoneType} onChange={setPhoneType} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-semibold">Home food</label>
            <ClearableChipGroup options={HOME_FOOD_OPTIONS} value={homeFood} onChange={setHomeFood} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-semibold">Available 7 days</label>
            <ClearableChipGroup options={AVAILABILITY_OPTIONS} value={availability} onChange={setAvailability} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-semibold">How did you hear about it?</label>
            <div className="flex flex-wrap gap-2">
              {HOW_HEARD_OPTIONS.map((opt) => (
                <Chip
                  key={opt}
                  selected={howHeard === opt}
                  onClick={() => setHowHeard(howHeard === opt ? "" : opt)}
                >
                  {opt}
                </Chip>
              ))}
            </div>
            <input
              value={howHeard}
              onChange={(e) => setHowHeard(e.target.value)}
              placeholder="Or type freely"
              className="bg-card border border-line rounded-[10px] px-3 py-2 text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[13px] font-semibold">Who shared it with you?</label>
            <input
              value={referredBy}
              onChange={(e) => setReferredBy(e.target.value)}
              className="bg-card border border-line rounded-[10px] px-3 py-2 text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[13px] font-semibold">Start date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-card border border-line rounded-[10px] px-3 py-2 text-[14px]"
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            className="rounded-full bg-green text-white font-semibold text-[14px] py-2.5 disabled:opacity-50"
          >
            {isPending ? "Saving…" : "Save"}
          </button>
          {error && <p className="text-[13px] text-alert">{error}</p>}
        </div>
      )}
    </div>
  );
}

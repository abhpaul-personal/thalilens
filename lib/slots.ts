export const SLOTS = [
  { slug: "breakfast", label: "Breakfast" },
  { slug: "lunch", label: "Lunch" },
  { slug: "evening-snack", label: "Evening snack" },
  { slug: "dinner", label: "Dinner" },
  { slug: "drinks", label: "Drinks" },
] as const;

export type SlotSlug = (typeof SLOTS)[number]["slug"];

export function slotLabel(slug: string): string {
  return SLOTS.find((s) => s.slug === slug)?.label ?? slug;
}

export function isValidSlot(slug: string): slug is SlotSlug {
  return SLOTS.some((s) => s.slug === slug);
}

export const ALL_SLOT_SLUGS: string[] = SLOTS.map((s) => s.slug);

// "My usual meals" (T2 / About): null/missing means "all five", so most
// testers never need a row written at all.
export function usualSlotsOrDefault(usualSlots: string[] | null | undefined): string[] {
  return usualSlots && usualSlots.length > 0 ? usualSlots : ALL_SLOT_SLUGS;
}

export const SKIP_REASONS = [
  "Didn't eat",
  "Fasting",
  "I usually don't have this meal",
  "Ate but can't recall",
] as const;

// Navigation's Snap button (SPEC.md Navigation section): suggests a slot
// from the time of day, skipping any slot the tester has already skipped
// today or that isn't one of their usual meals — picking the next usual,
// not-yet-skipped slot in B/L/S/D/Dr order instead.
export function slotFromTimeOfDay(minutesSinceMidnight: number): SlotSlug {
  if (minutesSinceMidnight < 11 * 60) return "breakfast";
  if (minutesSinceMidnight < 16 * 60) return "lunch";
  if (minutesSinceMidnight < 19 * 60) return "evening-snack";
  return "dinner";
}

export function suggestedSlotNow(params: {
  minutesSinceMidnight: number;
  usualSlugs: string[];
  skippedSlugsToday: string[];
}): SlotSlug {
  const { minutesSinceMidnight, usualSlugs, skippedSlugsToday } = params;
  const timeSlot = slotFromTimeOfDay(minutesSinceMidnight);
  const isUsable = (slug: string) => usualSlugs.includes(slug) && !skippedSlugsToday.includes(slug);

  if (isUsable(timeSlot)) return timeSlot;

  const startIdx = SLOTS.findIndex((s) => s.slug === timeSlot);
  for (let i = 1; i <= SLOTS.length; i++) {
    const candidate = SLOTS[(startIdx + i) % SLOTS.length];
    if (isUsable(candidate.slug)) return candidate.slug;
  }
  return timeSlot;
}

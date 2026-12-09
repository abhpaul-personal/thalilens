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

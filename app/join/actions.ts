"use server";

import { redirect } from "next/navigation";
import { createTester, nextSignupCode, listTesters, createSignup, logEvent } from "@/lib/data";
import { todayIST, latestStartDate } from "@/lib/date";
import { parseSrc } from "@/lib/join";

const MAX_SIGNUPS = 40;
const WHATSAPP_PATTERN = /^[6-9]\d{9}$/;
const AGE_BANDS = ["18 to 30", "30 to 40", "40 to 50", "50 to 60", "60+"];
const PHONE_TYPES = ["iPhone", "Android"];
const HOME_FOOD_OPTIONS = ["Most meals", "About half", "Rarely"];
const AVAILABILITY_OPTIONS = ["Yes", "Not sure"];

const FUNNEL_EVENTS = ["join_page_viewed", "join_form_started"] as const;

// Anonymous /join funnel counter: page views, form started (first field
// touched), submitted — overall and per src. No personal data and no new
// cookies — just the existing tester-less events table (events.testerId is
// nullable), aggregated per day in A9.
export async function logJoinFunnelEvent(name: (typeof FUNNEL_EVENTS)[number], src?: string) {
  if (!FUNNEL_EVENTS.includes(name)) return;
  await logEvent(null, name, src ? { src } : undefined);
}

export async function joinAction(formData: FormData) {
  const firstName = String(formData.get("firstName") || "").trim();
  const whatsappNumber = String(formData.get("whatsappNumber") || "").trim();
  const city = String(formData.get("city") || "").trim() || undefined;
  const ageBand = String(formData.get("ageBand") || "").trim();
  const phoneType = String(formData.get("phoneType") || "").trim();
  const homeFood = String(formData.get("homeFood") || "").trim() || undefined;
  const availability = String(formData.get("availability") || "").trim() || undefined;
  const howHeard = String(formData.get("howHeard") || "").trim() || undefined;
  const referredBy = String(formData.get("referredBy") || "").trim() || undefined;
  const src = parseSrc(String(formData.get("src") || ""));
  const contactConsent = formData.get("contactConsent") === "1";

  if (!firstName) return { error: "Please enter your first name." };
  if (!WHATSAPP_PATTERN.test(whatsappNumber)) {
    return { error: "Enter a valid 10-digit Indian mobile number." };
  }
  if (!AGE_BANDS.includes(ageBand)) return { error: "Please choose your age band." };
  if (!PHONE_TYPES.includes(phoneType)) return { error: "Please choose your phone type." };
  if (homeFood && !HOME_FOOD_OPTIONS.includes(homeFood)) {
    return { error: "Please answer how often you eat home-cooked food." };
  }
  if (availability && !AVAILABILITY_OPTIONS.includes(availability)) {
    return { error: "Please say whether you can log meals for 7 days in December." };
  }
  if (!contactConsent) return { error: "Please agree to be contacted on WhatsApp to continue." };

  const today = todayIST();
  if (today > latestStartDate()) {
    return { error: "Sign-ups have closed for ThaliLens Alpha this round. Thanks for your interest!" };
  }

  const all = await listTesters();
  const signupCount = all.filter((t) => t.code.startsWith("J")).length;
  if (signupCount >= MAX_SIGNUPS) {
    return { error: "Sign-ups have closed for ThaliLens Alpha this round. Thanks for your interest!" };
  }

  const code = await nextSignupCode();
  const tester = await createTester(code, firstName, ageBand);
  await createSignup(tester.id, {
    firstName,
    whatsappNumber,
    city,
    phoneType,
    homeFood,
    availability,
    howHeard,
    referredBy,
    src,
    contactConsent,
  });
  await logEvent(null, "join_submitted", src ? { src } : undefined);
  redirect(`/join/done?token=${tester.token}`);
}

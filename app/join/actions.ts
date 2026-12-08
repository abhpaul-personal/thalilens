"use server";

import { redirect } from "next/navigation";
import { createTester, nextSignupCode, listTesters, createSignup } from "@/lib/data";
import { todayIST, latestStartDate } from "@/lib/date";

const MAX_SIGNUPS = 40;
const WHATSAPP_PATTERN = /^[6-9]\d{9}$/;
const AGE_BANDS = ["18 to 30", "30 to 40", "40 to 50", "50 to 60", "60+"];
const PHONE_TYPES = ["iPhone", "Android"];
const HOME_FOOD_OPTIONS = ["Most meals", "About half", "Rarely"];
const AVAILABILITY_OPTIONS = ["Yes", "Not sure"];

export async function joinAction(formData: FormData) {
  const firstName = String(formData.get("firstName") || "").trim();
  const whatsappNumber = String(formData.get("whatsappNumber") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const ageBand = String(formData.get("ageBand") || "").trim();
  const phoneType = String(formData.get("phoneType") || "").trim();
  const homeFood = String(formData.get("homeFood") || "").trim();
  const availability = String(formData.get("availability") || "").trim();
  const howHeard = String(formData.get("howHeard") || "").trim() || undefined;
  const referredBy = String(formData.get("referredBy") || "").trim() || undefined;
  const contactConsent = formData.get("contactConsent") === "1";

  if (!firstName) return { error: "Please enter your first name." };
  if (!WHATSAPP_PATTERN.test(whatsappNumber)) {
    return { error: "Enter a valid 10-digit Indian mobile number." };
  }
  if (!city) return { error: "Please enter your city." };
  if (!AGE_BANDS.includes(ageBand)) return { error: "Please choose your age band." };
  if (!PHONE_TYPES.includes(phoneType)) return { error: "Please choose your phone type." };
  if (!HOME_FOOD_OPTIONS.includes(homeFood)) {
    return { error: "Please answer how often you eat home-cooked food." };
  }
  if (!AVAILABILITY_OPTIONS.includes(availability)) {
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
    ageBand,
    whatsappNumber,
    city,
    phoneType,
    homeFood,
    availability,
    howHeard,
    referredBy,
    contactConsent,
  });
  redirect(`/join/done?token=${tester.token}`);
}

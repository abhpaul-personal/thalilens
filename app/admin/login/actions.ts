"use server";

import { redirect } from "next/navigation";
import { checkAdminPassword, setAdminSession } from "@/lib/auth";

export async function adminLogin(formData: FormData) {
  const password = String(formData.get("password") || "");
  if (!checkAdminPassword(password)) {
    redirect("/admin/login?error=1");
  }
  await setAdminSession();
  redirect("/admin");
}

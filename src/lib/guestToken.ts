"use client";

const GUEST_TOKEN_KEY = "dyna_guest_token_v1";
const GUEST_NAME_KEY = "dyna_guest_name_v1";

export function getOrCreateGuestToken(): string {
  if (typeof window === "undefined") return "";
  let token = window.localStorage.getItem(GUEST_TOKEN_KEY);
  if (!token) {
    token =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(GUEST_TOKEN_KEY, token);
  }
  return token;
}

export function getSavedGuestName(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(GUEST_NAME_KEY) ?? "";
}

export function saveGuestName(name: string): void {
  if (typeof window === "undefined") return;
  const trimmed = name.trim();
  if (trimmed) {
    window.localStorage.setItem(GUEST_NAME_KEY, trimmed);
  }
}

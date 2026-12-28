"use client";

import { useSyncExternalStore } from "react";

export const VOICE_LANGUAGES = [
  ["en-IN", "English (India)"],
  ["en-US", "English (US)"],
  ["hi-IN", "Hindi"],
  ["te-IN", "Telugu"],
  ["ta-IN", "Tamil"],
  ["kn-IN", "Kannada"],
  ["ml-IN", "Malayalam"],
  ["mr-IN", "Marathi"],
  ["bn-IN", "Bengali"],
  ["gu-IN", "Gujarati"],
] as const;

const KEY = "kaamdiary.voiceLanguage";
const DEFAULT = "en-IN";
const listeners = new Set<() => void>();

export function getVoiceLanguage(): string {
  try {
    return localStorage.getItem(KEY) ?? DEFAULT;
  } catch {
    return DEFAULT;
  }
}

export function setVoiceLanguage(value: string) {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Storage is blocked: the default language stays.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useVoiceLanguage = () => useSyncExternalStore(subscribe, getVoiceLanguage, () => DEFAULT);

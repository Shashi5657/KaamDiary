"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getVoiceLanguage } from "./voice-language";

// TypeScript does not ship types for the Web Speech API, so describe the parts used here.
type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<SpeechResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

const ERRORS: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it from the icon in the address bar, then try again.",
  "service-not-allowed": "This browser has voice typing turned off. Try Chrome or Edge.",
  "audio-capture": "No microphone was found.",
  "no-speech": "I didn't hear anything. Tap the mic and try again.",
  network: "The voice service can't be reached. Check your internet, or try Chrome or Edge.",
  "language-not-supported": "This browser can't type in the chosen voice language.",
};

const UNSUPPORTED = "This browser has no voice typing. Use Chrome, Edge or Safari.";

// Only one box may listen at a time.
let stopCurrent: (() => void) | null = null;

/** Speech to text. `onText` gets each finished phrase; `interim` is the part still being heard. */
export function useVoice(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const active = useRef<Recognition | null>(null);
  const stopMine = useRef<() => void>(() => {});
  const interimRef = useRef("");
  const onTextRef = useRef(onText);
  useEffect(() => {
    onTextRef.current = onText;
  });

  const showInterim = (text: string) => {
    interimRef.current = text;
    setInterim(text);
  };

  /** Drops the connection at once and forgets anything still being heard. */
  const cancel = useCallback(() => {
    const recognition = active.current;
    active.current = null;
    if (recognition) {
      recognition.onresult = recognition.onerror = recognition.onend = null;
      recognition.abort();
    }
    showInterim("");
    setListening(false);
  }, []);

  const start = useCallback(() => {
    setError("");
    const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return setError(UNSUPPORTED);
    if (!window.isSecureContext) return setError("Voice typing needs https or localhost.");

    stopCurrent?.();
    const recognition = new Ctor();
    recognition.lang = getVoiceLanguage();
    recognition.interimResults = true;
    // Chrome on Android repeats words in continuous mode, so there it stops after each phrase.
    recognition.continuous = !/android/i.test(navigator.userAgent);

    let failed = false;
    let stopping = false;
    let heardSomething = false;
    let startedAt = Date.now();

    recognition.onresult = (event) => {
      heardSomething = true;
      let heard = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          const phrase = result[0].transcript.trim();
          if (phrase) onTextRef.current(phrase);
        } else heard += result[0].transcript;
      }
      showInterim(heard.trim());
    };
    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      failed = true;
      if (event.error === "no-speech" && heardSomething) return; // just a pause: stop quietly
      setError(ERRORS[event.error] ?? "Voice typing stopped. Tap the mic to try again.");
    };
    recognition.onend = () => {
      // The browser ends long sessions by itself. Carry on until the person taps stop.
      if (recognition.continuous && !failed && !stopping && Date.now() - startedAt > 1000) {
        startedAt = Date.now();
        try {
          return recognition.start();
        } catch {
          // fall through and show it as stopped
        }
      }
      if (active.current === recognition) active.current = null;
      if (stopCurrent === stop) stopCurrent = null;
      // Keep words that were heard but never marked as final.
      if (interimRef.current) onTextRef.current(interimRef.current);
      showInterim("");
      setListening(false);
    };

    function stop() {
      stopping = true;
      recognition.stop();
    }

    try {
      recognition.start();
    } catch {
      return setError("Voice typing could not start. Please try again.");
    }
    active.current = recognition;
    stopMine.current = stopCurrent = stop;
    setListening(true);
  }, []);

  const toggle = useCallback(() => {
    if (active.current) stopMine.current();
    else start();
  }, [start]);

  /** Ends listening now and returns the words that were still being heard. */
  const flush = useCallback(() => {
    const rest = interimRef.current;
    cancel();
    setError("");
    return rest;
  }, [cancel]);

  useEffect(() => cancel, [cancel]);

  // Some browsers say they are listening but never hear anything, so give a hint after a while.
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    if (!listening || interim) return;
    const timer = setTimeout(() => setQuiet(true), 10_000);
    return () => {
      clearTimeout(timer);
      setQuiet(false);
    };
  }, [listening, interim]);

  return { listening, interim, quiet, error, toggle, flush };
}

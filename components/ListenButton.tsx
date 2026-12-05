"use client";

import { useEffect, useRef, useState } from "react";
import { SpeakerHigh } from "@phosphor-icons/react/dist/csr/SpeakerHigh";
import { Stop } from "@phosphor-icons/react/dist/csr/Stop";
import { CircleNotch } from "@phosphor-icons/react/dist/csr/CircleNotch";
import { SERVER_TTS_LANGS } from "@/lib/tts/langs";

/**
 * "Listen" for any learner text.
 * - Hausa, Yorùbá, Igbo: the YarnGPT voice via /api/tts (generated once, then replayed from storage).
 * - English: the device's own voice when it has one (free), otherwise YarnGPT.
 * - Other languages (e.g. siSwati): the device's voice if it has one; otherwise the button hides.
 * If the server voice isn't set up (no YARNGPT_API_KEY), it quietly falls back to the device voice.
 */
let serverVoiceOff = false; // set when the server says it isn't configured; shared by every button on the page
const urlCache = new Map<string, string>(); // `${lang}\n${text}` → signed audio URL (valid ~1h)
let configCheck: Promise<boolean> | null = null; // one GET /api/tts per page load
function serverConfigured(): Promise<boolean> {
  configCheck ??= fetch("/api/tts")
    .then((r) => (r.ok ? r.json() : { configured: false }))
    .then((d: { configured?: boolean }) => Boolean(d.configured))
    .catch(() => false);
  return configCheck;
}

function deviceVoice(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  return window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase())) ?? null;
}

export function ListenButton({
  text,
  lang,
  label = "Listen",
  onPlayingChange,
  className = "btn-text -ml-3 mt-1 min-h-9",
}: {
  text: string;
  lang: string | null | undefined;
  label?: string;
  onPlayingChange?: (playing: boolean) => void;
  className?: string;
}) {
  const code = (lang ?? "en").toLowerCase().slice(0, 2);
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const [serverOk, setServerOk] = useState(() => SERVER_TTS_LANGS.includes(code) && !serverVoiceOff);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const update = () => setVoice(deviceVoice(code));
    update();
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", update);
  }, [code]);

  useEffect(() => {
    if (!SERVER_TTS_LANGS.includes(code) || serverVoiceOff) return;
    let live = true;
    serverConfigured().then((ok) => {
      if (!ok) serverVoiceOff = true;
      if (live) setServerOk(ok);
    });
    return () => {
      live = false;
    };
  }, [code]);

  useEffect(
    () => () => {
      audioRef.current?.pause();
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    [],
  );

  const set = (s: "idle" | "loading" | "playing") => {
    setState(s);
    onPlayingChange?.(s === "playing");
  };

  const speakWithDevice = (v: SpeechSynthesisVoice) => {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v;
    u.lang = v.lang;
    u.rate = 0.92;
    u.pitch = 1.1;
    u.onstart = () => set("playing");
    u.onend = () => set("idle");
    u.onerror = () => set("idle");
    window.speechSynthesis.speak(u);
  };

  const playUrl = async (url: string) => {
    audioRef.current?.pause();
    const a = new Audio(url);
    audioRef.current = a;
    a.onplaying = () => set("playing");
    a.onended = () => set("idle");
    a.onerror = () => set("idle");
    await a.play();
  };

  const stop = () => {
    audioRef.current?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    set("idle");
  };

  const listen = async () => {
    if (state !== "idle") return stop();
    // English: the device voice is free and instant when it exists.
    if (voice && (code === "en" || !serverOk)) return speakWithDevice(voice);
    if (!serverOk) return;
    const key = `${code}\n${text}`;
    try {
      set("loading");
      let url = urlCache.get(key);
      if (!url) {
        const res = await fetch("/api/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, lang: code }) });
        if (res.headers.get("content-type")?.startsWith("audio/")) {
          url = URL.createObjectURL(await res.blob());
        } else {
          const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
          if (data.error === "not_configured" || data.error === "unsupported_language") {
            serverVoiceOff = data.error === "not_configured" ? true : serverVoiceOff;
            setServerOk(false);
            if (voice) return speakWithDevice(voice);
            return set("idle");
          }
          if (!res.ok || !data.url) throw new Error(data.error ?? "tts");
          url = data.url;
        }
        urlCache.set(key, url);
      }
      await playUrl(url);
    } catch {
      if (voice) speakWithDevice(voice);
      else set("idle");
    }
  };

  if (!serverOk && !voice) return null;
  return (
    <button type="button" onClick={listen} className={className} aria-label={state === "playing" ? `Stop: ${label}` : label} aria-busy={state === "loading"}>
      {state === "loading" ? (
        <CircleNotch size={18} weight="bold" className="animate-spin" aria-hidden />
      ) : state === "playing" ? (
        <Stop size={18} weight="fill" aria-hidden />
      ) : (
        <SpeakerHigh size={18} weight="fill" aria-hidden />
      )}
      {label}
    </button>
  );
}

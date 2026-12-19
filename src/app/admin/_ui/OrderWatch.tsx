"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

function beep() {
  const audio = new AudioContext();
  const gain = audio.createGain();
  gain.gain.value = 0.15;
  gain.connect(audio.destination);
  for (const [i, pitch] of [880, 1175].entries()) {
    const tone = audio.createOscillator();
    tone.frequency.value = pitch;
    tone.connect(gain);
    tone.start(audio.currentTime + i * 0.2);
    tone.stop(audio.currentTime + i * 0.2 + 0.18);
  }
  setTimeout(() => audio.close(), 1000);
}

/** On every dashboard page: refreshes it, and rings when an order newer than the last one seen arrives. */
export function OrderWatch({ latest }: { latest: number }) {
  const router = useRouter();
  const seen = useRef(latest);
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 30_000);
    return () => clearInterval(t);
  }, [router]);
  useEffect(() => {
    if (latest <= seen.current) return;
    seen.current = latest;
    beep();
  }, [latest]);
  return null;
}

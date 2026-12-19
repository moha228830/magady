"use client";

import { BASE } from "@/lib/base-path";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { pushOffAction, pushOnAction } from "./actions";
import s from "./admin.module.css";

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
export function OrderWatch({ latest, pending }: { latest: number; pending: number }) {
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
  return pending > 0 ? <span className={s.dot} aria-label={`${pending} طلب بانتظار التأكيد`}>{pending}</span> : null;
}

type PushState = "checking" | "unsupported" | "blocked" | "off" | "on" | "busy" | "failed";
const SCOPE = `${BASE}/admin/`;

/** Alerts that arrive even when the dashboard is closed. Each phone or computer turns them on for itself. */
export function PushToggle({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<PushState>("checking");
  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setState("unsupported");
      if (Notification.permission === "denied") return setState("blocked");
      const reg = await navigator.serviceWorker.getRegistration(SCOPE);
      setState((await reg?.pushManager.getSubscription()) ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  const turnOn = async () => {
    setState("busy");
    try {
      if ((await Notification.requestPermission()) !== "granted") return setState("blocked");
      await navigator.serviceWorker.register(`${SCOPE}sw.js`, { scope: SCOPE });
      const reg = await navigator.serviceWorker.getRegistration(SCOPE);
      const sub = await reg!.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
      setState((await pushOnAction(JSON.stringify(sub))) ? "on" : "failed");
    } catch {
      setState("failed");
    }
  };
  const turnOff = async () => {
    setState("busy");
    try {
      const reg = await navigator.serviceWorker.getRegistration(SCOPE);
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await pushOffAction(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } catch {
      setState("failed");
    }
  };

  if (state === "unsupported")
    return <p className={s.hint}>المتصفح ده ما بيدعمش التنبيهات. على الآيفون: أضف لوحة التحكم للشاشة الرئيسية وافتحها من هناك.</p>;
  if (state === "blocked") return <p className={s.error}>التنبيهات ممنوعة لهذا الموقع. اسمح بيها من إعدادات المتصفح وحدّث الصفحة.</p>;
  return (
    <div className={s.stack}>
      {state === "on" && <p className={s.ok}>التنبيهات شغالة على الجهاز ده.</p>}
      {state === "failed" && <p className={s.error} role="alert">ما قدرناش نشغّل التنبيهات. جرّب تاني أو من متصفح Chrome.</p>}
      <button className={state === "on" ? s.small : s.primary} disabled={state === "busy" || state === "checking"} onClick={state === "on" ? turnOff : turnOn}>
        {state === "on" ? "إيقاف التنبيهات" : "تشغيل التنبيهات على الجهاز ده"}
      </button>
    </div>
  );
}

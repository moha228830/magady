"use client";

import { useEffect, useState } from "react";
import { BASE } from "@/lib/base-path";
import { Button, Hint, Message } from "../../_ui/kit";
import { pushOffAction, pushOnAction } from "./actions";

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
    return <Hint>هذا المتصفح لا يدعم التنبيهات. على الآيفون: أضف لوحة التحكم إلى الشاشة الرئيسية وافتحها من هناك.</Hint>;
  if (state === "blocked") return <Message tone="bad">التنبيهات ممنوعة لهذا الموقع. اسمح بها من إعدادات المتصفح ثم حدّث الصفحة.</Message>;
  const on = state === "on";
  return (
    <>
      {on && <Message tone="good">التنبيهات تعمل على هذا الجهاز.</Message>}
      {state === "failed" && <Message tone="bad">تعذّر تشغيل التنبيهات. حاول مرة أخرى أو من متصفح Chrome.</Message>}
      <Button look={on ? "plain" : "primary"} disabled={state === "busy" || state === "checking"} onClick={on ? turnOff : turnOn}>
        {on ? "إيقاف التنبيهات" : "تشغيل التنبيهات على هذا الجهاز"}
      </Button>
    </>
  );
}

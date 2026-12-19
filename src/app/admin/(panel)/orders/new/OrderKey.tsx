"use client";

import { useState } from "react";

/** One key per opened form: sending it twice makes one order. The page refreshes itself, so the first key is kept. */
export function OrderKey({ fresh }: { fresh: string }) {
  const [key] = useState(fresh);
  return <input type="hidden" name="key" value={key} />;
}

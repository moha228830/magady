"use client";

import { Button } from "../../../../_ui/kit";

export const PrintButton = () => (
  <Button look="primary" noPrint onClick={() => window.print()}>
    طباعة
  </Button>
);

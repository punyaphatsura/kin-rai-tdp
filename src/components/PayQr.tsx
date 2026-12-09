"use client";

import { useEffect, useState } from "react";
import { promptPayPayload } from "@/lib/promptpay";

/** PromptPay QR for a fixed amount, drawn as SVG in the browser, with a PromptPay mark in the middle. */
export default function PayQr({ id, satang, label }: { id: string; satang: number; label: string }) {
  const [svg, setSvg] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const { toString } = await import("qrcode"); // loaded only when a QR is opened
        const out = await toString(promptPayPayload(id, satang), {
          type: "svg",
          errorCorrectionLevel: "H", // 30% recovery, so the centre mark doesn't stop it scanning
          margin: 2,
          color: { dark: "#2a0d0d", light: "#ffffff" },
        });
        if (live) setSvg(out);
      } catch {
        if (live) setFailed(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [id, satang]);

  if (failed) return null;
  return (
    <div className="qr" role="img" aria-label={label}>
      {/* svg comes from the qrcode library, built from our own payload: no user markup reaches it */}
      <div className="qr-code" dangerouslySetInnerHTML={{ __html: svg }} />
      {svg && (
        <span className="qr-mark" aria-hidden="true">
          <b>Prompt</b>
          <b>Pay</b>
        </span>
      )}
    </div>
  );
}

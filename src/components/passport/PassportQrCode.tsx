"use client";

import { SITE_URL } from "@/lib/site";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function PassportQrCode({ passportId }: { passportId: string }) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    const targetUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/passport/${passportId}`
        : `${SITE_URL}/passport/${passportId}`;

    QRCode.toDataURL(targetUrl, {
      width: 160,
      margin: 1,
      color: {
        dark: "#161819",
        light: "#F4F4F0",
      },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(""));
  }, [passportId]);

  if (!dataUrl) {
    return (
      <div className="rounded-card h-32 w-32 border border-line bg-panel flex items-center justify-center mono-label text-muted">
        QR
      </div>
    );
  }

  return (
    <div className="rounded-card inline-flex flex-col items-center gap-2 border border-line bg-invert p-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={dataUrl}
        alt={`QR code for Bike Passport ${passportId}`}
        className="h-28 w-28"
      />
      <span className="font-mono text-[10px] tracking-widest text-on-fill">{passportId}</span>
    </div>
  );
}

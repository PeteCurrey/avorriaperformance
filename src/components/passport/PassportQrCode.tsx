"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function PassportQrCode({ passportId }: { passportId: string }) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    const targetUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/passport/${passportId}`
        : `https://avorria.co.uk/passport/${passportId}`;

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
      <div className="h-32 w-32 border border-[#3A3E40] bg-[#161819] flex items-center justify-center mono-label text-[#A7AAA5]">
        QR
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center gap-2 border border-[#3A3E40] bg-[#F4F4F0] p-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={dataUrl}
        alt={`QR code for Bike Passport ${passportId}`}
        className="h-28 w-28"
      />
      <span className="font-mono text-[10px] tracking-widest text-[#161819]">{passportId}</span>
    </div>
  );
}

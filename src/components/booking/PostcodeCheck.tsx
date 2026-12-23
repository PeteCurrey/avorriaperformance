"use client";

import Link from "next/link";
import { useState } from "react";
import { lookupPostcodeArea, type PostcodeLookupResult } from "@/lib/booking-calculator";
import { CALL_OUT_NOTE, formatGBP } from "@/data/services";

export function PostcodeCheck() {
  const [postcode, setPostcode] = useState("");
  const isUkPostcode = /^[A-Z]{1,2}\d[A-Z\d]?(\s*\d[A-Z]{2})?$/i.test(postcode.trim());
  const [result, setResult] = useState<PostcodeLookupResult | null>(null);

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setResult(lookupPostcodeArea(postcode));
        }}
      >
        <label htmlFor="check-postcode" className="mono-label block">
          Do we cover you?
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="check-postcode"
            name="postcode"
            autoComplete="postal-code"
            required
            value={postcode}
            onChange={(e) => {
              setPostcode(e.target.value);
              setResult(null);
            }}
            placeholder="S10 3AB"
            className="field max-w-44 uppercase placeholder:normal-case"
          />
          <button type="submit" className="btn btn-primary whitespace-nowrap">
            Check postcode
          </button>
        </div>
      </form>
      <div aria-live="polite" className="mt-3 min-h-6 text-[15px]">
        {result?.area && (
          <p>
            Yes, we cover {result.area.name}.{" "}
            {result.travelFeePence === 0
              ? "There's no travel charge."
              : `Travel is ${formatGBP(result.travelFeePence)}.`}{" "}
            {CALL_OUT_NOTE}{" "}
            <Link href={`/book?postcode=${encodeURIComponent(postcode.trim())}`} className="font-semibold underline underline-offset-4">
              Choose a date
            </Link>
          </p>
        )}
        {result && !result.area && !isUkPostcode && (
          <p>That doesn't look like a UK postcode. Try the full one, like S10 3AB.</p>
        )}
        {result && !result.area && isUkPostcode && (
          <p>
            We're not in your area yet.{" "}
            <Link href="/areas" className="font-semibold underline underline-offset-4">
              See where we go
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

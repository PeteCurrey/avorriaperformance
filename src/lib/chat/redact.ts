/** Takes out email addresses, phone numbers and card-like numbers before text is stored or sent to AI. */
export function redact(text: string): string {
  return text
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[email removed]")
    .replace(/\+?\d(?:[\s().-]*\d){8,}/g, "[number removed]");
}

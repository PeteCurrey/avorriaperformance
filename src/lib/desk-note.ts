/** Carries a workshop-desk brief into the booking form without putting it in the URL. */
const KEY = "avorria-desk-note";

export function saveDeskNote(note: string) {
  try {
    sessionStorage.setItem(KEY, note);
  } catch {
    // Storage blocked: the rider can still describe the fault on the booking form.
  }
}

export function takeDeskNote(): string {
  try {
    const note = sessionStorage.getItem(KEY) ?? "";
    sessionStorage.removeItem(KEY);
    return note;
  } catch {
    return "";
  }
}

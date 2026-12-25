/** Something Morgan has prepared. Nothing is saved or sent until a person presses the button. */
export interface Proposal {
  kind: string;
  title: string;
  rows: Array<[string, string]>;
  button: string;
  data: Record<string, unknown>;
  /** The words of an email or note, which can be changed on the card. */
  editable?: string;
}

export interface OfficeReply {
  text: string;
  cards: Proposal[];
  source: "ai" | "built-in";
}

export interface OfficeMessage {
  role: "user" | "assistant";
  text: string;
}

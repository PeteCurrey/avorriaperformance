"use client";

import { useEffect, useState } from "react";

/** The invite code sits after the # so it's never sent in a web address or written to a server log. */
export function TokenFromHash() {
  const [token, setToken] = useState("");
  useEffect(() => setToken(location.hash.slice(1)), []);
  return <input type="hidden" name="token" value={token} />;
}

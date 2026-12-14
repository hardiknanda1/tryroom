import { randomBytes } from "node:crypto";

/** Short, URL-safe, sortable-enough ids. */
export function newId(prefix = "") {
  const t = Date.now().toString(36);
  const r = randomBytes(8).toString("base64url");
  return `${prefix}${t}${r}`;
}

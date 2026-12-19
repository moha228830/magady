/**
 * Descriptions and store pages are written as plain text: "## " starts a heading, "- " a list item, a new line a new
 * paragraph. Only this file turns that text into HTML, so nobody can put a script into a store page.
 */
const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c]);

export function textToHtml(text: string): string {
  const out: string[] = [];
  let inList = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const item = line.match(/^[-•]\s+(.+)$/)?.[1];
    if (!!item !== inList) out.push(item ? "<ul>" : "</ul>");
    inList = !!item;
    const heading = line.match(/^#+\s+(.+)$/)?.[1];
    if (item) out.push(`<li>${escape(item)}</li>`);
    else if (heading) out.push(`<h2>${escape(heading)}</h2>`);
    else out.push(`<p>${escape(line)}</p>`);
  }
  if (inList) out.push("</ul>");
  return out.join("");
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, name: string) => {
    if (name[0] !== "#") return ENTITIES[name.toLowerCase()] ?? all;
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });

/** An exported description as text to edit. Pictures are dropped and tables become lines. */
export function htmlToText(html: string): string {
  const text = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<h[1-6]\b[^>]*>/gi, "\n## ")
    .replace(/<li\b[^>]*>/gi, "\n- ")
    .replace(/<\/t[dh]>/gi, " ")
    .replace(/<\/?(br|h[1-6]|li|tr|p|div|ul|ol|table)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "");
  return decode(text)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .replace(/^(##|-)\n(?!##|-)/gm, "$1 ") // a mark whose words sat in an inner paragraph
    .replace(/^(##|-)$\n?/gm, "")
    .trim();
}

/** True when editing as text would lose something the customer sees now. */
export const hasRichParts = (html: string) => /<(img|table|iframe|video)\b/i.test(html);

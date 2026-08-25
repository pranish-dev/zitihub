import sanitizeHtml from "sanitize-html";
import { marked } from "marked";

marked.setOptions({ gfm: true, breaks: true });

/**
 * Converts maintainer-provided markdown to sanitized HTML.
 * All user HTML/scripts are stripped — never trust user-submitted markup.
 */
export function renderMarkdown(markdown: string | null | undefined): string {
  if (!markdown) return "";
  const rawHtml = marked.parse(markdown, { async: false }) as string;
  return sanitizeHtml(rawHtml, {
    allowedTags: [
      "h1", "h2", "h3", "h4", "h5", "h6",
      "p", "a", "ul", "ol", "li", "blockquote", "pre", "code",
      "strong", "em", "del", "hr", "br", "img", "table", "thead",
      "tbody", "tr", "th", "td",
    ],
    allowedAttributes: {
      a: ["href", "title", "rel", "target"],
      img: ["src", "alt", "title", "width", "height"],
      code: ["class"],
      span: ["class"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, rel: "noopener noreferrer nofollow" },
      }),
    },
  });
}

/** Plain-text escape for user strings rendered outside markdown contexts. */
export function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Article sanitiser (spec §10.3): allow-list of article tags only; scripts,
// frames, forms and event-handler attributes never survive; links are http(s)
// only, opened in a new tab with rel=nofollow; images load lazily without a
// referrer (avoids publisher hotlink checks).
import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  "p", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "a", "strong", "em",
  "figure", "figcaption", "img", "table", "br", "hr",
];

const UNSAFE_HREF = /<a\s[^>]*href\s*=\s*["']\s*(?!https?:\/\/)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;

export function sanitizeArticleHtml(html: string): string {
  // unwrap <a> tags whose href is not http(s): the text survives, the link
  // does not (sanitize-html would only strip the attribute, leaving a bare <a>).
  const pre = html.replace(UNSAFE_HREF, "$1");

  return sanitizeHtml(pre, {
    allowedTags: ALLOWED_TAGS,
    // script/style text must go with the tag, not remain as text
    nonTextTags: ["script", "style", "textarea", "option", "noscript"],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "loading", "decoding", "referrerpolicy"],
    },
    allowedSchemes: ["http", "https"],
    allowedSchemesAppliedToAttributes: ["href", "src"],
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          target: "_blank",
          rel: "nofollow noopener noreferrer",
        },
      }),
      img: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          loading: "lazy",
          decoding: "async",
          referrerpolicy: "no-referrer",
        },
      }),
    },
    exclusiveFilter: (frame) =>
      frame.tag === "img" && !/^https?:\/\//i.test(frame.attribs.src ?? ""),
  });
}

import { describe, expect, it } from "vitest";
import { sanitizeArticleHtml } from "../src/lib/sanitize";

describe("sanitizeArticleHtml", () => {
  it("removes scripts, iframes, styles and their contents", () => {
    const out = sanitizeArticleHtml(
      '<p>আগে</p><script>alert("x")</script><iframe src="https://evil.example"></iframe><style>.a{}</style><p>পরে</p>',
    );
    expect(out).toContain("আগে");
    expect(out).toContain("পরে");
    expect(out).not.toContain("alert");
    expect(out).not.toContain("<script");
    expect(out).not.toContain("<iframe");
    expect(out).not.toContain("<style");
  });

  it("strips every on* and style attribute", () => {
    const out = sanitizeArticleHtml(
      '<p onclick="alert(1)" style="color:red" onmouseover="x()">লেখা</p>',
    );
    expect(out).not.toContain("onclick");
    expect(out).not.toContain("onmouseover");
    expect(out).not.toContain("style=");
    expect(out).toContain("লেখা");
  });

  it("removes form controls, embeds and noscript blocks", () => {
    const out = sanitizeArticleHtml(
      '<form action="https://x"><input value="y"><button>go</button></form><object></object><embed><noscript>ns</noscript><p>ok</p>',
    );
    expect(out).not.toContain("<form");
    expect(out).not.toContain("<input");
    expect(out).not.toContain("<button");
    expect(out).not.toContain("<object");
    expect(out).not.toContain("<embed");
    expect(out).not.toContain("ns");
    expect(out).toContain("ok");
  });

  it("keeps only the article allow-list of tags", () => {
    const html =
      "<blockquote>উদ্ধৃতি</blockquote><h2>শিরোনাম</h2><ul><li>তালিকা</li></ul><strong>জোর</strong><em>ইটালিক</em><table><tr><td>ঘর</td></tr></table><hr><br><figure><img src='https://img.example/a.jpg'><figcaption>ছবি</figcaption></figure>";
    const out = sanitizeArticleHtml(html);
    // spec allow-list has table but not tr/td — their text survives
    for (const tag of [
      "blockquote", "h2", "ul", "li", "strong", "em", "table",
      "hr", "br", "figure", "img", "figcaption",
    ]) {
      expect(out, tag).toContain(`<${tag}`);
    }
    expect(out).toContain("ঘর");
    expect(out).not.toContain("<div");
    expect(out).not.toContain("<tr");
  });

  it("keeps http(s) links with rel/target and unwraps non-http links to text", () => {
    const out = sanitizeArticleHtml(
      '<p><a href="https://ok.example/a">ভালো</a> <a href="javascript:alert(1)">খারাপ</a></p>',
    );
    expect(out).toContain('href="https://ok.example/a"');
    expect(out).toContain('rel="nofollow noopener noreferrer"');
    expect(out).toContain('target="_blank"');
    expect(out).not.toContain("javascript:");
    expect(out).toContain("খারাপ"); // text survives, link does not
    expect((out.match(/<a /g) ?? []).length).toBe(1);
  });

  it("forces lazy, referrer-less images and drops non-http images", () => {
    const out = sanitizeArticleHtml(
      '<p><img src="https://img.example/a.jpg" onerror="x()"> <img src="/relative.jpg"> <img src="data:image/png;base64,A"></p>',
    );
    expect((out.match(/<img /g) ?? []).length).toBe(1);
    expect(out).toContain('loading="lazy"');
    expect(out).toContain('decoding="async"');
    expect(out).toContain('referrerpolicy="no-referrer"');
    expect(out).not.toContain("data:image");
    expect(out).not.toContain("/relative.jpg");
  });
});

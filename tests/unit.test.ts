import { describe, it, expect } from "vitest";
import { slugify, formatNumber, truncate, formatDate } from "@/lib/utils";
import { renderMarkdown } from "@/lib/sanitize";
import { rateLimit } from "@/lib/rate-limit";
import { validateImageUpload, ALLOWED_IMAGE_MIME } from "@/lib/storage";
import {
  romBaseSchema,
  downloadLinkSchema,
  reportSchema,
  knownIssueSchema,
} from "@/schemas/rom";
import { sha256 } from "@/lib/hash";

describe("slugify", () => {
  it("creates clean slugs", () => {
    expect(slugify("LineageOS 22 Demo")).toBe("lineageos-22-demo");
    expect(slugify("  crDroid -- v11!  ")).toBe("crdroid-v11");
    expect(slugify("___")).toBe("");
  });
});

describe("formatNumber / truncate / formatDate", () => {
  it("formats large numbers", () => {
    expect(formatNumber(950)).toBe("950");
    expect(formatNumber(4821)).toBe("4.8k");
    expect(formatNumber(2_500_000)).toBe("2.5M");
  });
  it("truncates long text", () => {
    expect(truncate("short", 10)).toBe("short");
    expect(truncate("x".repeat(50), 20).length).toBeLessThanOrEqual(20);
  });
  it("handles missing dates", () => {
    expect(formatDate(null)).toBe("Not provided");
  });
});

describe("markdown sanitization", () => {
  it("strips script tags and event handlers", () => {
    const html = renderMarkdown('hello <script>alert(1)</script><img src=x onerror="alert(1)">');
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onerror");
  });
  it("strips javascript: URLs", () => {
    const html = renderMarkdown("[click](javascript:alert(1))");
    expect(html).not.toContain("javascript:");
  });
  it("keeps safe markdown structure", () => {
    const html = renderMarkdown("# Title\n\n**bold** and _em_");
    expect(html).toContain("<h1>");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>em</em>");
  });
});

describe("rate limiter", () => {
  it("allows under the limit and blocks over it", () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 3; i++) {
      expect(rateLimit(key, 3, 60_000).ok).toBe(true);
    }
    const blocked = rateLimit(key, 3, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });
});

describe("image upload validation", () => {
  const pngMagic = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  ]);

  function makeFile(buf: Buffer, name: string, type: string): File {
    const file = new File([new Uint8Array(buf)], name, { type });
    Object.defineProperty(file, "size", { value: buf.length });
    return file;
  }

  it("accepts a real PNG by magic bytes regardless of claimed type", async () => {
    const result = await validateImageUpload(
      makeFile(pngMagic, "shot.png", "image/png"),
    );
    expect(result.ok).toBe(true);
  });

  it("rejects executables disguised as images", async () => {
    const exe = Buffer.from("MZ\x90\x00" + "\x00".repeat(100), "binary");
    const result = await validateImageUpload(
      makeFile(exe, "evil.png", "image/png"),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/not a valid/i);
  });

  it("rejects oversized files", async () => {
    const big = Buffer.concat([pngMagic, Buffer.alloc(6 * 1024 * 1024)]);
    const result = await validateImageUpload(makeFile(big, "big.png", "image/png"));
    expect(result.ok).toBe(false);
  });

  it("rejects disallowed extensions", async () => {
    const result = await validateImageUpload(makeFile(pngMagic, "shell.sh", "text/plain"));
    expect(result.ok).toBe(false);
  });

  it("allowlist only contains raster image types", () => {
    expect(ALLOWED_IMAGE_MIME).toEqual(["image/png", "image/jpeg", "image/webp"]);
  });
});

describe("zod schemas", () => {
  const baseDeviceId = "cmt7ik9ou0001jdk0vpf5nh49";

  it("romBaseSchema accepts valid minimal input", () => {
    const parsed = romBaseSchema.safeParse({
      name: "Test ROM",
      shortDescription: "A sufficiently long short description.",
      deviceId: baseDeviceId,
    });
    expect(parsed.success).toBe(true);
  });

  it("romBaseSchema rejects too-short descriptions", () => {
    const parsed = romBaseSchema.safeParse({
      name: "T",
      shortDescription: "nope",
      deviceId: baseDeviceId,
    });
    expect(parsed.success).toBe(false);
  });

  it("downloadLinkSchema enforces hex checksums", () => {
    const good = downloadLinkSchema.safeParse({
      fileName: "rom.zip",
      url: "https://example.com/rom.zip",
      sha256: "a".repeat(64),
      md5: "",
    });
    expect(good.success).toBe(true);

    const bad = downloadLinkSchema.safeParse({
      fileName: "rom.zip",
      url: "https://example.com/rom.zip",
      sha256: "deadbeef",
    });
    expect(bad.success).toBe(false);
  });

  it("reportSchema requires details", () => {
    const parsed = reportSchema.safeParse({
      reason: "BROKEN_DOWNLOAD",
      details: "link is dead",
    });
    expect(parsed.success).toBe(true);

    const bad = reportSchema.safeParse({ reason: "SPAM", details: "hi" });
    expect(bad.success).toBe(false);
  });

  it("knownIssueSchema defaults severity/status", () => {
    const parsed = knownIssueSchema.safeParse({ title: "Camera broken" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.severity).toBe("MEDIUM");
      expect(parsed.data.status).toBe("OPEN");
    }
  });
});

describe("hashing", () => {
  it("sha256 produces stable hex digests", () => {
    expect(sha256("abc")).toHaveLength(64);
    expect(sha256("abc")).toBe(sha256("abc"));
    expect(sha256("abc")).not.toBe(sha256("abd"));
  });
});

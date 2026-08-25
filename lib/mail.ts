import "server-only";

type MailInput = { to: string; subject: string; html: string };

const RESEND_ENDPOINT = "https://api.resend.com/emails";

/**
 * Minimal Resend delivery via plain fetch (no SDK dependency).
 * Returns false when RESEND_API_KEY is missing or the API rejects — callers
 * must degrade gracefully and never leak whether an address exists.
 */
export async function sendMail({ to, subject, html }: MailInput): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[mail] RESEND_API_KEY not set — skipping email delivery.");
    return false;
  }
  const from = process.env.MAIL_FROM ?? "ZitiHub <onboarding@resend.dev>";

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html }),
    });
    if (!res.ok) {
      console.error("[mail] Resend error", res.status, await res.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (e) {
    console.error("[mail] send failed", e);
    return false;
  }
}

export function resetPasswordEmail(name: string, resetUrl: string): {
  subject: string;
  html: string;
} {
  return {
    subject: "Reset your ZitiHub password",
    html: `
<p>Hi ${escapeHtml(name)},</p>
<p>We received a request to reset your ZitiHub password. Click the button
below to choose a new one. The link expires in 1 hour.</p>
<p style="margin:24px 0">
  <a href="${resetUrl}"
     style="display:inline-block;background:#7c3aed;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">
    Reset password
  </a>
</p>
<p style="color:#6b7280;font-size:13px">
  If you didn't request this, you can safely ignore this email — your
  password stays unchanged.
</p>`,
  };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
}

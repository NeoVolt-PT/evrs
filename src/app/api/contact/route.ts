import { NextResponse } from "next/server";
import { Resend } from "resend";
import { checkRateLimit, getClientIp, isJsonRequest, str } from "@/lib/rateLimit";
import { escapeHtml, singleLine } from "@/lib/html";

// Pragmatic shape check (not full RFC 5322): one @, no whitespace, dotted domain.
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;

export async function POST(request: Request) {
  try {
    if (!isJsonRequest(request)) {
      return NextResponse.json({ ok: false, error: "Unsupported content type" }, { status: 415 });
    }

    const ip = getClientIp(request);
    if (!checkRateLimit(ip, "contact-form", 4, 600_000)) {
      return NextResponse.json(
        { ok: false, error: "Too many messages. Please wait a few minutes." },
        { status: 429 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) ?? {};
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
    }

    // Honeypot anti-bot field: if filled by a spam bot, silently succeed without sending email
    if (body.website_url && String(body.website_url).trim() !== "") {
      return NextResponse.json({ ok: true });
    }

    const name = singleLine(str(body.name)).slice(0, 120);
    const email = str(body.email).trim().slice(0, 160);
    const subject = singleLine(str(body.subject) || "Contacto via EVRS (neovolt.app)").slice(0, 200);
    const message = str(body.message).trim().slice(0, 4000);

    if (!name || !email || !message) {
      return NextResponse.json(
        { ok: false, error: "Missing required fields" },
        { status: 400 }
      );
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ ok: false, error: "Invalid email address" }, { status: 400 });
    }

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #10b981;">📩 Nova Mensagem de Contacto — EVRS (neovolt.app)</h2>
        <p><strong>Nome:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Assunto:</strong> ${escapeHtml(subject)}</p>
        <hr style="border-top: 1px solid #e2e8f0;" />
        <h3 style="color: #1e293b;">Mensagem:</h3>
        <pre style="background: #f8fafc; padding: 12px; border-radius: 6px; white-space: pre-wrap; font-family: inherit;">${escapeHtml(message)}</pre>
      </div>
    `;

    let sentViaResend = false;

    // 1. Primary delivery via Resend API if RESEND_API_KEY is configured
    if (process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const res = await resend.emails.send({
          from: "EVRS Contact <onboarding@resend.dev>",
          to: "filmfer@gmail.com",
          replyTo: email,
          subject: `[EVRS Contacto] ${subject} — de ${name}`,
          html: htmlBody,
        });
        if (!res.error) {
          sentViaResend = true;
        } else {
          console.error("[Contact API] Resend rejected message:", res.error.name, res.error.message);
        }
      } catch (resendErr) {
        console.error("[Contact API] Resend error:", resendErr);
      }
    }

    // 2. Fallback / secondary delivery via FormSubmit AJAX endpoint
    if (!sentViaResend) {
      try {
        const formSubmitRes = await fetch("https://formsubmit.co/ajax/filmfer@gmail.com", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Origin: "https://www.neovolt.app",
            Referer: "https://www.neovolt.app/",
          },
          body: JSON.stringify({
            name,
            email,
            _replyto: email,
            _subject: `[EVRS Contacto] ${subject} — de ${name}`,
            message,
            _template: "table",
          }),
          signal: AbortSignal.timeout(10_000),
        });
        if (formSubmitRes.ok) {
          sentViaResend = true;
        } else {
          console.error("[Contact API] FormSubmit fallback HTTP", formSubmitRes.status);
        }
      } catch (fallbackErr) {
        console.error("[Contact API] FormSubmit fallback error:", fallbackErr);
      }
    }

    if (!sentViaResend) {
      return NextResponse.json(
        { ok: false, error: "Message could not be delivered. Please try again later." },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Contact API] Failed to process contact form:", error);
    return NextResponse.json(
      { ok: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

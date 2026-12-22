
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "crypto";
import { Resend } from "resend";
import { z } from "zod";

const RATE_LIMIT = 5;
const RATE_WINDOW_SECONDS = 3600;

const roleOptions = [
  "Founder / Co-founder",
  "Engineering / CTO",
  "Developer / Engineer",
  "Product",
  "Finance / Operations",
  "Other",
] as const;

const spendOptions = [
  "Under $50",
  "$50–$500",
  "$500–$1,000",
  "$1,000–$5,000",
  "$5,000–$20,000",
  "Over $20,000",
  "Not sure",
] as const;

const leadSchema = z.object({
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(200).optional().default(""),
  role: z.enum(roleOptions),
  monthlySpend: z.enum(spendOptions),
});

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error("Supabase server configuration is missing.");
  }

  return createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local-development"
  );
}

function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = leadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Please provide a valid email, role, and monthly AI spend range.",
        },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    const { data: allowed, error: rateLimitError } =
      await supabase.rpc("consume_lead_rate_limit", {
        p_key_hash: hashIp(getClientIp(request)),
        p_limit: RATE_LIMIT,
        p_window_seconds: RATE_WINDOW_SECONDS,
      });

    if (rateLimitError) {
      console.error("Lead rate limit failed:", rateLimitError.message);

      return NextResponse.json(
        { error: "Unable to process your request. Please try again later." },
        { status: 503 }
      );
    }

    if (allowed !== true) {
      return NextResponse.json(
        { error: "Too many submissions. Please try again in one hour." },
        {
          status: 429,
          headers: {
            "Retry-After": String(RATE_WINDOW_SECONDS),
          },
        }
      );
    }

    const email = parsed.data.email.toLowerCase();

    const { error: databaseError } = await supabase
      .from("leads")
      .insert({
        email,
        company: parsed.data.company || null,
        role: parsed.data.role,
        monthly_ai_spend: parsed.data.monthlySpend,
      });

    if (databaseError) {
      console.error("Lead save failed:", databaseError.message);

      return NextResponse.json(
        { error: "Unable to save your details. Please try again." },
        { status: 500 }
      );
    }

    let emailSent = false;

    const resendApiKey = process.env.RESEND_API_KEY;
    const resendFromEmail = process.env.RESEND_FROM_EMAIL;

    if (!resendApiKey || !resendFromEmail) {
      console.error("Resend configuration is missing.");
    } else {
      try {
        const resend = new Resend(resendApiKey);

        const { error: emailError } = await resend.emails.send({
          from: resendFromEmail,
          to: email,
          subject: "Welcome to TokenWise!",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 30px; color: #1f2937;">
              <h2 style="color: #2563eb;">Welcome to TokenWise!</h2>
              <p>Hello,</p>
              <p>Thank you for your interest in TokenWise. We have received your early access request.</p>
              <p>TokenWise helps teams understand and optimize their Large Language Model (LLM) costs.</p>
              <p>We will keep you updated about our progress and early access opportunities.</p>
              <p style="margin-top: 30px;">Best regards,<br /><strong>TokenWise Team</strong></p>
            </div>
          `,
        });

        if (emailError) {
          console.error("Resend email failed:", emailError.message);
        } else {
          emailSent = true;
        }
      } catch (emailError) {
        console.error("Email sending error:", emailError);
      }
    }

    return NextResponse.json(
      {
        success: true,
        emailSent,
        message: emailSent
          ? "Thank you! Your details have been received. A confirmation email has been sent."
          : "Your details have been received. Email confirmation is currently unavailable.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Lead API error:", error);

    return NextResponse.json(
      { error: "Unable to process your request." },
      { status: 500 }
    );
  }
}

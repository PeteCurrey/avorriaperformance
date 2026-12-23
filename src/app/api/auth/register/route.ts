import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ACCOUNTS_CLOSED_MESSAGE, isDemoMode } from "@/lib/runtime-mode";
import { registerCustomerUser } from "@/lib/ecosystem-store";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(request: NextRequest) {
  if (!isDemoMode()) {
    return NextResponse.json({ error: ACCOUNTS_CLOSED_MESSAGE }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const res = await registerCustomerUser(parsed.data);
    if (res.error || !res.user) {
      return NextResponse.json({ error: res.error ?? "Registration failed" }, { status: 409 });
    }

    const token = signSessionToken({
      userId: res.user.id,
      email: res.user.email,
      name: res.user.name,
      role: res.user.role,
    });

    const response = NextResponse.json(
      {
        user: {
          id: res.user.id,
          email: res.user.email,
          name: res.user.name,
          role: res.user.role,
        },
      },
      { status: 201 },
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Unable to register account" }, { status: 500 });
  }
}

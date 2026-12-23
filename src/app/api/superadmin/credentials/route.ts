import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireSuperAdminApi } from "@/lib/superadmin";
import {
  createOrganizationWithCredentials,
  generateOrganizerPassword,
  getOrganizerCredentialsAndAnalytics,
  setOrganizationCredentialPassword,
} from "@/lib/organizer-credentials";

export const dynamic = "force-dynamic";

export async function GET() {
  const authResult = await requireSuperAdminApi();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const data = await getOrganizerCredentialsAndAnalytics();
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function POST(req: Request) {
  const authResult = await requireSuperAdminApi();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const action = String(body.action || "");

  if (action === "create") {
    const result = await createOrganizationWithCredentials({
      college: String(body.college || ""),
      department: String(body.department || "Student Council / Events"),
      position: String(body.position || "Organizer"),
      name: String(body.name || ""),
      email: String(body.email || ""),
      password: typeof body.password === "string" && body.password.trim() ? body.password : undefined,
      address: typeof body.address === "string" ? body.address : undefined,
      website: typeof body.website === "string" ? body.website : undefined,
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    revalidatePath("/superadmin/credentials");
    revalidatePath("/superadmin/organizers");
    revalidatePath("/superadmin/colleges");
    revalidatePath("/colleges");

    const data = await getOrganizerCredentialsAndAnalytics();
    return NextResponse.json({
      ok: true,
      created: {
        userId: result.userId,
        email: result.email,
        password: result.password,
      },
      data,
    });
  }

  if (action === "set_password") {
    const userId = String(body.userId || "").trim();
    const generate = Boolean(body.generate);
    const plainPassword = generate
      ? generateOrganizerPassword(String(body.hint || "org"))
      : String(body.password || "");
    const loginEmail = typeof body.loginEmail === "string" ? body.loginEmail : undefined;

    if (!userId) {
      return NextResponse.json({ error: "userId is required." }, { status: 400 });
    }

    const result = await setOrganizationCredentialPassword({
      userId,
      plainPassword,
      loginEmail,
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    revalidatePath("/superadmin/credentials");
    const data = await getOrganizerCredentialsAndAnalytics();
    return NextResponse.json({
      ok: true,
      updated: {
        userId: result.userId,
        email: result.email,
        password: plainPassword,
      },
      data,
    });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}

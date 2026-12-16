import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { requireAdmin } from "@/lib/auth-guard";
import { getUserDirectory } from "@/lib/admin/userDirectory";

export async function GET(request) {
  try {
    const authorization = await requireAdmin();

    if (!authorization.authorized) {
      return NextResponse.json(
        { success: false, message: "Administrator access required." },
        { status: authorization.status }
      );
    }

    const { searchParams } = new URL(request.url);

    const result = await getUserDirectory({
      search: searchParams.get("search") || "",
      role: searchParams.get("role") || "all",
      status: searchParams.get("status") || "all",
      page: searchParams.get("page") || 1,
      pageSize: 10,
    });

    return NextResponse.json(
      {
        success: true,
        ...result,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    console.error("Admin directory error:", error.message);

    return NextResponse.json(
      { success: false, message: "Unable to load users." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authorization = await requireAdmin();

    if (!authorization.authorized) {
      return NextResponse.json(
        { success: false, message: "Administrator access required." },
        { status: authorization.status }
      );
    }

    const body = await request.json();
    const { action, userId } = body;

    if (
      typeof userId !== "string" ||
      !userId.trim() ||
      userId.length > 256
    ) {
      return NextResponse.json(
        { success: false, message: "A valid user ID is required." },
        { status: 400 }
      );
    }

    if (
      userId === authorization.user.id &&
      ["ban", "set-role"].includes(action)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "You cannot deactivate or change your own admin role.",
        },
        { status: 400 }
      );
    }

    const requestHeaders = await headers();

    if (action === "set-role") {
      const { role } = body;

      if (!["admin", "student"].includes(role)) {
        return NextResponse.json(
          { success: false, message: "Invalid role." },
          { status: 400 }
        );
      }

      await auth.api.setRole({
        body: { userId, role },
        headers: requestHeaders,
      });
    } else if (action === "ban") {
      const reason =
        typeof body.reason === "string"
          ? body.reason.trim().slice(0, 500)
          : "Account deactivated by administrator";

      await auth.api.banUser({
        body: {
          userId,
          banReason: reason || "Account deactivated by administrator",
        },
        headers: requestHeaders,
      });
    } else if (action === "unban") {
      await auth.api.unbanUser({
        body: { userId },
        headers: requestHeaders,
      });
    } else {
      return NextResponse.json(
        { success: false, message: "Unsupported action." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "User account updated successfully.",
    });
  } catch (error) {
    console.error("Admin user action error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update this user account." },
      { status: 500 }
    );
  }
}

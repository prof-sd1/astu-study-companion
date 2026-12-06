import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { requireAdmin } from "@/lib/auth-guard";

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
    const searchValue = searchParams.get("search")?.trim() || "";
    const requestedOffset = Number(searchParams.get("offset") || 0);

    const offset = Number.isFinite(requestedOffset)
      ? Math.max(0, Math.floor(requestedOffset))
      : 0;

    const result = await auth.api.listUsers({
      query: {
        limit: 100,
        offset,
        ...(searchValue
          ? {
              searchValue,
              searchField: "email",
              searchOperator: "contains",
            }
          : {}),
        sortBy: "createdAt",
        sortDirection: "desc",
      },
      headers: await headers(),
    });

    return NextResponse.json({
      success: true,
      users: result.users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        banned: user.banned,
        banReason: user.banReason,
        createdAt: user.createdAt,
      })),
      total: result.total,
      limit: result.limit,
      offset: result.offset,
    });
  } catch (error) {
    console.error("Admin user listing error:", error);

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

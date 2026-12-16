import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const token = process.env.EVALUATION_TOKEN;

  if (
    process.env.NODE_ENV !== "development" ||
    process.env.EVALUATION_MODE !== "true" ||
    !token ||
    request.headers.get("x-evaluation-token") !== token
  ) {
    return new NextResponse(null, { status: 404 });
  }

  const host = new URL(
    process.env.DATABASE_URL
  ).hostname.replace("-pooler.", ".");

  return NextResponse.json({
    success: true,
    evaluationMode: true,
    databaseHost: host,
  });
}

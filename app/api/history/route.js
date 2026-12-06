import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth-guard";
import { getStudentStudyHistory } from "@/lib/database";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Please sign in to view your study history." },
        { status: 401 }
      );
    }

    const history = await getStudentStudyHistory(session.user.id);

    return NextResponse.json({
      success: true,
      history: history.map((item) => ({
        id: item.id,
        question: item.question,
        answer: item.answer,
        sources: item.sources,
        time: item.createdAt,
      })),
    });
  } catch (error) {
    console.error("Failed to load study history:", error);

    return NextResponse.json(
      { success: false, error: "Could not load your study history." },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, type } = body;

    if (type === "all") {
      // 批量重置所有已掌握词汇
      const result = await prisma.word.updateMany({
        where: { status: "MASTERED" },
        data: { status: "NEW" },
      });

      return NextResponse.json({ success: true, count: result.count });
    } else {
      // 单个重置
      const word = await prisma.word.update({
        where: { id },
        data: { status: "NEW" },
      });

      return NextResponse.json({ success: true, word });
    }
  } catch (error) {
    console.error("Error resetting word status:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

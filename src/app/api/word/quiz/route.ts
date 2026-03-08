import { NextRequest, NextResponse } from "next/server";
import { unstable_noStore as noStore } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  // 击穿缓存
  noStore();

  try {
    const searchParams = request.nextUrl.searchParams;
    const currentWordId = searchParams.get("currentWordId");
    const currentWordIdNum = currentWordId ? parseInt(currentWordId, 10) : undefined;

    // 查询目标词汇（排除当前词）
    const targetWord = await prisma.word.findFirst({
      where: {
        status: {
          not: "MASTERED",
        },
        ...(currentWordIdNum ? { id: { not: currentWordIdNum } } : {}),
      },
      orderBy: [
        { status: "asc" },
        { rank: "asc" },
        { id: "asc" },
      ],
    });

    if (!targetWord) {
      return NextResponse.json({ word: null, options: [] });
    }

    // 随机查询干扰项
    const distractors = await prisma.word.findMany({
      where: {
        id: { not: targetWord.id },
        jyutping: { not: targetWord.jyutping },
      },
      select: { jyutping: true },
      take: 50,
    });

    const shuffledDistractors = distractors
      .sort(() => Math.random() - 0.5)
      .slice(0, 2)
      .map((w) => w.jyutping);

    // 组合并打乱选项
    const options = [targetWord.jyutping, ...shuffledDistractors];
    const shuffledOptions = options
      .map((value) => ({ value, sort: Math.random() }))
      .sort((a, b) => a.sort - b.sort)
      .map((item) => item.value);

    return NextResponse.json({
      word: targetWord,
      options: shuffledOptions,
    });
  } catch (error) {
    console.error("Error fetching quiz data:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

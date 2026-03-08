import { NextRequest, NextResponse } from "next/server";
import { unstable_noStore as noStore } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  noStore();

  try {
    const searchParams = request.nextUrl.searchParams;
    const count = parseInt(searchParams.get("count") || "20", 10);

    // 获取所有已掌握的词汇
    const masteredWords = await prisma.word.findMany({
      where: { status: "MASTERED" },
      orderBy: [{ rank: "asc" }, { id: "asc" }],
    });

    if (masteredWords.length === 0) {
      return NextResponse.json({ words: [] });
    }

    // 随机打乱并取指定数量
    const shuffled = masteredWords.sort(() => Math.random() - 0.5);
    const selectedWords = shuffled.slice(0, Math.min(count, masteredWords.length));

    // 获取所有词用于生成干扰项
    const allWords = await prisma.word.findMany({
      select: { id: true, jyutping: true },
      take: 100,
    });

    // 为每个词生成三选一选项
    const result = [];

    for (const targetWord of selectedWords) {
      const distractors = allWords
        .filter((w) => w.id !== targetWord.id && w.jyutping !== targetWord.jyutping)
        .sort(() => Math.random() - 0.5)
        .slice(0, 2)
        .map((w) => w.jyutping);

      const options = [targetWord.jyutping, ...distractors];
      const shuffledOptions = options
        .map((value) => ({ value, sort: Math.random() }))
        .sort((a, b) => a.sort - b.sort)
        .map((item) => item.value);

      result.push({
        word: targetWord,
        options: shuffledOptions,
      });
    }

    return NextResponse.json({ words: result });
  } catch (error) {
    console.error("Error fetching review data:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { unstable_noStore as noStore } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Word } from "@prisma/client";

export type WordWithDetails = Word;

/**
 * 获取复习数据：随机抽取已掌握的词汇
 * @param count 抽取数量
 */
export async function getReviewData(count: number): Promise<{
  words: Array<{
    word: Word;
    options: string[];
  }>;
}> {
  noStore();

  // 获取所有已掌握的词汇
  const masteredWords = await prisma.word.findMany({
    where: { status: "MASTERED" },
    orderBy: [{ rank: "asc" }, { id: "asc" }],
  });

  if (masteredWords.length === 0) {
    return { words: [] };
  }

  // 随机打乱并取指定数量
  const shuffled = masteredWords.sort(() => Math.random() - 0.5);
  const selectedWords = shuffled.slice(0, Math.min(count, masteredWords.length));

  // 为每个词生成三选一选项
  const result = [];

  // 获取所有词的粤拼用于生成干扰项
  const allWords = await prisma.word.findMany({
    select: { id: true, jyutping: true },
    take: 100,
  });

  for (const targetWord of selectedWords) {
    // 获取不同于目标词粤拼的干扰项
    const distractors = allWords
      .filter((w) => w.id !== targetWord.id && w.jyutping !== targetWord.jyutping)
      .sort(() => Math.random() - 0.5)
      .slice(0, 2)
      .map((w) => w.jyutping);

    // 组合并打乱选项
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

  return { words: result };
}

/**
 * 获取已掌握词汇总数
 */
export async function getMasteredCount(): Promise<number> {
  return prisma.word.count({ where: { status: "MASTERED" } });
}

/**
 * 更新词汇学习状态
 */
export async function updateWordStatus(
  id: number,
  status: "NEW" | "LEARNING" | "MASTERED"
): Promise<void> {
  await prisma.word.update({
    where: { id },
    data: { status },
  });

  revalidatePath("/learn");
  revalidatePath("/review");
  revalidatePath("/admin");
}

/**
 * 获取三选一测验数据（学习模式）
 */
export async function getQuizData(currentWordId?: number): Promise<{
  word: Word;
  options: string[];
} | null> {
  noStore();

  const targetWord = await prisma.word.findFirst({
    where: {
      status: {
        not: "MASTERED",
      },
      ...(currentWordId ? { id: { not: currentWordId } } : {}),
    },
    orderBy: [
      { status: "asc" },
      { rank: "asc" },
      { id: "asc" },
    ],
  });

  if (!targetWord) {
    return null;
  }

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

  const options = [targetWord.jyutping, ...shuffledDistractors];
  const shuffledOptions = options
    .map((value) => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map((item) => item.value);

  return {
    word: targetWord,
    options: shuffledOptions,
  };
}

/**
 * 获取学习统计
 */
export async function getLearningStats(): Promise<{
  total: number;
  newWords: number;
  learning: number;
  mastered: number;
}> {
  noStore();

  const [total, newWords, learning, mastered] = await Promise.all([
    prisma.word.count(),
    prisma.word.count({ where: { status: "NEW" } }),
    prisma.word.count({ where: { status: "LEARNING" } }),
    prisma.word.count({ where: { status: "MASTERED" } }),
  ]);

  return { total, newWords, learning, mastered };
}

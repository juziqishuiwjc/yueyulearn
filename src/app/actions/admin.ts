"use server";

import { revalidatePath } from "next/cache";
import { unstable_noStore as noStore } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Word } from "@prisma/client";

export type WordStatus = "NEW" | "LEARNING" | "MASTERED";

export interface WordFormData {
  character: string;
  jyutping: string;
  homophones?: string;
  collocations?: string;
  examples?: string;
  rank?: number;
}

export interface PaginatedWords {
  words: Word[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * 获取分页的词汇列表
 */
export async function getWords(
  query: string = "",
  page: number = 1,
  pageSize: number = 20,
  status?: WordStatus
): Promise<PaginatedWords> {
  noStore();

  const skip = (page - 1) * pageSize;

  const where: {
    OR?: Array<{ character: { contains: string } } | { jyutping: { contains: string } }>;
    status?: WordStatus;
  } = {};

  if (query) {
    where.OR = [
      { character: { contains: query } },
      { jyutping: { contains: query } },
    ];
  }

  if (status) {
    where.status = status;
  }

  const [words, total] = await Promise.all([
    prisma.word.findMany({
      where,
      orderBy: [{ rank: "asc" }, { id: "asc" }],
      skip,
      take: pageSize,
    }),
    prisma.word.count({ where }),
  ]);

  return {
    words,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

/**
 * 创建新词汇
 */
export async function createWord(data: WordFormData): Promise<Word> {
  const word = await prisma.word.create({
    data: {
      character: data.character,
      jyutping: data.jyutping,
      homophones: data.homophones || null,
      collocations: data.collocations || null,
      examples: data.examples || null,
      rank: data.rank || null,
      frequency: null,
      status: "NEW",
    },
  });

  revalidatePath("/admin");
  return word;
}

/**
 * 更新词汇
 */
export async function updateWord(
  id: number,
  data: WordFormData
): Promise<Word> {
  const word = await prisma.word.update({
    where: { id },
    data: {
      character: data.character,
      jyutping: data.jyutping,
      homophones: data.homophones || null,
      collocations: data.collocations || null,
      examples: data.examples || null,
      rank: data.rank || null,
    },
  });

  revalidatePath("/admin");
  return word;
}

/**
 * 删除词汇
 */
export async function deleteWord(id: number): Promise<void> {
  await prisma.word.delete({
    where: { id },
  });

  revalidatePath("/admin");
}

/**
 * 重置单个词汇状态为 NEW
 */
export async function resetWordStatus(id: number): Promise<Word> {
  const word = await prisma.word.update({
    where: { id },
    data: { status: "NEW" },
  });

  revalidatePath("/admin");
  return word;
}

/**
 * 批量重置所有已掌握词汇为 NEW
 */
export async function resetAllMastered(): Promise<{ count: number }> {
  const result = await prisma.word.updateMany({
    where: { status: "MASTERED" },
    data: { status: "NEW" },
  });

  revalidatePath("/admin");
  revalidatePath("/");
  return { count: result.count };
}

/**
 * 获取单个词汇详情
 */
export async function getWordById(id: number): Promise<Word | null> {
  return prisma.word.findUnique({
    where: { id },
  });
}

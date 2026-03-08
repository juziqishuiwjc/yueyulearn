import { NextRequest, NextResponse } from "next/server";
import { unstable_noStore as noStore } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  noStore();

  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("query") || "";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const status = searchParams.get("status") as "NEW" | "LEARNING" | "MASTERED" | null;
    const pageSize = 20;
    const skip = (page - 1) * pageSize;

    const where: {
      OR?: Array<{ character: { contains: string } } | { jyutping: { contains: string } }>;
      status?: "NEW" | "LEARNING" | "MASTERED";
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

    return NextResponse.json({
      words,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error("Error fetching words:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const word = await prisma.word.create({
      data: {
        character: body.character,
        jyutping: body.jyutping,
        homophones: body.homophones || null,
        collocations: body.collocations || null,
        examples: body.examples || null,
        rank: body.rank || null,
        frequency: null,
        status: "NEW",
      },
    });

    return NextResponse.json(word);
  } catch (error) {
    console.error("Error creating word:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

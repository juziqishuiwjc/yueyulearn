import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const word = await prisma.word.findFirst({
      where: {
        status: {
          not: "MASTERED",
        },
      },
      orderBy: [
        { status: "asc" },
        { rank: "asc" },
        { id: "asc" },
      ],
    });

    return NextResponse.json({ word });
  } catch (error) {
    console.error("Error fetching next word:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

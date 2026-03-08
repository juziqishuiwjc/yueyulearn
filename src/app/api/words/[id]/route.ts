import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const word = await prisma.word.update({
      where: { id: parseInt(id, 10) },
      data: {
        character: body.character,
        jyutping: body.jyutping,
        homophones: body.homophones || null,
        collocations: body.collocations || null,
        examples: body.examples || null,
        rank: body.rank || null,
      },
    });

    return NextResponse.json(word);
  } catch (error) {
    console.error("Error updating word:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.word.delete({
      where: { id: parseInt(id, 10) },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting word:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

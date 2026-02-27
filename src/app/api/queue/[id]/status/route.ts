import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod/v4";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const statusSchema = z.object({
  status: z.enum([
    "waiting",
    "in_consultation",
    "completed",
    "cancelled",
    "no_show",
  ]),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { id } = await params;
    const body = await request.json();
    const parsed = statusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid status value" },
        { status: 400 }
      );
    }

    const appointment = await prisma.appointment.update({
      where: { id },
      data: { status: parsed.data.status },
      include: { patient: true, doctor: true },
    });

    return NextResponse.json(appointment);
  } catch (error) {
    return handleApiError(error);
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod/v4";
import { handleApiError, unauthorized, notFound } from "@/lib/api-helpers";

const updateBillSchema = z.object({
  status: z.enum(["pending", "paid"]).optional(),
  paymentMethod: z.string().optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { id } = await params;

    const bill = await prisma.bill.findUnique({
      where: { id },
      include: {
        patient: true,
        appointment: {
          include: {
            doctor: true,
            clinic: true,
          },
        },
      },
    });

    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }

    return NextResponse.json(bill);
  } catch (error) {
    return handleApiError(error);
  }
}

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
    const parsed = updateBillSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const bill = await prisma.bill.update({
      where: { id },
      data: parsed.data,
      include: {
        patient: true,
        appointment: {
          include: { doctor: true },
        },
      },
    });

    return NextResponse.json(bill);
  } catch (error) {
    return handleApiError(error);
  }
}

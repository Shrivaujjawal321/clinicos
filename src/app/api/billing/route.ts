import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod/v4";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const createBillSchema = z.object({
  items: z.string().min(1, "Items are required"),
  subtotal: z.number().min(0),
  tax: z.number().min(0).default(0),
  discount: z.number().min(0).default(0),
  total: z.number().min(0),
  paymentMethod: z.string().optional(),
  appointmentId: z.string().optional(),
  patientId: z.string().min(1),
  status: z.enum(["pending", "paid"]).default("pending"),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status");
    const patientId = searchParams.get("patientId");

    const where: Record<string, unknown> = {
      clinicId: session.user.clinicId,
    };

    if (status) {
      where.status = status;
    }

    if (patientId) {
      where.patientId = patientId;
    }

    const bills = await prisma.bill.findMany({
      where,
      include: {
        patient: true,
        appointment: {
          include: { doctor: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json(bills);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const body = await request.json();
    const parsed = createBillSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    // Generate bill number
    const lastBill = await prisma.bill.findFirst({
      where: { clinicId: session.user.clinicId },
      orderBy: { createdAt: "desc" },
    });

    let nextNum = 1;
    if (lastBill) {
      const match = lastBill.billNumber.match(/(\d+)$/);
      if (match) {
        nextNum = parseInt(match[1]) + 1;
      }
    }

    const billNumber = `HFC-${String(nextNum).padStart(7, "0")}`;

    const bill = await prisma.bill.create({
      data: {
        billNumber,
        items: parsed.data.items,
        subtotal: parsed.data.subtotal,
        tax: parsed.data.tax,
        discount: parsed.data.discount,
        total: parsed.data.total,
        status: parsed.data.status,
        paymentMethod: parsed.data.paymentMethod || null,
        appointmentId: parsed.data.appointmentId || null,
        patientId: parsed.data.patientId,
        clinicId: session.user.clinicId,
      },
      include: {
        patient: true,
        appointment: {
          include: { doctor: true },
        },
      },
    });

    return NextResponse.json(bill, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

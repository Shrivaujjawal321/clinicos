import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod/v4";
import { handleApiError, unauthorized, notFound } from "@/lib/api-helpers";

const updatePatientSchema = z.object({
  name: z.string().min(1).optional(),
  age: z.number().int().min(0).max(150).optional(),
  gender: z.string().min(1).optional(),
  phone: z.string().min(1).optional(),
  email: z.string().email().optional().or(z.literal("")).or(z.literal(null)),
  address: z.string().optional().or(z.literal(null)),
  bloodGroup: z.string().optional().or(z.literal(null)),
  allergies: z.string().optional().or(z.literal(null)),
  medicalHistory: z.string().optional().or(z.literal(null)),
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

    const patient = await prisma.patient.findUnique({
      where: { id },
      include: {
        appointments: {
          include: {
            doctor: true,
            prescription: true,
            bill: true,
          },
          orderBy: { date: "desc" },
        },
        prescriptions: {
          include: { doctor: true, appointment: true },
          orderBy: { createdAt: "desc" },
        },
        bills: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!patient) {
      return NextResponse.json(
        { error: "Patient not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(patient);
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
    const parsed = updatePatientSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const patient = await prisma.patient.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json(patient);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    if ((session.user as { role?: string }).role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    const patient = await prisma.patient.findUnique({
      where: { id },
      select: { clinicId: true },
    });

    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    const activeAppointments = await prisma.appointment.count({
      where: { patientId: id, status: { in: ["waiting", "in_consultation"] } },
    });

    if (activeAppointments > 0) {
      return NextResponse.json(
        { error: `Cannot delete patient with ${activeAppointments} active appointment(s)` },
        { status: 409 }
      );
    }

    const unpaidBills = await prisma.bill.count({
      where: { patientId: id, status: "pending" },
    });

    if (unpaidBills > 0) {
      return NextResponse.json(
        { error: `Cannot delete patient with ${unpaidBills} pending bill(s)` },
        { status: 409 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.prescription.deleteMany({ where: { patientId: id } });
      await tx.bill.deleteMany({ where: { patientId: id } });
      await tx.appointment.deleteMany({ where: { patientId: id } });
      await tx.patient.delete({ where: { id } });
    });

    return NextResponse.json({ message: "Patient deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}

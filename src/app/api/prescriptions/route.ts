import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod/v4";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const createPrescriptionSchema = z.object({
  diagnosis: z.string().min(1, "Diagnosis is required"),
  medicines: z.string().min(1, "Medicines are required"),
  instructions: z.string().optional(),
  followUpDate: z.string().optional(),
  appointmentId: z.string().min(1),
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get("patientId");
    const doctorId = searchParams.get("doctorId");

    const where: Record<string, unknown> = {};

    if (patientId) {
      where.patientId = patientId;
    }

    if (doctorId) {
      where.doctorId = doctorId;
    }

    // Ensure we only return prescriptions from this clinic
    where.appointment = {
      clinicId: session.user.clinicId,
    };

    const prescriptions = await prisma.prescription.findMany({
      where,
      include: {
        patient: true,
        doctor: true,
        appointment: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json(prescriptions);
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
    const parsed = createPrescriptionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    // Check if prescription already exists for this appointment
    const existing = await prisma.prescription.findUnique({
      where: { appointmentId: parsed.data.appointmentId },
    });

    if (existing) {
      // Update existing prescription
      const updated = await prisma.prescription.update({
        where: { id: existing.id },
        data: {
          diagnosis: parsed.data.diagnosis,
          medicines: parsed.data.medicines,
          instructions: parsed.data.instructions || null,
          followUpDate: parsed.data.followUpDate
            ? new Date(parsed.data.followUpDate)
            : null,
        },
        include: { patient: true, doctor: true, appointment: true },
      });
      return NextResponse.json(updated);
    }

    const prescription = await prisma.prescription.create({
      data: {
        diagnosis: parsed.data.diagnosis,
        medicines: parsed.data.medicines,
        instructions: parsed.data.instructions || null,
        followUpDate: parsed.data.followUpDate
          ? new Date(parsed.data.followUpDate)
          : null,
        appointmentId: parsed.data.appointmentId,
        patientId: parsed.data.patientId,
        doctorId: parsed.data.doctorId,
      },
      include: { patient: true, doctor: true, appointment: true },
    });

    return NextResponse.json(prescription, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generatePatientSummary } from "@/lib/mock-ai";
import { handleApiError, unauthorized, notFound } from "@/lib/api-helpers";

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
          },
          orderBy: { date: "desc" },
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

    // Ensure patient belongs to the same clinic
    if (patient.clinicId !== session.user.clinicId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const historyInput = {
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      allergies: patient.allergies,
      medicalHistory: patient.medicalHistory,
      appointments: patient.appointments.map((a) => ({
        date: a.date.toISOString(),
        type: a.type,
        status: a.status,
        doctorName: a.doctor.name,
        diagnosis: a.prescription?.diagnosis || null,
        medicines: a.prescription?.medicines || null,
      })),
      bills: patient.bills.map((b) => ({
        total: b.total,
        status: b.status,
        date: b.createdAt.toISOString(),
      })),
    };

    const summary = generatePatientSummary(historyInput);

    return NextResponse.json(summary);
  } catch (error) {
    return handleApiError(error);
  }
}

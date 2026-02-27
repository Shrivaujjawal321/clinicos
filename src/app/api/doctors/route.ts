import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod/v4";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const createDoctorSchema = z.object({
  name: z.string().min(1, "Name is required"),
  specialization: z.string().min(1, "Specialization is required"),
  qualification: z.string().optional(),
  phone: z.string().optional(),
  consultationFee: z.number().min(0).default(500),
});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const doctors = await prisma.doctor.findMany({
      where: { clinicId: session.user.clinicId },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(doctors);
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
    const parsed = createDoctorSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const doctor = await prisma.doctor.create({
      data: {
        name: parsed.data.name,
        specialization: parsed.data.specialization,
        qualification: parsed.data.qualification || null,
        phone: parsed.data.phone || null,
        consultationFee: parsed.data.consultationFee,
        clinicId: session.user.clinicId,
      },
    });

    return NextResponse.json(doctor, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

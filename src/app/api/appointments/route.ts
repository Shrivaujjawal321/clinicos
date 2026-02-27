import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod/v4";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const createAppointmentSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  date: z.string().min(1),
  type: z.enum(["consultation", "follow_up", "procedure"]).default("consultation"),
  timeSlot: z.string().optional(),
  notes: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const searchParams = request.nextUrl.searchParams;
    const date = searchParams.get("date");
    const doctorId = searchParams.get("doctorId");
    const status = searchParams.get("status");

    const where: Record<string, unknown> = {
      clinicId: session.user.clinicId,
    };

    if (date) {
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 1);
      where.date = { gte: dayStart, lt: dayEnd };
    }

    if (doctorId) {
      where.doctorId = doctorId;
    }

    if (status) {
      where.status = status;
    }

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        patient: true,
        doctor: true,
        prescription: true,
        bill: true,
      },
      orderBy: [{ date: "desc" }, { tokenNumber: "asc" }],
      take: 100,
    });

    return NextResponse.json(appointments);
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
    const parsed = createAppointmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const appointmentDate = new Date(parsed.data.date);
    appointmentDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(appointmentDate);
    nextDay.setDate(nextDay.getDate() + 1);

    // Auto-assign token number
    const lastAppointment = await prisma.appointment.findFirst({
      where: {
        clinicId: session.user.clinicId,
        date: { gte: appointmentDate, lt: nextDay },
      },
      orderBy: { tokenNumber: "desc" },
    });

    const tokenNumber = (lastAppointment?.tokenNumber || 0) + 1;

    const appointment = await prisma.appointment.create({
      data: {
        tokenNumber,
        date: appointmentDate,
        timeSlot: parsed.data.timeSlot || null,
        type: parsed.data.type,
        notes: parsed.data.notes || null,
        patientId: parsed.data.patientId,
        doctorId: parsed.data.doctorId,
        clinicId: session.user.clinicId,
      },
      include: {
        patient: true,
        doctor: true,
      },
    });

    return NextResponse.json(appointment, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

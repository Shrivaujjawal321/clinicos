import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const clinicId = session.user.clinicId;

    // Find appointments in the next 24 hours that are still "waiting"
    const now = new Date();
    const twentyFourHoursLater = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const upcomingAppointments = await prisma.appointment.findMany({
      where: {
        clinicId,
        status: "waiting",
        date: {
          gte: now,
          lte: twentyFourHoursLater,
        },
      },
      include: {
        patient: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
          },
        },
        doctor: {
          select: {
            id: true,
            name: true,
            specialization: true,
          },
        },
      },
      orderBy: { date: "asc" },
    });

    // Also find follow-up reminders: prescriptions with followUpDate in next 24 hours
    const followUpPrescriptions = await prisma.prescription.findMany({
      where: {
        followUpDate: {
          gte: now,
          lte: twentyFourHoursLater,
        },
        appointment: {
          clinicId,
        },
      },
      include: {
        patient: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
          },
        },
        doctor: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json({
      appointmentReminders: upcomingAppointments.map((apt) => ({
        id: apt.id,
        type: "appointment" as const,
        date: apt.date.toISOString(),
        timeSlot: apt.timeSlot,
        tokenNumber: apt.tokenNumber,
        patient: apt.patient,
        doctor: apt.doctor,
      })),
      followUpReminders: followUpPrescriptions.map((rx) => ({
        id: rx.id,
        type: "follow_up" as const,
        followUpDate: rx.followUpDate?.toISOString(),
        diagnosis: rx.diagnosis,
        patient: rx.patient,
        doctor: rx.doctor,
      })),
      totalCount:
        upcomingAppointments.length + followUpPrescriptions.length,
      checkedAt: now.toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Complete any current in_consultation appointment
    await prisma.appointment.updateMany({
      where: {
        clinicId: session.user.clinicId,
        date: { gte: today, lt: tomorrow },
        status: "in_consultation",
      },
      data: { status: "completed" },
    });

    // Find the next waiting patient
    const nextAppointment = await prisma.appointment.findFirst({
      where: {
        clinicId: session.user.clinicId,
        date: { gte: today, lt: tomorrow },
        status: "waiting",
      },
      orderBy: { tokenNumber: "asc" },
      include: { patient: true, doctor: true },
    });

    if (!nextAppointment) {
      return NextResponse.json({
        message: "No more patients in queue",
        appointment: null,
      });
    }

    // Update to in_consultation
    const updated = await prisma.appointment.update({
      where: { id: nextAppointment.id },
      data: { status: "in_consultation" },
      include: { patient: true, doctor: true },
    });

    return NextResponse.json({
      message: "Next patient called",
      appointment: updated,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

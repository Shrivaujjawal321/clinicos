import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const appointments = await prisma.appointment.findMany({
      where: {
        clinicId: session.user.clinicId,
        date: { gte: today, lt: tomorrow },
      },
      include: {
        patient: true,
        doctor: true,
      },
      orderBy: { tokenNumber: "asc" },
    });

    const currentToken = appointments.find(
      (a) => a.status === "in_consultation"
    );
    const nextWaiting = appointments.find((a) => a.status === "waiting");

    return NextResponse.json({
      appointments,
      currentToken: currentToken?.tokenNumber || null,
      currentPatient: currentToken?.patient?.name || null,
      currentDoctor: currentToken?.doctor?.name || null,
      nextToken: nextWaiting?.tokenNumber || null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

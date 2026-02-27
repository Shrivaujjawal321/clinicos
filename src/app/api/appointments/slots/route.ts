import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const searchParams = request.nextUrl.searchParams;
    const date = searchParams.get("date");
    const doctorId = searchParams.get("doctorId");

    if (!date || !doctorId) {
      return NextResponse.json(
        { error: "date and doctorId are required" },
        { status: 400 }
      );
    }

    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const appointments = await prisma.appointment.findMany({
      where: {
        clinicId: session.user.clinicId,
        doctorId,
        date: { gte: dayStart, lt: dayEnd },
        status: { notIn: ["cancelled"] },
      },
      select: { timeSlot: true },
    });

    const bookedSlots = appointments
      .map((a) => a.timeSlot)
      .filter((s): s is string => !!s);

    const allSlots = [
      "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
      "12:00", "12:30", "14:00", "14:30", "15:00", "15:30",
      "16:00", "16:30", "17:00", "17:30",
    ];

    return NextResponse.json({
      slots: allSlots,
      bookedSlots,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

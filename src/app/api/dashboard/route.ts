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

    const clinicId = session.user.clinicId;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      todayAppointments,
      totalPatients,
      todayBills,
      pendingBills,
      doctors,
      recentBills,
    ] = await Promise.all([
      prisma.appointment.findMany({
        where: {
          clinicId,
          date: { gte: today, lt: tomorrow },
        },
        include: { patient: true, doctor: true },
      }),
      prisma.patient.count({ where: { clinicId } }),
      prisma.bill.findMany({
        where: {
          clinicId,
          createdAt: { gte: today, lt: tomorrow },
          status: "paid",
        },
      }),
      prisma.bill.count({
        where: { clinicId, status: "pending" },
      }),
      prisma.doctor.findMany({
        where: { clinicId },
        include: {
          appointments: {
            where: {
              date: { gte: today, lt: tomorrow },
              status: { in: ["waiting", "in_consultation"] },
            },
          },
        },
      }),
      prisma.bill.findMany({
        where: { clinicId, status: "paid" },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
    ]);

    const todayRevenue = todayBills.reduce((sum, bill) => sum + bill.total, 0);

    const statusCounts = {
      waiting: todayAppointments.filter((a) => a.status === "waiting").length,
      in_consultation: todayAppointments.filter(
        (a) => a.status === "in_consultation"
      ).length,
      completed: todayAppointments.filter((a) => a.status === "completed")
        .length,
      cancelled: todayAppointments.filter((a) => a.status === "cancelled")
        .length,
    };

    const doctorAvailability = doctors.map((doc) => ({
      id: doc.id,
      name: doc.name,
      specialization: doc.specialization,
      activePatients: doc.appointments.filter(
        (a) => a.status === "in_consultation"
      ).length,
      waitingPatients: doc.appointments.filter((a) => a.status === "waiting")
        .length,
    }));

    // Revenue trend (last 7 days)
    const revenueTrend = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(today);
      dayStart.setDate(dayStart.getDate() - i);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 1);

      const dayBills = recentBills.filter(
        (b) => b.createdAt >= dayStart && b.createdAt < dayEnd
      );
      const dayRevenue = dayBills.reduce((sum, b) => sum + b.total, 0);
      revenueTrend.push({
        date: dayStart.toISOString().split("T")[0],
        revenue: dayRevenue,
      });
    }

    return NextResponse.json({
      patientsToday: todayAppointments.length,
      totalPatients,
      appointmentsToday: todayAppointments.length,
      todayRevenue,
      pendingBills,
      statusCounts,
      doctorAvailability,
      revenueTrend,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

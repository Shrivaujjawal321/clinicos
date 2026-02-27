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

    if (session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const clinicId = session.user.clinicId;
    const searchParams = request.nextUrl.searchParams;
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const startDate = from ? new Date(from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    startDate.setHours(0, 0, 0, 0);
    const endDate = to ? new Date(to) : new Date();
    endDate.setHours(23, 59, 59, 999);

    const [bills, appointments, patients, doctors] = await Promise.all([
      prisma.bill.findMany({
        where: {
          clinicId,
          createdAt: { gte: startDate, lte: endDate },
          status: "paid",
        },
        include: {
          appointment: {
            include: { doctor: true },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.appointment.findMany({
        where: {
          clinicId,
          date: { gte: startDate, lte: endDate },
        },
        include: { doctor: true },
      }),
      prisma.patient.findMany({
        where: { clinicId },
      }),
      prisma.doctor.findMany({
        where: { clinicId },
      }),
    ]);

    // Total revenue
    const totalRevenue = bills.reduce((sum, b) => sum + b.total, 0);
    const dayCount = Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000)));
    const avgRevenuePerDay = totalRevenue / dayCount;

    // Revenue by doctor
    const revenueByDoctor: Record<string, { name: string; revenue: number }> = {};
    doctors.forEach((d) => {
      revenueByDoctor[d.id] = { name: d.name, revenue: 0 };
    });
    bills.forEach((b) => {
      if (b.appointment?.doctorId && revenueByDoctor[b.appointment.doctorId]) {
        revenueByDoctor[b.appointment.doctorId].revenue += b.total;
      }
    });

    // Patient demographics - gender
    const genderCounts: Record<string, number> = {};
    patients.forEach((p) => {
      genderCounts[p.gender] = (genderCounts[p.gender] || 0) + 1;
    });

    // Age groups
    const ageGroups: Record<string, number> = {
      "0-10": 0,
      "11-20": 0,
      "21-30": 0,
      "31-40": 0,
      "41-50": 0,
      "51-60": 0,
      "61-70": 0,
      "71+": 0,
    };
    patients.forEach((p) => {
      if (p.age <= 10) ageGroups["0-10"]++;
      else if (p.age <= 20) ageGroups["11-20"]++;
      else if (p.age <= 30) ageGroups["21-30"]++;
      else if (p.age <= 40) ageGroups["31-40"]++;
      else if (p.age <= 50) ageGroups["41-50"]++;
      else if (p.age <= 60) ageGroups["51-60"]++;
      else if (p.age <= 70) ageGroups["61-70"]++;
      else ageGroups["71+"]++;
    });

    // Daily patient count
    const dailyPatients: Record<string, number> = {};
    const dailyRevenue: Record<string, number> = {};
    appointments.forEach((a) => {
      const dateKey = a.date.toISOString().split("T")[0];
      dailyPatients[dateKey] = (dailyPatients[dateKey] || 0) + 1;
    });
    bills.forEach((b) => {
      const dateKey = b.createdAt.toISOString().split("T")[0];
      dailyRevenue[dateKey] = (dailyRevenue[dateKey] || 0) + b.total;
    });

    // Appointment stats
    const totalAppointments = appointments.length;
    const completedAppointments = appointments.filter(
      (a) => a.status === "completed"
    ).length;
    const cancelledAppointments = appointments.filter(
      (a) => a.status === "cancelled"
    ).length;

    return NextResponse.json({
      totalRevenue,
      avgRevenuePerDay,
      revenueByDoctor: Object.values(revenueByDoctor),
      genderCounts,
      ageGroups,
      dailyPatients: Object.entries(dailyPatients).map(([date, count]) => ({
        date,
        count,
      })),
      dailyRevenue: Object.entries(dailyRevenue).map(([date, revenue]) => ({
        date,
        revenue,
      })),
      totalAppointments,
      completedAppointments,
      cancelledAppointments,
      totalPatients: patients.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

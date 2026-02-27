import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { appointmentReminder } from "@/lib/email-templates";
import { handleApiError, unauthorized, notFound } from "@/lib/api-helpers";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const { id } = await params;

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: true,
        clinic: true,
      },
    });

    if (!appointment) {
      return NextResponse.json(
        { error: "Appointment not found" },
        { status: 404 }
      );
    }

    // Clinic scoping
    if (appointment.clinicId !== session.user.clinicId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Only send reminders for future appointments in waiting status
    if (appointment.status !== "waiting") {
      return NextResponse.json(
        { error: "Can only send reminders for waiting appointments" },
        { status: 400 }
      );
    }

    const template = appointmentReminder({
      patientName: appointment.patient.name,
      patientPhone: appointment.patient.phone,
      patientEmail: appointment.patient.email,
      doctorName: appointment.doctor.name,
      clinicName: appointment.clinic.name,
      date: appointment.date.toISOString(),
      timeSlot: appointment.timeSlot,
      tokenNumber: appointment.tokenNumber,
    });

    // Mock send: log to console
    console.log("═══════════════════════════════════════════════");
    console.log(`REMINDER SENT (${template.channel.toUpperCase()})`);
    console.log(`To: ${template.to}`);
    console.log(`Subject: ${template.subject}`);
    console.log("───────────────────────────────────────────────");
    console.log(template.body);
    console.log("═══════════════════════════════════════════════");

    return NextResponse.json({
      success: true,
      message: `Reminder sent via ${template.channel} to ${template.to}`,
      channel: template.channel,
      to: template.to,
      sentAt: new Date().toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

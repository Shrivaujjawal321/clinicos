import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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
            doctor: {
              select: {
                id: true,
                name: true,
                specialization: true,
                phone: true,
              },
            },
            prescription: true,
            bill: true,
          },
          orderBy: { date: "desc" },
        },
        prescriptions: {
          include: {
            doctor: {
              select: {
                id: true,
                name: true,
                specialization: true,
              },
            },
            appointment: {
              select: {
                id: true,
                date: true,
                tokenNumber: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        bills: {
          include: {
            appointment: {
              select: {
                id: true,
                date: true,
                doctor: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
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

    // Clinic scoping
    if (patient.clinicId !== session.user.clinicId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Build unified timeline
    interface TimelineEvent {
      id: string;
      type: "appointment" | "prescription" | "bill";
      date: string;
      title: string;
      description: string;
      status?: string;
      metadata: Record<string, unknown>;
    }

    const timeline: TimelineEvent[] = [];

    // Add appointments
    for (const apt of patient.appointments) {
      timeline.push({
        id: apt.id,
        type: "appointment",
        date: apt.date.toISOString(),
        title: `${apt.type === "follow_up" ? "Follow-up" : apt.type === "procedure" ? "Procedure" : "Consultation"} with ${apt.doctor.name}`,
        description: `Token #${apt.tokenNumber}${apt.timeSlot ? ` at ${apt.timeSlot}` : ""}${apt.notes ? ` - ${apt.notes}` : ""}`,
        status: apt.status,
        metadata: {
          tokenNumber: apt.tokenNumber,
          timeSlot: apt.timeSlot,
          type: apt.type,
          doctorName: apt.doctor.name,
          doctorSpecialization: apt.doctor.specialization,
          hasPrescription: !!apt.prescription,
          hasBill: !!apt.bill,
        },
      });
    }

    // Add prescriptions
    for (const rx of patient.prescriptions) {
      timeline.push({
        id: rx.id,
        type: "prescription",
        date: rx.createdAt.toISOString(),
        title: `Prescription: ${rx.diagnosis}`,
        description: `By ${rx.doctor.name}${rx.followUpDate ? ` - Follow-up: ${new Date(rx.followUpDate).toLocaleDateString("en-IN")}` : ""}`,
        metadata: {
          diagnosis: rx.diagnosis,
          medicines: rx.medicines,
          instructions: rx.instructions,
          followUpDate: rx.followUpDate?.toISOString() || null,
          doctorName: rx.doctor.name,
        },
      });
    }

    // Add bills
    for (const bill of patient.bills) {
      timeline.push({
        id: bill.id,
        type: "bill",
        date: bill.createdAt.toISOString(),
        title: `Bill #${bill.billNumber} - Rs. ${bill.total.toLocaleString("en-IN")}`,
        description: `${bill.status === "paid" ? "Paid" : "Pending"}${bill.paymentMethod ? ` via ${bill.paymentMethod}` : ""}`,
        status: bill.status,
        metadata: {
          billNumber: bill.billNumber,
          subtotal: bill.subtotal,
          tax: bill.tax,
          discount: bill.discount,
          total: bill.total,
          paymentMethod: bill.paymentMethod,
          doctorName: bill.appointment?.doctor?.name || null,
        },
      });
    }

    // Sort timeline by date (newest first)
    timeline.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    return NextResponse.json({
      patient: {
        id: patient.id,
        name: patient.name,
        age: patient.age,
        gender: patient.gender,
        phone: patient.phone,
        email: patient.email,
        bloodGroup: patient.bloodGroup,
        allergies: patient.allergies,
        medicalHistory: patient.medicalHistory,
        createdAt: patient.createdAt.toISOString(),
      },
      timeline,
      summary: {
        totalAppointments: patient.appointments.length,
        completedAppointments: patient.appointments.filter(
          (a) => a.status === "completed"
        ).length,
        totalPrescriptions: patient.prescriptions.length,
        totalBills: patient.bills.length,
        pendingBills: patient.bills.filter((b) => b.status === "pending").length,
        totalBilled: patient.bills.reduce((sum, b) => sum + b.total, 0),
        totalPaid: patient.bills
          .filter((b) => b.status === "paid")
          .reduce((sum, b) => sum + b.total, 0),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

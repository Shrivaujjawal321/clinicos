import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized, notFound } from "@/lib/api-helpers";

interface Medicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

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

    const prescription = await prisma.prescription.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: true,
        appointment: {
          include: {
            clinic: true,
          },
        },
      },
    });

    if (!prescription) {
      return NextResponse.json(
        { error: "Prescription not found" },
        { status: 404 }
      );
    }

    // Clinic scoping
    if (prescription.appointment.clinicId !== session.user.clinicId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    let medicines: Medicine[] = [];
    try {
      medicines = JSON.parse(prescription.medicines);
    } catch {
      medicines = [];
    }

    const clinic = prescription.appointment.clinic;
    const doctor = prescription.doctor;
    const patient = prescription.patient;
    const appointmentDate = new Date(prescription.appointment.date).toLocaleDateString(
      "en-IN",
      { day: "2-digit", month: "long", year: "numeric" }
    );

    const followUpFormatted = prescription.followUpDate
      ? new Date(prescription.followUpDate).toLocaleDateString("en-IN", {
          weekday: "long",
          day: "2-digit",
          month: "long",
          year: "numeric",
        })
      : null;

    const medicineRows = medicines
      .map(
        (med, i) => `
        <tr>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e5e7eb; text-align: center; color: #6b7280;">${i + 1}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e5e7eb;">
            <div style="font-weight: 600; color: #1f2937;">${escapeHtml(med.name)}</div>
            ${med.instructions ? `<div style="font-size: 12px; color: #6b7280; font-style: italic; margin-top: 2px;">${escapeHtml(med.instructions)}</div>` : ""}
          </td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e5e7eb; color: #374151;">${escapeHtml(med.dosage)}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e5e7eb; color: #374151;">${escapeHtml(med.frequency)}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e5e7eb; color: #374151;">${escapeHtml(med.duration)}</td>
        </tr>`
      )
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Prescription - ${escapeHtml(patient.name)}</title>
  <style>
    @media print {
      body { margin: 0; padding: 0; }
      .no-print { display: none !important; }
      @page { margin: 15mm; size: A4; }
    }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      color: #1f2937;
      line-height: 1.5;
      background: #f9fafb;
      margin: 0;
      padding: 20px;
    }
    .prescription-container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #0d9488, #0f766e);
      color: white;
      padding: 24px 32px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .header .clinic-name {
      font-size: 22px;
      font-weight: 700;
      margin: 0 0 4px 0;
    }
    .header .clinic-info {
      font-size: 13px;
      opacity: 0.9;
      margin: 2px 0;
    }
    .header .doctor-info {
      text-align: right;
    }
    .header .doctor-name {
      font-size: 16px;
      font-weight: 600;
    }
    .header .doctor-spec {
      font-size: 13px;
      opacity: 0.9;
    }
    .content {
      padding: 24px 32px;
    }
    .patient-info {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px 24px;
      background: #f3f4f6;
      padding: 16px 20px;
      border-radius: 8px;
      margin-bottom: 24px;
    }
    .patient-info .label {
      font-size: 11px;
      color: #6b7280;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 2px;
    }
    .patient-info .value {
      font-size: 14px;
      font-weight: 500;
    }
    .diagnosis {
      margin-bottom: 20px;
    }
    .section-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      color: #6b7280;
      letter-spacing: 0.5px;
      margin-bottom: 6px;
    }
    .diagnosis-text {
      font-size: 16px;
      font-weight: 500;
    }
    .rx-symbol {
      font-family: 'Times New Roman', serif;
      font-size: 32px;
      font-weight: 700;
      color: #0d9488;
      margin-bottom: 12px;
    }
    .medicines-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 24px;
    }
    .medicines-table th {
      text-align: left;
      padding: 10px 8px;
      border-bottom: 2px solid #0d9488;
      font-size: 12px;
      font-weight: 700;
      color: #6b7280;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .instructions-box {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 16px;
    }
    .instructions-title {
      font-size: 13px;
      font-weight: 700;
      color: #1d4ed8;
      margin-bottom: 4px;
    }
    .instructions-text {
      font-size: 14px;
      color: #374151;
    }
    .followup-box {
      background: #fffbeb;
      border: 1px solid #fcd34d;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 24px;
    }
    .followup-text {
      font-size: 14px;
      color: #92400e;
    }
    .signature-area {
      display: flex;
      justify-content: flex-end;
      margin-top: 48px;
      padding-top: 16px;
    }
    .signature-block {
      text-align: center;
    }
    .signature-line {
      width: 200px;
      border-bottom: 1px solid #9ca3af;
      margin-bottom: 8px;
    }
    .signature-name {
      font-weight: 600;
      font-size: 14px;
    }
    .signature-spec {
      font-size: 12px;
      color: #6b7280;
    }
    .footer {
      text-align: center;
      padding: 16px 32px;
      border-top: 1px solid #e5e7eb;
      font-size: 11px;
      color: #9ca3af;
    }
    .print-btn {
      display: block;
      max-width: 800px;
      margin: 16px auto;
      padding: 10px 24px;
      background: #0d9488;
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      cursor: pointer;
      font-weight: 500;
    }
    .print-btn:hover { background: #0f766e; }
  </style>
</head>
<body>
  <button class="print-btn no-print" onclick="window.print()">Print Prescription</button>

  <div class="prescription-container">
    <div class="header">
      <div>
        <div class="clinic-name">${escapeHtml(clinic.name)}</div>
        ${clinic.address ? `<div class="clinic-info">${escapeHtml(clinic.address)}</div>` : ""}
        ${clinic.phone ? `<div class="clinic-info">Tel: ${escapeHtml(clinic.phone)}</div>` : ""}
        ${clinic.email ? `<div class="clinic-info">${escapeHtml(clinic.email)}</div>` : ""}
      </div>
      <div class="doctor-info">
        <div class="doctor-name">${escapeHtml(doctor.name)}</div>
        <div class="doctor-spec">${escapeHtml(doctor.specialization)}</div>
        ${doctor.qualification ? `<div class="doctor-spec">${escapeHtml(doctor.qualification)}</div>` : ""}
        ${doctor.phone ? `<div class="doctor-spec">Tel: ${escapeHtml(doctor.phone)}</div>` : ""}
      </div>
    </div>

    <div class="content">
      <div class="patient-info">
        <div>
          <div class="label">Patient Name</div>
          <div class="value">${escapeHtml(patient.name)}</div>
        </div>
        <div>
          <div class="label">Age / Gender</div>
          <div class="value">${patient.age}y / ${escapeHtml(patient.gender)}</div>
        </div>
        <div>
          <div class="label">Date</div>
          <div class="value">${appointmentDate}</div>
        </div>
        <div>
          <div class="label">Token #</div>
          <div class="value">${prescription.appointment.tokenNumber}</div>
        </div>
        ${patient.phone ? `<div><div class="label">Phone</div><div class="value">${escapeHtml(patient.phone)}</div></div>` : ""}
        ${patient.bloodGroup ? `<div><div class="label">Blood Group</div><div class="value">${escapeHtml(patient.bloodGroup)}</div></div>` : ""}
      </div>

      ${patient.allergies ? `<div style="background: #fef2f2; border: 1px solid #fca5a5; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px;"><span style="font-size: 12px; font-weight: 700; color: #dc2626;">ALLERGIES:</span> <span style="font-size: 14px; color: #991b1b;">${escapeHtml(patient.allergies)}</span></div>` : ""}

      <div class="diagnosis">
        <div class="section-title">Diagnosis</div>
        <div class="diagnosis-text">${escapeHtml(prescription.diagnosis)}</div>
      </div>

      <div class="rx-symbol">&#8478;</div>

      <table class="medicines-table">
        <thead>
          <tr>
            <th style="width: 40px;">#</th>
            <th>Medicine</th>
            <th>Dosage</th>
            <th>Frequency</th>
            <th>Duration</th>
          </tr>
        </thead>
        <tbody>
          ${medicineRows || '<tr><td colspan="5" style="padding: 16px; text-align: center; color: #9ca3af;">No medicines listed</td></tr>'}
        </tbody>
      </table>

      ${
        prescription.instructions
          ? `<div class="instructions-box">
              <div class="instructions-title">Instructions</div>
              <div class="instructions-text">${escapeHtml(prescription.instructions)}</div>
            </div>`
          : ""
      }

      ${
        followUpFormatted
          ? `<div class="followup-box">
              <div class="followup-text"><strong>Follow-up Date:</strong> ${followUpFormatted}</div>
            </div>`
          : ""
      }

      <div class="signature-area">
        <div class="signature-block">
          <div class="signature-line"></div>
          <div class="signature-name">${escapeHtml(doctor.name)}</div>
          <div class="signature-spec">${escapeHtml(doctor.specialization)}</div>
        </div>
      </div>
    </div>

    <div class="footer">
      Generated by ${escapeHtml(clinic.name)} &bull; This is a computer-generated prescription
    </div>
  </div>
</body>
</html>`;

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

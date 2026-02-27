/**
 * Email / SMS templates for ClinicOS notifications.
 *
 * In production these would be sent through an email service (SendGrid,
 * AWS SES, etc.) or an SMS gateway. For now they return the formatted
 * message strings that are logged to the console.
 */

export interface TemplateData {
  subject: string;
  body: string;
  to: string;
  channel: "email" | "sms";
}

// ── Appointment Reminder ─────────────────────────────────────────────────────

export function appointmentReminder(data: {
  patientName: string;
  patientPhone: string;
  patientEmail?: string | null;
  doctorName: string;
  clinicName: string;
  date: string;
  timeSlot?: string | null;
  tokenNumber: number;
}): TemplateData {
  const formattedDate = new Date(data.date).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const timeInfo = data.timeSlot ? ` at ${data.timeSlot}` : "";

  const body = `Dear ${data.patientName},

This is a reminder for your upcoming appointment at ${data.clinicName}.

Appointment Details:
- Date: ${formattedDate}${timeInfo}
- Doctor: ${data.doctorName}
- Token Number: ${data.tokenNumber}

Please arrive 10 minutes before your scheduled time.

If you need to reschedule or cancel, please contact us at your earliest convenience.

Thank you,
${data.clinicName}`;

  return {
    subject: `Appointment Reminder - ${formattedDate}`,
    body,
    to: data.patientEmail || data.patientPhone,
    channel: data.patientEmail ? "email" : "sms",
  };
}

// ── Prescription Delivery ────────────────────────────────────────────────────

export function prescriptionDelivery(data: {
  patientName: string;
  patientPhone: string;
  patientEmail?: string | null;
  doctorName: string;
  clinicName: string;
  diagnosis: string;
  prescriptionId: string;
  followUpDate?: string | null;
}): TemplateData {
  let followUpInfo = "";
  if (data.followUpDate) {
    const formattedFollowUp = new Date(data.followUpDate).toLocaleDateString(
      "en-IN",
      { weekday: "long", day: "2-digit", month: "long", year: "numeric" }
    );
    followUpInfo = `\nFollow-up Date: ${formattedFollowUp}\nPlease book your follow-up appointment in advance.\n`;
  }

  const body = `Dear ${data.patientName},

Your prescription from ${data.doctorName} at ${data.clinicName} is ready.

Diagnosis: ${data.diagnosis}
Prescription ID: ${data.prescriptionId}

${followUpInfo}
Please follow the prescribed medications and instructions carefully.

If you experience any adverse reactions, contact us immediately.

Thank you,
${data.clinicName}`;

  return {
    subject: `Your Prescription from ${data.clinicName}`,
    body,
    to: data.patientEmail || data.patientPhone,
    channel: data.patientEmail ? "email" : "sms",
  };
}

// ── Follow-up Reminder ───────────────────────────────────────────────────────

export function followUpReminder(data: {
  patientName: string;
  patientPhone: string;
  patientEmail?: string | null;
  doctorName: string;
  clinicName: string;
  followUpDate: string;
  originalDiagnosis: string;
}): TemplateData {
  const formattedDate = new Date(data.followUpDate).toLocaleDateString(
    "en-IN",
    { weekday: "long", day: "2-digit", month: "long", year: "numeric" }
  );

  const body = `Dear ${data.patientName},

This is a reminder for your follow-up visit at ${data.clinicName}.

Follow-up Details:
- Date: ${formattedDate}
- Doctor: ${data.doctorName}
- Regarding: ${data.originalDiagnosis}

Please bring any updated reports or test results to your appointment.

If you need to reschedule, please contact us.

Thank you,
${data.clinicName}`;

  return {
    subject: `Follow-up Reminder - ${formattedDate}`,
    body,
    to: data.patientEmail || data.patientPhone,
    channel: data.patientEmail ? "email" : "sms",
  };
}

// ── Bill Payment Reminder ────────────────────────────────────────────────────

export function billPaymentReminder(data: {
  patientName: string;
  patientPhone: string;
  patientEmail?: string | null;
  clinicName: string;
  billNumber: string;
  amount: number;
  billDate: string;
}): TemplateData {
  const formattedDate = new Date(data.billDate).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const body = `Dear ${data.patientName},

This is a reminder regarding your pending bill at ${data.clinicName}.

Bill Details:
- Bill Number: ${data.billNumber}
- Amount Due: Rs. ${data.amount.toLocaleString("en-IN")}
- Date: ${formattedDate}

Please settle your outstanding balance at your earliest convenience. You may pay at the reception desk during your next visit.

Thank you,
${data.clinicName}`;

  return {
    subject: `Payment Reminder - Bill #${data.billNumber}`,
    body,
    to: data.patientEmail || data.patientPhone,
    channel: data.patientEmail ? "email" : "sms",
  };
}

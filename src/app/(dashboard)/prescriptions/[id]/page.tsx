"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Printer, Stethoscope, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface PrescriptionDetail {
  id: string;
  diagnosis: string;
  medicines: string;
  instructions: string | null;
  followUpDate: string | null;
  createdAt: string;
  patient: { name: string; age: number; gender: string; phone: string };
  doctor: { name: string; specialization: string; phone: string | null };
  appointment: {
    date: string;
    tokenNumber: number;
    clinic: { name: string; address: string | null; phone: string | null };
  };
}

interface Medicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export default function PrescriptionViewPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { data: rx, isLoading } = useQuery<PrescriptionDetail>({
    queryKey: ["prescription", id],
    queryFn: () => fetch(`/api/prescriptions/${id}`).then((r) => r.json()),
  });

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[600px]" />
      </div>
    );
  }

  if (!rx) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Prescription not found</p>
      </div>
    );
  }

  let medicines: Medicine[] = [];
  try {
    medicines = JSON.parse(rx.medicines);
  } catch {
    medicines = [];
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Action bar (hidden in print) */}
      <div className="no-print flex items-center justify-between mb-6">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="size-4 mr-2" />
          Back
        </Button>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => window.open(`/api/prescriptions/${id}/pdf`, "_blank")}
          >
            <FileDown className="size-4 mr-2" />
            PDF View
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="size-4 mr-2" />
            Print
          </Button>
        </div>
      </div>

      {/* Print-friendly prescription */}
      <div className="print-container bg-white border rounded-lg p-8 shadow-sm">
        {/* Header */}
        <div className="flex items-start justify-between border-b-2 border-primary pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary">
              <Stethoscope className="size-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-primary">
                {rx.appointment.clinic.name}
              </h1>
              {rx.appointment.clinic.address && (
                <p className="text-sm text-muted-foreground">{rx.appointment.clinic.address}</p>
              )}
              {rx.appointment.clinic.phone && (
                <p className="text-sm text-muted-foreground">Tel: {rx.appointment.clinic.phone}</p>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold">{rx.doctor.name}</p>
            <p className="text-sm text-muted-foreground">{rx.doctor.specialization}</p>
          </div>
        </div>

        {/* Patient Info */}
        <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div>
            <p className="text-xs text-muted-foreground">Patient Name</p>
            <p className="font-medium">{rx.patient.name}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Age / Gender</p>
            <p className="font-medium">{rx.patient.age}y / {rx.patient.gender}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Date</p>
            <p className="font-medium">
              {new Date(rx.appointment.date).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Token #</p>
            <p className="font-medium">{rx.appointment.tokenNumber}</p>
          </div>
        </div>

        {/* Diagnosis */}
        <div className="mb-6">
          <h3 className="text-sm font-bold uppercase text-muted-foreground mb-2">Diagnosis</h3>
          <p className="text-base font-medium">{rx.diagnosis}</p>
        </div>

        {/* Prescription symbol */}
        <div className="mb-4">
          <span className="text-2xl font-serif font-bold text-primary">Rx</span>
        </div>

        {/* Medicines Table */}
        <table className="w-full mb-6">
          <thead>
            <tr className="border-b-2 border-primary/20">
              <th className="text-left py-2 text-sm font-bold text-muted-foreground">#</th>
              <th className="text-left py-2 text-sm font-bold text-muted-foreground">Medicine</th>
              <th className="text-left py-2 text-sm font-bold text-muted-foreground">Dosage</th>
              <th className="text-left py-2 text-sm font-bold text-muted-foreground">Frequency</th>
              <th className="text-left py-2 text-sm font-bold text-muted-foreground">Duration</th>
            </tr>
          </thead>
          <tbody>
            {medicines.map((med, index) => (
              <tr key={index} className="border-b border-gray-100">
                <td className="py-3 text-sm">{index + 1}</td>
                <td className="py-3">
                  <p className="font-medium">{med.name}</p>
                  {med.instructions && (
                    <p className="text-xs text-muted-foreground italic">{med.instructions}</p>
                  )}
                </td>
                <td className="py-3 text-sm">{med.dosage}</td>
                <td className="py-3 text-sm">{med.frequency}</td>
                <td className="py-3 text-sm">{med.duration}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Instructions */}
        {rx.instructions && (
          <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="text-sm font-bold text-blue-700 mb-1">Instructions</h3>
            <p className="text-sm">{rx.instructions}</p>
          </div>
        )}

        {/* Follow-up */}
        {rx.followUpDate && (
          <div className="mb-6 p-3 bg-amber-50 rounded-lg border border-amber-200">
            <p className="text-sm">
              <strong>Follow-up Date:</strong>{" "}
              {new Date(rx.followUpDate).toLocaleDateString("en-IN", {
                weekday: "long",
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
        )}

        {/* Signature */}
        <div className="flex justify-end mt-12 pt-4">
          <div className="text-center">
            <div className="w-48 border-b border-gray-400 mb-2" />
            <p className="font-medium">{rx.doctor.name}</p>
            <p className="text-sm text-muted-foreground">{rx.doctor.specialization}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

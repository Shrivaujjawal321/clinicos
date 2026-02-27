"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Phone,
  Droplets,
  Calendar,
  FileText,
  AlertCircle,
  User,
  PenSquare,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

interface Appointment {
  id: string;
  tokenNumber: number;
  date: string;
  timeSlot: string | null;
  status: string;
  type: string;
  doctor: { name: string; specialization: string };
  prescription: {
    id: string;
    diagnosis: string;
    medicines: string;
    instructions: string | null;
  } | null;
}

interface PatientDetail {
  id: string;
  name: string;
  age: number;
  gender: string;
  phone: string;
  email: string | null;
  address: string | null;
  bloodGroup: string | null;
  allergies: string | null;
  medicalHistory: string | null;
  createdAt: string;
  appointments: Appointment[];
}

const statusConfig: Record<string, { label: string; className: string }> = {
  waiting: { label: "Waiting", className: "bg-amber-100 text-amber-700" },
  in_consultation: { label: "In Consultation", className: "bg-blue-100 text-blue-700" },
  completed: { label: "Completed", className: "bg-green-100 text-green-700" },
  cancelled: { label: "Cancelled", className: "bg-red-100 text-red-700" },
  no_show: { label: "No Show", className: "bg-gray-100 text-gray-700" },
};

export default function DoctorPatientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params.id as string;

  const { data: patient, isLoading } = useQuery<PatientDetail>({
    queryKey: ["patient", patientId],
    queryFn: () => fetch(`/api/patients/${patientId}`).then((r) => r.json()),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Patient not found</p>
      </div>
    );
  }

  // Find today's appointment that can be prescribed
  const today = new Date().toISOString().split("T")[0];
  const todayAppointment = patient.appointments.find((apt) => {
    const aptDate = new Date(apt.date).toISOString().split("T")[0];
    return aptDate === today && (apt.status === "in_consultation" || apt.status === "completed");
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{patient.name}</h1>
            <p className="text-sm text-muted-foreground">
              {patient.age}y, {patient.gender}
            </p>
          </div>
        </div>
        {todayAppointment && (
          <Button onClick={() => router.push(`/doctor/prescribe/${todayAppointment.id}`)}>
            <PenSquare className="size-4 mr-2" />
            Prescribe
          </Button>
        )}
      </div>

      {/* Patient Info */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="size-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Age / Gender</p>
                <p className="font-medium">{patient.age}y, {patient.gender}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <Phone className="size-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="font-medium">{patient.phone}</p>
              </div>
            </div>
            {patient.bloodGroup && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  <Droplets className="size-5 text-red-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Blood Group</p>
                  <p className="font-medium">{patient.bloodGroup}</p>
                </div>
              </div>
            )}
          </div>

          {(patient.allergies || patient.medicalHistory) && (
            <>
              <Separator className="my-4" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {patient.allergies && (
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <AlertCircle className="size-4 text-destructive" />
                      <p className="text-xs font-medium text-destructive">Allergies</p>
                    </div>
                    <p className="text-sm">{patient.allergies}</p>
                  </div>
                )}
                {patient.medicalHistory && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Medical History</p>
                    <p className="text-sm">{patient.medicalHistory}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Visit History with Prescriptions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="size-5" />
            Visit History & Prescriptions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {patient.appointments.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No visits yet</p>
          ) : (
            <div className="space-y-4">
              {patient.appointments.map((apt) => (
                <div key={apt.id} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-sm">
                        {apt.tokenNumber}
                      </div>
                      <div>
                        <p className="font-medium">
                          {new Date(apt.date).toLocaleDateString("en-IN", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                          {apt.timeSlot && ` at ${apt.timeSlot}`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {apt.doctor.name}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={statusConfig[apt.status]?.className || ""}>
                        {statusConfig[apt.status]?.label || apt.status}
                      </Badge>
                      {(apt.status === "in_consultation" || apt.status === "completed") && (
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => router.push(`/doctor/prescribe/${apt.id}`)}
                        >
                          <PenSquare className="size-3 mr-1" />
                          {apt.prescription ? "Edit Rx" : "Prescribe"}
                        </Button>
                      )}
                    </div>
                  </div>

                  {apt.prescription && (
                    <div className="mt-3 p-3 bg-blue-50 rounded-md border border-blue-200">
                      <div className="flex items-center gap-2 mb-1">
                        <FileText className="size-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-700">Prescription</span>
                      </div>
                      <p className="text-sm"><strong>Diagnosis:</strong> {apt.prescription.diagnosis}</p>
                      {apt.prescription.instructions && (
                        <p className="text-xs text-muted-foreground mt-1">{apt.prescription.instructions}</p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

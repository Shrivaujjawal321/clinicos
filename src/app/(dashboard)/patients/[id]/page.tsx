"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Phone,
  Mail,
  Droplets,
  Calendar,
  FileText,
  Receipt,
  AlertCircle,
  User,
  Brain,
  Clock,
  Sparkles,
  AlertTriangle,
  Lightbulb,
  Activity,
  IndianRupee,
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
  bill: {
    id: string;
    billNumber: string;
    total: number;
    status: string;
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

interface AISummary {
  summary: string;
  keyFindings: string[];
  riskFactors: string[];
  recommendations: string[];
  visitFrequency: string;
  totalSpent: number;
  generatedAt: string;
  disclaimer: string;
}

interface TimelineEvent {
  id: string;
  type: "appointment" | "prescription" | "bill";
  date: string;
  title: string;
  description: string;
  status?: string;
  metadata: Record<string, unknown>;
}

interface PatientHistory {
  timeline: TimelineEvent[];
  summary: {
    totalAppointments: number;
    completedAppointments: number;
    totalPrescriptions: number;
    totalBills: number;
    pendingBills: number;
    totalBilled: number;
    totalPaid: number;
  };
}

const statusConfig: Record<string, { label: string; className: string }> = {
  waiting: { label: "Waiting", className: "bg-amber-100 text-amber-700" },
  in_consultation: { label: "In Consultation", className: "bg-blue-100 text-blue-700" },
  completed: { label: "Completed", className: "bg-green-100 text-green-700" },
  cancelled: { label: "Cancelled", className: "bg-red-100 text-red-700" },
  no_show: { label: "No Show", className: "bg-gray-100 text-gray-700" },
};

const timelineTypeConfig: Record<string, { icon: typeof Calendar; color: string; bgColor: string }> = {
  appointment: { icon: Calendar, color: "text-blue-600", bgColor: "bg-blue-100" },
  prescription: { icon: FileText, color: "text-teal-600", bgColor: "bg-teal-100" },
  bill: { icon: Receipt, color: "text-green-600", bgColor: "bg-green-100" },
};

export default function PatientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params.id as string;
  const [showAISummary, setShowAISummary] = useState(false);
  const [activeTab, setActiveTab] = useState<"visits" | "timeline">("visits");

  const { data: patient, isLoading } = useQuery<PatientDetail>({
    queryKey: ["patient", patientId],
    queryFn: () => fetch(`/api/patients/${patientId}`).then((r) => r.json()),
  });

  const { data: aiSummary, isLoading: aiLoading } = useQuery<AISummary>({
    queryKey: ["patient-ai-summary", patientId],
    queryFn: () =>
      fetch(`/api/patients/${patientId}/ai-summary`).then((r) => r.json()),
    enabled: showAISummary,
  });

  const { data: historyData, isLoading: historyLoading } =
    useQuery<PatientHistory>({
      queryKey: ["patient-history", patientId],
      queryFn: () =>
        fetch(`/api/patients/${patientId}/history`).then((r) => r.json()),
      enabled: activeTab === "timeline",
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{patient.name}</h1>
            <p className="text-sm text-muted-foreground">
              Patient since{" "}
              {new Date(patient.createdAt).toLocaleDateString("en-IN")}
            </p>
          </div>
        </div>
        <Button
          variant={showAISummary ? "default" : "outline"}
          onClick={() => setShowAISummary(!showAISummary)}
          className="gap-2"
        >
          <Brain className="size-4" />
          AI Summary
        </Button>
      </div>

      {/* AI Summary Panel */}
      {showAISummary && (
        <Card className="border-purple-200 bg-purple-50/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="size-5 text-purple-600" />
              AI Clinical Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            {aiLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-3/5" />
              </div>
            ) : aiSummary ? (
              <div className="space-y-4">
                {/* Summary text */}
                <p className="text-sm leading-relaxed">{aiSummary.summary}</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Key Findings */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-1">
                      <Activity className="size-3" /> Key Findings
                    </h4>
                    <ul className="space-y-1">
                      {aiSummary.keyFindings.map((finding, i) => (
                        <li key={i} className="text-xs text-muted-foreground flex gap-1.5">
                          <span className="text-primary mt-0.5">&#8226;</span>
                          {finding}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Risk Factors */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-1">
                      <AlertTriangle className="size-3" /> Risk Factors
                    </h4>
                    {aiSummary.riskFactors.length > 0 ? (
                      <ul className="space-y-1">
                        {aiSummary.riskFactors.map((risk, i) => (
                          <li key={i} className="text-xs text-amber-700 flex gap-1.5">
                            <span className="mt-0.5">&#9888;</span>
                            {risk}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted-foreground">No risk factors identified</p>
                    )}
                  </div>

                  {/* Recommendations */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-1">
                      <Lightbulb className="size-3" /> Recommendations
                    </h4>
                    <ul className="space-y-1">
                      {aiSummary.recommendations.map((rec, i) => (
                        <li key={i} className="text-xs text-blue-700 flex gap-1.5">
                          <span className="mt-0.5">&#10148;</span>
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Stats row */}
                <div className="flex items-center gap-6 pt-2 border-t border-purple-200">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="size-3" />
                    Visit frequency: <span className="font-medium text-foreground">{aiSummary.visitFrequency}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <IndianRupee className="size-3" />
                    Total spent: <span className="font-medium text-foreground">Rs. {aiSummary.totalSpent.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                {/* Disclaimer */}
                <p className="text-[11px] text-muted-foreground italic border-t border-purple-200 pt-2">
                  {aiSummary.disclaimer}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Unable to generate summary
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Patient Info Card */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
                <User className="size-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Age / Gender</p>
                <p className="font-medium">
                  {patient.age}y, {patient.gender}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-100">
                <Phone className="size-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="font-medium">{patient.phone}</p>
              </div>
            </div>

            {patient.email && (
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-purple-100">
                  <Mail className="size-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium truncate">{patient.email}</p>
                </div>
              </div>
            )}

            {patient.bloodGroup && (
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-red-100">
                  <Droplets className="size-5 text-red-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Blood Group</p>
                  <p className="font-medium">{patient.bloodGroup}</p>
                </div>
              </div>
            )}
          </div>

          {(patient.allergies || patient.medicalHistory || patient.address) && (
            <>
              <Separator className="my-4" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {patient.allergies && (
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <AlertCircle className="size-4 text-destructive" />
                      <p className="text-xs font-medium text-destructive">
                        Allergies
                      </p>
                    </div>
                    <p className="text-sm">{patient.allergies}</p>
                  </div>
                )}
                {patient.medicalHistory && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">
                      Medical History
                    </p>
                    <p className="text-sm">{patient.medicalHistory}</p>
                  </div>
                )}
                {patient.address && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">
                      Address
                    </p>
                    <p className="text-sm">{patient.address}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Tab Switcher */}
      <div className="flex gap-1 p-1 bg-muted rounded-lg w-fit">
        <button
          onClick={() => setActiveTab("visits")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === "visits"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Visit History
        </button>
        <button
          onClick={() => setActiveTab("timeline")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === "timeline"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Medical Timeline
        </button>
      </div>

      {/* Visit History Tab */}
      {activeTab === "visits" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="size-5" />
              Visit History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {patient.appointments.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                No visits yet
              </p>
            ) : (
              <div className="space-y-4">
                {patient.appointments.map((apt) => (
                  <div key={apt.id} className="flex gap-4 p-4 border rounded-lg">
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                        {apt.tokenNumber}
                      </div>
                      <div className="w-px flex-1 bg-border mt-2" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div>
                          <p className="font-medium">
                            {new Date(apt.date).toLocaleDateString("en-IN", {
                              weekday: "short",
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                            {apt.timeSlot && ` at ${apt.timeSlot}`}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {apt.doctor.name} - {apt.doctor.specialization}
                          </p>
                        </div>
                        <Badge
                          className={
                            statusConfig[apt.status]?.className || ""
                          }
                        >
                          {statusConfig[apt.status]?.label || apt.status}
                        </Badge>
                      </div>

                      {apt.prescription && (
                        <div className="mt-3 p-3 bg-blue-50 rounded-md border border-blue-200">
                          <div className="flex items-center gap-2 mb-1">
                            <FileText className="size-4 text-blue-600" />
                            <span className="text-sm font-medium text-blue-700">
                              Prescription
                            </span>
                          </div>
                          <p className="text-sm">
                            <strong>Diagnosis:</strong>{" "}
                            {apt.prescription.diagnosis}
                          </p>
                          {apt.prescription.instructions && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {apt.prescription.instructions}
                            </p>
                          )}
                        </div>
                      )}

                      {apt.bill && (
                        <div className="mt-2 p-3 bg-green-50 rounded-md border border-green-200">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Receipt className="size-4 text-green-600" />
                              <span className="text-sm font-medium text-green-700">
                                Bill #{apt.bill.billNumber}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold">
                                Rs.{" "}
                                {apt.bill.total.toLocaleString("en-IN")}
                              </span>
                              <Badge
                                className={
                                  apt.bill.status === "paid"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-amber-100 text-amber-700"
                                }
                              >
                                {apt.bill.status}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Medical Timeline Tab */}
      {activeTab === "timeline" && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="size-5" />
                Medical History Timeline
              </CardTitle>
              {historyData?.summary && (
                <div className="flex gap-3">
                  <Badge variant="secondary" className="text-xs">
                    {historyData.summary.totalAppointments} visits
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {historyData.summary.totalPrescriptions} prescriptions
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    Rs. {historyData.summary.totalPaid.toLocaleString("en-IN")} paid
                  </Badge>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {historyLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-20" />
                ))}
              </div>
            ) : historyData?.timeline && historyData.timeline.length > 0 ? (
              <div className="relative">
                {/* Vertical timeline line */}
                <div className="absolute left-5 top-0 bottom-0 w-px bg-border" />

                <div className="space-y-4">
                  {historyData.timeline.map((event) => {
                    const config = timelineTypeConfig[event.type];
                    const Icon = config.icon;
                    return (
                      <div key={`${event.type}-${event.id}`} className="flex gap-4 relative">
                        {/* Timeline dot */}
                        <div
                          className={`w-10 h-10 rounded-full ${config.bgColor} flex items-center justify-center shrink-0 relative z-10`}
                        >
                          <Icon className={`size-4 ${config.color}`} />
                        </div>

                        {/* Event content */}
                        <div className="flex-1 min-w-0 pb-4">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-medium text-sm">
                                {event.title}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {event.description}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {event.status && (
                                <Badge
                                  className={`text-[10px] ${
                                    statusConfig[event.status]?.className ||
                                    (event.status === "paid"
                                      ? "bg-green-100 text-green-700"
                                      : event.status === "pending"
                                        ? "bg-amber-100 text-amber-700"
                                        : "")
                                  }`}
                                >
                                  {statusConfig[event.status]?.label ||
                                    event.status}
                                </Badge>
                              )}
                              <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                                {new Date(event.date).toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  }
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-center py-8 text-muted-foreground">
                No medical history available
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Printer,
  FileText,
  ShieldAlert,
  Loader2,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";

interface Medicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

interface AppointmentDetail {
  id: string;
  tokenNumber: number;
  date: string;
  timeSlot: string | null;
  status: string;
  patient: {
    id: string;
    name: string;
    age: number;
    gender: string;
    phone: string;
    bloodGroup: string | null;
    allergies: string | null;
    medicalHistory: string | null;
  };
  doctor: {
    id: string;
    name: string;
    specialization: string;
  };
  prescription: {
    id: string;
    diagnosis: string;
    medicines: string;
    instructions: string | null;
    followUpDate: string | null;
  } | null;
}

const emptyMedicine: Medicine = {
  name: "",
  dosage: "",
  frequency: "",
  duration: "",
  instructions: "",
};

const frequencyOptions = [
  "Once daily",
  "Twice daily",
  "Thrice daily",
  "Once daily at night",
  "Once daily before breakfast",
  "Twice daily after meals",
  "Thrice daily after meals",
  "Once weekly",
  "As needed (SOS)",
];

export default function PrescribePage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const appointmentId = params.appointmentId as string;

  const [diagnosis, setDiagnosis] = useState("");
  const [medicines, setMedicines] = useState<Medicine[]>([{ ...emptyMedicine }]);
  const [notes, setNotes] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [interactionResult, setInteractionResult] = useState<{
    hasInteractions: boolean;
    warnings: Array<{
      drug1: string;
      drug2: string;
      severity: "high" | "moderate" | "low";
      description: string;
    }>;
    disclaimer: string;
  } | null>(null);
  const [checkingInteractions, setCheckingInteractions] = useState(false);

  const checkDrugInteractions = async () => {
    const medNames = medicines
      .map((m) => m.name.trim())
      .filter((n) => n.length > 0);
    if (medNames.length < 2) return;

    setCheckingInteractions(true);
    try {
      const res = await fetch("/api/prescriptions/check-interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medicines: medNames }),
      });
      const data = await res.json();
      setInteractionResult(data);
    } catch {
      toast({ title: "Failed to check drug interactions", variant: "error" });
    } finally {
      setCheckingInteractions(false);
    }
  };

  const { data: appointment, isLoading } = useQuery<AppointmentDetail>({
    queryKey: ["appointment", appointmentId],
    queryFn: () => fetch(`/api/appointments/${appointmentId}`).then((r) => r.json()),
  });

  // Pre-fill if prescription exists
  useEffect(() => {
    if (appointment?.prescription) {
      const rx = appointment.prescription;
      setDiagnosis(rx.diagnosis);
      setNotes(rx.instructions || "");
      setFollowUpDate(rx.followUpDate ? rx.followUpDate.split("T")[0] : "");
      try {
        const meds = JSON.parse(rx.medicines);
        if (Array.isArray(meds) && meds.length > 0) {
          setMedicines(meds);
        }
      } catch {
        // Keep default
      }
    }
  }, [appointment]);

  const saveMutation = useMutation({
    mutationFn: () =>
      fetch("/api/prescriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId,
          patientId: appointment!.patient.id,
          doctorId: appointment!.doctor.id,
          diagnosis,
          medicines: JSON.stringify(medicines.filter((m) => m.name.trim())),
          instructions: notes || undefined,
          followUpDate: followUpDate || undefined,
        }),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to save prescription");
        return r.json();
      }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["appointment", appointmentId] });
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] });
      // Mock WhatsApp notification
      console.log(`[WhatsApp Mock] Prescription ready notification sent to ${appointment!.patient.name} - ${appointment!.patient.phone}`);
      toast({
        title: "Prescription saved",
        description: "Prescription has been saved successfully",
        variant: "success",
      });
    },
    onError: () => {
      toast({ title: "Failed to save prescription", variant: "error" });
    },
  });

  const addMedicine = () => {
    setMedicines([...medicines, { ...emptyMedicine }]);
  };

  const removeMedicine = (index: number) => {
    if (medicines.length > 1) {
      setMedicines(medicines.filter((_, i) => i !== index));
    }
  };

  const updateMedicine = (index: number, field: keyof Medicine, value: string) => {
    const updated = [...medicines];
    updated[index] = { ...updated[index], [field]: value };
    setMedicines(updated);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Appointment not found</p>
      </div>
    );
  }

  const validMedicines = medicines.filter((m) => m.name.trim());

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <FileText className="size-6" />
              {appointment.prescription ? "Edit Prescription" : "New Prescription"}
            </h1>
            <p className="text-sm text-muted-foreground">
              Token #{appointment.tokenNumber} |{" "}
              {new Date(appointment.date).toLocaleDateString("en-IN")}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {appointment.prescription && (
            <Button
              variant="outline"
              onClick={() => {
                const w = window.open(`/prescriptions/${appointment.prescription!.id}`, "_blank");
                if (w) w.onload = () => w.print();
              }}
            >
              <Printer className="size-4 mr-2" />
              Print
            </Button>
          )}
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={!diagnosis || validMedicines.length === 0 || saveMutation.isPending}
          >
            <Save className="size-4 mr-2" />
            {saveMutation.isPending ? "Saving..." : "Save Prescription"}
          </Button>
        </div>
      </div>

      {/* Patient Info Banner */}
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Patient</p>
              <p className="font-bold">{appointment.patient.name}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Age / Gender</p>
              <p className="font-medium">{appointment.patient.age}y, {appointment.patient.gender}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Phone</p>
              <p className="font-medium">{appointment.patient.phone}</p>
            </div>
            {appointment.patient.bloodGroup && (
              <div>
                <p className="text-xs text-muted-foreground">Blood Group</p>
                <p className="font-medium">{appointment.patient.bloodGroup}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-muted-foreground">Doctor</p>
              <p className="font-medium">{appointment.doctor.name}</p>
            </div>
          </div>
          {(appointment.patient.allergies || appointment.patient.medicalHistory) && (
            <>
              <Separator className="my-3" />
              <div className="flex gap-4 flex-wrap">
                {appointment.patient.allergies && (
                  <Badge variant="destructive" className="text-xs">
                    Allergies: {appointment.patient.allergies}
                  </Badge>
                )}
                {appointment.patient.medicalHistory && (
                  <Badge variant="secondary" className="text-xs">
                    History: {appointment.patient.medicalHistory}
                  </Badge>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Diagnosis */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Diagnosis</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Enter diagnosis (e.g., Upper Respiratory Tract Infection)"
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            className="text-base"
          />
        </CardContent>
      </Card>

      {/* Medicines */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">
              Medicines ({validMedicines.length})
            </CardTitle>
            <Button variant="outline" size="sm" onClick={addMedicine}>
              <Plus className="size-4 mr-1" />
              Add Medicine
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {medicines.map((med, index) => (
              <div key={index} className="p-4 border rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="text-xs">
                    Medicine #{index + 1}
                  </Badge>
                  {medicines.length > 1 && (
                    <Button
                      variant="ghost"
                      size="xs"
                      className="text-destructive hover:text-destructive"
                      onClick={() => removeMedicine(index)}
                    >
                      <Trash2 className="size-3 mr-1" />
                      Remove
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="text-xs">Medicine Name *</Label>
                    <Input
                      placeholder="e.g., Paracetamol"
                      value={med.name}
                      onChange={(e) => updateMedicine(index, "name", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Dosage *</Label>
                    <Input
                      placeholder="e.g., 500mg"
                      value={med.dosage}
                      onChange={(e) => updateMedicine(index, "dosage", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Frequency *</Label>
                    <Input
                      placeholder="e.g., Twice daily after meals"
                      value={med.frequency}
                      onChange={(e) => updateMedicine(index, "frequency", e.target.value)}
                      list={`freq-${index}`}
                    />
                    <datalist id={`freq-${index}`}>
                      {frequencyOptions.map((opt) => (
                        <option key={opt} value={opt} />
                      ))}
                    </datalist>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Duration *</Label>
                    <Input
                      placeholder="e.g., 5 days"
                      value={med.duration}
                      onChange={(e) => updateMedicine(index, "duration", e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Special Instructions</Label>
                  <Input
                    placeholder="e.g., Take with water, Take on empty stomach"
                    value={med.instructions}
                    onChange={(e) => updateMedicine(index, "instructions", e.target.value)}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Drug Interaction Checker */}
          {validMedicines.length >= 2 && (
            <div className="mt-4 pt-4 border-t">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium flex items-center gap-2">
                  <ShieldAlert className="size-4" />
                  Drug Interaction Check
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={checkDrugInteractions}
                  disabled={checkingInteractions}
                >
                  {checkingInteractions ? (
                    <>
                      <Loader2 className="size-3 mr-1 animate-spin" />
                      Checking...
                    </>
                  ) : (
                    "Check Interactions"
                  )}
                </Button>
              </div>

              {interactionResult && (
                <div className="space-y-2">
                  {interactionResult.hasInteractions ? (
                    <>
                      {interactionResult.warnings.map((warning, i) => (
                        <div
                          key={i}
                          className={`p-3 rounded-lg border text-sm ${
                            warning.severity === "high"
                              ? "bg-red-50 border-red-200"
                              : warning.severity === "moderate"
                                ? "bg-amber-50 border-amber-200"
                                : "bg-blue-50 border-blue-200"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <AlertTriangle
                              className={`size-4 ${
                                warning.severity === "high"
                                  ? "text-red-600"
                                  : warning.severity === "moderate"
                                    ? "text-amber-600"
                                    : "text-blue-600"
                              }`}
                            />
                            <span className="font-medium">
                              {warning.drug1} + {warning.drug2}
                            </span>
                            <Badge
                              className={`text-[10px] ${
                                warning.severity === "high"
                                  ? "bg-red-100 text-red-700"
                                  : warning.severity === "moderate"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-blue-100 text-blue-700"
                              }`}
                            >
                              {warning.severity}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground ml-6">
                            {warning.description}
                          </p>
                        </div>
                      ))}
                      <p className="text-[11px] text-muted-foreground italic">
                        {interactionResult.disclaimer}
                      </p>
                    </>
                  ) : (
                    <div className="p-3 rounded-lg bg-green-50 border border-green-200 flex items-center gap-2">
                      <CheckCircle2 className="size-4 text-green-600" />
                      <span className="text-sm text-green-700">
                        No interactions found between the prescribed medicines.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Additional Notes & Follow-up */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Additional Notes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Notes / Instructions for Patient</Label>
            <Textarea
              placeholder="Rest well. Drink plenty of fluids. Avoid cold foods."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>Follow-up Date</Label>
            <Input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              className="w-48"
            />
          </div>
        </CardContent>
      </Card>

      {/* Bottom Save Bar */}
      <div className="flex justify-end gap-3 pb-6">
        <Button variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button
          size="lg"
          onClick={() => saveMutation.mutate()}
          disabled={!diagnosis || validMedicines.length === 0 || saveMutation.isPending}
        >
          <Save className="size-4 mr-2" />
          {saveMutation.isPending ? "Saving..." : "Save Prescription"}
        </Button>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ArrowLeft, Calendar, Clock, Check } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";

interface Doctor {
  id: string;
  name: string;
  specialization: string;
  consultationFee: number;
}

interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  phone: string;
}

interface SlotData {
  slots: string[];
  bookedSlots: string[];
}

const ALL_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30",
];

export default function NewAppointmentPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];

  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [selectedPatient, setSelectedPatient] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [appointmentType, setAppointmentType] = useState("consultation");
  const [notes, setNotes] = useState("");

  const { data: doctors } = useQuery<Doctor[]>({
    queryKey: ["doctors"],
    queryFn: () => fetch("/api/doctors").then((r) => r.json()),
  });

  const { data: patients } = useQuery<Patient[]>({
    queryKey: ["patients-search", patientSearch],
    queryFn: () =>
      fetch(`/api/patients?search=${patientSearch}&limit=20`).then((r) => r.json()),
  });

  const { data: slotsData, isLoading: slotsLoading } = useQuery<SlotData>({
    queryKey: ["slots", selectedDate, selectedDoctor],
    queryFn: () =>
      fetch(`/api/appointments/slots?date=${selectedDate}&doctorId=${selectedDoctor}`).then((r) => r.json()),
    enabled: !!selectedDate && !!selectedDoctor,
  });

  const bookMutation = useMutation({
    mutationFn: () =>
      fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selectedPatient,
          doctorId: selectedDoctor,
          date: selectedDate,
          timeSlot: selectedSlot,
          type: appointmentType,
          notes: notes || undefined,
        }),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to book appointment");
        return r.json();
      }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["queue"] });
      toast({
        title: "Appointment booked!",
        description: `Token #${data.tokenNumber} assigned for ${data.patient.name}`,
        variant: "success",
      });
      // Mock WhatsApp notification
      console.log(`[WhatsApp Mock] Appointment confirmation sent to ${data.patient.name} - Token #${data.tokenNumber} on ${selectedDate} at ${selectedSlot} with ${data.doctor.name}`);
      router.push("/appointments");
    },
    onError: () => {
      toast({ title: "Failed to book appointment", variant: "error" });
    },
  });

  const selectedDoctorInfo = doctors?.find((d) => d.id === selectedDoctor);
  const selectedPatientInfo = patients?.find((p) => p.id === selectedPatient);
  const bookedSlots = slotsData?.bookedSlots || [];

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="size-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Calendar className="size-6" />
            New Appointment
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Date & Doctor */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">1. Select Date & Doctor</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setSelectedSlot("");
                    }}
                    min={today}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Doctor *</Label>
                  <Select
                    value={selectedDoctor}
                    onValueChange={(v) => {
                      setSelectedDoctor(v);
                      setSelectedSlot("");
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select doctor" />
                    </SelectTrigger>
                    <SelectContent>
                      {doctors?.map((doc) => (
                        <SelectItem key={doc.id} value={doc.id}>
                          {doc.name} - {doc.specialization} (Rs. {doc.consultationFee})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Time Slots */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="size-4" />
                2. Select Time Slot
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!selectedDoctor || !selectedDate ? (
                <p className="text-center py-8 text-muted-foreground">
                  Please select a date and doctor first
                </p>
              ) : slotsLoading ? (
                <div className="grid grid-cols-4 gap-2">
                  {[...Array(8)].map((_, i) => (
                    <Skeleton key={i} className="h-10" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {ALL_SLOTS.map((slot) => {
                    const isBooked = bookedSlots.includes(slot);
                    const isSelected = selectedSlot === slot;
                    return (
                      <button
                        key={slot}
                        disabled={isBooked}
                        onClick={() => setSelectedSlot(slot)}
                        className={`
                          py-2 px-3 rounded-lg border text-sm font-medium transition-all
                          ${isBooked
                            ? "bg-red-50 border-red-200 text-red-400 cursor-not-allowed line-through"
                            : isSelected
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-card hover:bg-accent hover:border-primary/50 border-border"
                          }
                        `}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="flex gap-4 mt-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded bg-card border" /> Available
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded bg-primary" /> Selected
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded bg-red-50 border-red-200 border" /> Booked
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Patient */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">3. Select Patient</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="Search patients by name or phone..."
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
              />
              {patients && patients.length > 0 && (
                <div className="max-h-48 overflow-y-auto border rounded-lg divide-y">
                  {patients.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPatient(p.id)}
                      className={`w-full text-left px-4 py-3 text-sm hover:bg-accent transition-colors flex items-center justify-between ${
                        selectedPatient === p.id ? "bg-primary/10" : ""
                      }`}
                    >
                      <div>
                        <span className="font-medium">{p.name}</span>
                        <span className="text-muted-foreground ml-2">
                          {p.age}y, {p.gender} - {p.phone}
                        </span>
                      </div>
                      {selectedPatient === p.id && (
                        <Check className="size-4 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Appointment Type</Label>
                  <Select value={appointmentType} onValueChange={setAppointmentType}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="consultation">Consultation</SelectItem>
                      <SelectItem value="follow_up">Follow Up</SelectItem>
                      <SelectItem value="procedure">Procedure</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any notes for this appointment"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Summary */}
        <div>
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle className="text-base">Booking Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date</span>
                  <span className="font-medium">
                    {selectedDate ? new Date(selectedDate + "T00:00:00").toLocaleDateString("en-IN") : "-"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Doctor</span>
                  <span className="font-medium">{selectedDoctorInfo?.name || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Time</span>
                  <span className="font-medium">{selectedSlot || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Patient</span>
                  <span className="font-medium">{selectedPatientInfo?.name || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <Badge variant="outline" className="capitalize text-xs">
                    {appointmentType.replace("_", " ")}
                  </Badge>
                </div>
                {selectedDoctorInfo && (
                  <div className="flex justify-between pt-2 border-t">
                    <span className="text-muted-foreground">Consultation Fee</span>
                    <span className="font-bold">Rs. {selectedDoctorInfo.consultationFee}</span>
                  </div>
                )}
              </div>

              <Button
                className="w-full"
                size="lg"
                onClick={() => bookMutation.mutate()}
                disabled={
                  !selectedPatient ||
                  !selectedDoctor ||
                  !selectedDate ||
                  !selectedSlot ||
                  bookMutation.isPending
                }
              >
                {bookMutation.isPending ? "Booking..." : "Book Appointment"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

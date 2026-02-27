"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Calendar, Plus, Bell } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";

interface Doctor {
  id: string;
  name: string;
  specialization: string;
}

interface AppointmentListItem {
  id: string;
  tokenNumber: number;
  date: string;
  timeSlot: string | null;
  status: string;
  type: string;
  patient: { id: string; name: string; phone: string; age: number; gender: string };
  doctor: { id: string; name: string; specialization: string };
  prescription: { id: string } | null;
  bill: { id: string } | null;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  waiting: { label: "Waiting", className: "bg-amber-100 text-amber-700" },
  in_consultation: { label: "In Consultation", className: "bg-blue-100 text-blue-700" },
  completed: { label: "Completed", className: "bg-green-100 text-green-700" },
  cancelled: { label: "Cancelled", className: "bg-red-100 text-red-700" },
  no_show: { label: "No Show", className: "bg-gray-100 text-gray-700" },
};

export default function AppointmentsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedDoctor, setSelectedDoctor] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [sendingReminder, setSendingReminder] = useState<string | null>(null);

  const sendReminder = async (appointmentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSendingReminder(appointmentId);
    try {
      const res = await fetch(`/api/appointments/${appointmentId}/remind`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          title: "Reminder sent",
          description: data.message,
          variant: "success",
        });
      } else {
        toast({
          title: "Cannot send reminder",
          description: data.error,
          variant: "error",
        });
      }
    } catch {
      toast({ title: "Failed to send reminder", variant: "error" });
    } finally {
      setSendingReminder(null);
    }
  };

  const { data: doctors } = useQuery<Doctor[]>({
    queryKey: ["doctors"],
    queryFn: () => fetch("/api/doctors").then((r) => r.json()),
  });

  const { data: appointments, isLoading } = useQuery<AppointmentListItem[]>({
    queryKey: ["appointments", selectedDate, selectedDoctor, selectedStatus],
    queryFn: () => {
      const params = new URLSearchParams();
      if (selectedDate) params.set("date", selectedDate);
      if (selectedDoctor !== "all") params.set("doctorId", selectedDoctor);
      if (selectedStatus !== "all") params.set("status", selectedStatus);
      return fetch(`/api/appointments?${params.toString()}`).then((r) => r.json());
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Calendar className="size-6" />
            Appointments
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage patient appointments
          </p>
        </div>
        <Button onClick={() => router.push("/appointments/new")}>
          <Plus className="size-4 mr-1" />
          New Appointment
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-44"
              />
            </div>
            <div className="space-y-2">
              <Label>Doctor</Label>
              <Select value={selectedDoctor} onValueChange={setSelectedDoctor}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="All Doctors" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Doctors</SelectItem>
                  {doctors?.map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>
                      {doc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="waiting">Waiting</SelectItem>
                  <SelectItem value="in_consultation">In Consultation</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="no_show">No Show</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Appointments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {selectedDate === today ? "Today's" : new Date(selectedDate).toLocaleDateString("en-IN")} Appointments
            {appointments && ` (${appointments.length})`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">Token</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Rx</TableHead>
                  <TableHead>Bill</TableHead>
                  <TableHead className="w-20">Remind</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments?.map((apt) => (
                  <TableRow key={apt.id} className="cursor-pointer" onClick={() => router.push(`/patients/${apt.patient.id}`)}>
                    <TableCell>
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-sm">
                        {apt.tokenNumber}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{apt.patient.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {apt.patient.age}y, {apt.patient.gender}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm">{apt.doctor.name}</p>
                        <p className="text-xs text-muted-foreground">{apt.doctor.specialization}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{apt.timeSlot || "-"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize text-xs">
                        {apt.type.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={statusConfig[apt.status]?.className || ""}>
                        {statusConfig[apt.status]?.label || apt.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {apt.prescription ? (
                        <Badge className="bg-blue-100 text-blue-700 text-xs">Yes</Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {apt.bill ? (
                        <Badge className="bg-green-100 text-green-700 text-xs">Yes</Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {apt.status === "waiting" ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={sendingReminder === apt.id}
                          onClick={(e) => sendReminder(apt.id, e)}
                          title="Send reminder"
                        >
                          <Bell className={`size-4 ${sendingReminder === apt.id ? "animate-pulse" : ""}`} />
                        </Button>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {(!appointments || appointments.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No appointments found for the selected filters
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

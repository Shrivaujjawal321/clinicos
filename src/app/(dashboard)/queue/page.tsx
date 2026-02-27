"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import {
  ListOrdered,
  Play,
  CheckCircle2,
  XCircle,
  UserPlus,
  SkipForward,
  Clock,
  RefreshCw,
} from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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

interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  phone: string;
}

interface Doctor {
  id: string;
  name: string;
  specialization: string;
  consultationFee: number;
}

interface QueueAppointment {
  id: string;
  tokenNumber: number;
  date: string;
  timeSlot: string | null;
  status: string;
  type: string;
  notes: string | null;
  patient: Patient;
  doctor: Doctor;
  createdAt: string;
}

interface QueueData {
  appointments: QueueAppointment[];
  currentToken: number | null;
  currentPatient: string | null;
  currentDoctor: string | null;
  nextToken: number | null;
}

const statusConfig: Record<
  string,
  { label: string; className: string }
> = {
  waiting: { label: "Waiting", className: "bg-amber-100 text-amber-700" },
  in_consultation: {
    label: "In Consultation",
    className: "bg-blue-100 text-blue-700",
  },
  completed: { label: "Completed", className: "bg-green-100 text-green-700" },
  cancelled: { label: "Cancelled", className: "bg-red-100 text-red-700" },
  no_show: { label: "No Show", className: "bg-gray-100 text-gray-700" },
};

export default function QueuePage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [newPatientMode, setNewPatientMode] = useState(false);
  const [newPatient, setNewPatient] = useState({
    name: "",
    age: "",
    gender: "Male",
    phone: "",
  });

  const isDoctor = session?.user?.role === "doctor";

  const { data: queueData, isLoading } = useQuery<QueueData>({
    queryKey: ["queue"],
    queryFn: () => fetch("/api/queue").then((r) => r.json()),
    refetchInterval: 30000,
  });

  const { data: doctors } = useQuery<Doctor[]>({
    queryKey: ["doctors"],
    queryFn: () => fetch("/api/doctors").then((r) => r.json()),
  });

  const { data: patients } = useQuery<Patient[]>({
    queryKey: ["patients-search", patientSearch],
    queryFn: () =>
      fetch(`/api/patients?search=${patientSearch}&limit=10`).then((r) =>
        r.json()
      ),
    enabled: walkInOpen,
  });

  const callNextMutation = useMutation({
    mutationFn: () =>
      fetch("/api/queue/next", { method: "POST" }).then((r) => r.json()),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["queue"] });
      if (data.appointment) {
        toast({
          title: "Next patient called",
          description: `Token #${data.appointment.tokenNumber} - ${data.appointment.patient.name}`,
          variant: "success",
        });
      } else {
        toast({
          title: "Queue empty",
          description: "No more patients in queue",
          variant: "info",
        });
      }
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      fetch(`/api/queue/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }).then((r) => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["queue"] });
      toast({ title: "Status updated", variant: "success" });
    },
  });

  const addWalkInMutation = useMutation({
    mutationFn: async (data: {
      patientId: string;
      doctorId: string;
    }) => {
      const today = new Date().toISOString().split("T")[0];
      return fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: data.patientId,
          doctorId: data.doctorId,
          date: today,
          type: "consultation",
        }),
      }).then((r) => r.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["queue"] });
      setWalkInOpen(false);
      setSelectedPatient("");
      setSelectedDoctor("");
      toast({
        title: "Walk-in added",
        description: `Token #${data.tokenNumber} assigned`,
        variant: "success",
      });
    },
  });

  const createPatientAndAddMutation = useMutation({
    mutationFn: async () => {
      const patientRes = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newPatient.name,
          age: parseInt(newPatient.age),
          gender: newPatient.gender,
          phone: newPatient.phone,
        }),
      });
      const patient = await patientRes.json();
      if (!patientRes.ok) throw new Error(patient.error);

      const today = new Date().toISOString().split("T")[0];
      const aptRes = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: patient.id,
          doctorId: selectedDoctor,
          date: today,
          type: "consultation",
        }),
      });
      return aptRes.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["queue"] });
      queryClient.invalidateQueries({ queryKey: ["patients-search"] });
      setWalkInOpen(false);
      setNewPatientMode(false);
      setNewPatient({ name: "", age: "", gender: "Male", phone: "" });
      setSelectedDoctor("");
      toast({
        title: "Patient registered and added to queue",
        description: `Token #${data.tokenNumber}`,
        variant: "success",
      });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "error" });
    },
  });

  const waitingCount =
    queueData?.appointments?.filter((a) => a.status === "waiting").length || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ListOrdered className="size-6" />
            Patient Queue
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Today&apos;s queue management
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              queryClient.invalidateQueries({ queryKey: ["queue"] })
            }
          >
            <RefreshCw className="size-4 mr-1" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setWalkInOpen(true)}>
            <UserPlus className="size-4 mr-1" />
            Add Walk-in
          </Button>
        </div>
      </div>

      {/* Current Token Display */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-2 border-primary/30 bg-gradient-to-r from-primary/5 to-primary/10">
          <CardContent className="pt-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                  Current Token
                </p>
                <p className="text-6xl font-bold text-primary mt-1">
                  {queueData?.currentToken || "--"}
                </p>
                {queueData?.currentPatient && (
                  <div className="mt-2">
                    <p className="text-lg font-medium">
                      {queueData.currentPatient}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      with {queueData.currentDoctor}
                    </p>
                  </div>
                )}
              </div>
              {(isDoctor || session?.user?.role === "admin") && (
                <Button
                  size="lg"
                  onClick={() => callNextMutation.mutate()}
                  disabled={callNextMutation.isPending || waitingCount === 0}
                  className="h-14 px-6"
                >
                  <SkipForward className="size-5 mr-2" />
                  Call Next
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-0">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Waiting</span>
                <Badge className="bg-amber-100 text-amber-700">
                  {queueData?.appointments?.filter(
                    (a) => a.status === "waiting"
                  ).length || 0}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">
                  In Consultation
                </span>
                <Badge className="bg-blue-100 text-blue-700">
                  {queueData?.appointments?.filter(
                    (a) => a.status === "in_consultation"
                  ).length || 0}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Completed</span>
                <Badge className="bg-green-100 text-green-700">
                  {queueData?.appointments?.filter(
                    (a) => a.status === "completed"
                  ).length || 0}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total</span>
                <Badge variant="outline">
                  {queueData?.appointments?.length || 0}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Queue Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Today&apos;s Queue</CardTitle>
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
                  <TableHead>Status</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead className="w-16">Est. Wait</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queueData?.appointments?.map((apt) => {
                  const waitingBefore =
                    queueData.appointments.filter(
                      (a) =>
                        a.status === "waiting" &&
                        a.tokenNumber < apt.tokenNumber
                    ).length;
                  const estimatedWait =
                    apt.status === "waiting"
                      ? `~${waitingBefore * 15} min`
                      : "-";

                  return (
                    <TableRow key={apt.id}>
                      <TableCell>
                        <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary font-bold text-lg">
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
                          <p className="text-xs text-muted-foreground">
                            {apt.doctor.specialization}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            statusConfig[apt.status]?.className || ""
                          }
                        >
                          {statusConfig[apt.status]?.label || apt.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">
                        {apt.timeSlot || "-"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {estimatedWait !== "-" && (
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            {estimatedWait}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          {apt.status === "waiting" && (
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() =>
                                updateStatusMutation.mutate({
                                  id: apt.id,
                                  status: "in_consultation",
                                })
                              }
                            >
                              <Play className="size-3 mr-1" />
                              Start
                            </Button>
                          )}
                          {apt.status === "in_consultation" && (
                            <Button
                              size="xs"
                              onClick={() =>
                                updateStatusMutation.mutate({
                                  id: apt.id,
                                  status: "completed",
                                })
                              }
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle2 className="size-3 mr-1" />
                              Complete
                            </Button>
                          )}
                          {(apt.status === "waiting" ||
                            apt.status === "in_consultation") && (
                            <Button
                              size="xs"
                              variant="ghost"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() =>
                                updateStatusMutation.mutate({
                                  id: apt.id,
                                  status: "no_show",
                                })
                              }
                            >
                              <XCircle className="size-3" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {(!queueData?.appointments ||
                  queueData.appointments.length === 0) && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No appointments in today&apos;s queue
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Walk-in Dialog */}
      <Dialog open={walkInOpen} onOpenChange={setWalkInOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Walk-in Patient</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {!newPatientMode ? (
              <>
                <div className="space-y-2">
                  <Label>Search Patient</Label>
                  <Input
                    placeholder="Search by name or phone..."
                    value={patientSearch}
                    onChange={(e) => setPatientSearch(e.target.value)}
                  />
                  {patients && patients.length > 0 && (
                    <div className="max-h-40 overflow-y-auto border rounded-md">
                      {patients.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setSelectedPatient(p.id)}
                          className={`w-full text-left px-3 py-2 text-sm hover:bg-accent transition-colors ${
                            selectedPatient === p.id
                              ? "bg-primary/10 text-primary"
                              : ""
                          }`}
                        >
                          <span className="font-medium">{p.name}</span>
                          <span className="text-muted-foreground ml-2">
                            {p.age}y, {p.gender} - {p.phone}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setNewPatientMode(true)}
                >
                  <UserPlus className="size-4 mr-1" />
                  Register New Patient
                </Button>
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label className="text-base font-medium">
                    New Patient
                  </Label>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setNewPatientMode(false)}
                  >
                    Back to search
                  </Button>
                </div>
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input
                    value={newPatient.name}
                    onChange={(e) =>
                      setNewPatient({ ...newPatient, name: e.target.value })
                    }
                    placeholder="Patient name"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label>Age</Label>
                    <Input
                      type="number"
                      value={newPatient.age}
                      onChange={(e) =>
                        setNewPatient({ ...newPatient, age: e.target.value })
                      }
                      placeholder="Age"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Gender</Label>
                    <Select
                      value={newPatient.gender}
                      onValueChange={(v) =>
                        setNewPatient({ ...newPatient, gender: v })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Male">Male</SelectItem>
                        <SelectItem value="Female">Female</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input
                    value={newPatient.phone}
                    onChange={(e) =>
                      setNewPatient({ ...newPatient, phone: e.target.value })
                    }
                    placeholder="Phone number"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label>Doctor</Label>
              <Select
                value={selectedDoctor}
                onValueChange={setSelectedDoctor}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select doctor" />
                </SelectTrigger>
                <SelectContent>
                  {doctors?.map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>
                      {doc.name} - {doc.specialization}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setWalkInOpen(false);
                setNewPatientMode(false);
              }}
            >
              Cancel
            </Button>
            {newPatientMode ? (
              <Button
                onClick={() => createPatientAndAddMutation.mutate()}
                disabled={
                  !newPatient.name ||
                  !newPatient.age ||
                  !newPatient.phone ||
                  !selectedDoctor ||
                  createPatientAndAddMutation.isPending
                }
              >
                {createPatientAndAddMutation.isPending
                  ? "Adding..."
                  : "Register & Add to Queue"}
              </Button>
            ) : (
              <Button
                onClick={() =>
                  addWalkInMutation.mutate({
                    patientId: selectedPatient,
                    doctorId: selectedDoctor,
                  })
                }
                disabled={
                  !selectedPatient ||
                  !selectedDoctor ||
                  addWalkInMutation.isPending
                }
              >
                {addWalkInMutation.isPending
                  ? "Adding..."
                  : "Add to Queue"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

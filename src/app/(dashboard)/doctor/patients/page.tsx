"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Search, Users, Stethoscope } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";

interface QueueAppointment {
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
  };
  doctor: { id: string; name: string; specialization: string };
}

interface PatientListItem {
  id: string;
  name: string;
  age: number;
  gender: string;
  phone: string;
  bloodGroup: string | null;
  appointments: Array<{ date: string }>;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  waiting: { label: "Waiting", className: "bg-amber-100 text-amber-700" },
  in_consultation: { label: "In Consultation", className: "bg-blue-100 text-blue-700" },
  completed: { label: "Completed", className: "bg-green-100 text-green-700" },
  cancelled: { label: "Cancelled", className: "bg-red-100 text-red-700" },
  no_show: { label: "No Show", className: "bg-gray-100 text-gray-700" },
};

export default function DoctorPatientsPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("today");

  const { data: queueData, isLoading: queueLoading } = useQuery<{
    appointments: QueueAppointment[];
  }>({
    queryKey: ["queue"],
    queryFn: () => fetch("/api/queue").then((r) => r.json()),
    refetchInterval: 30000,
  });

  const { data: patients, isLoading: patientsLoading } = useQuery<PatientListItem[]>({
    queryKey: ["patients", search],
    queryFn: () =>
      fetch(`/api/patients?search=${search}`).then((r) => r.json()),
    enabled: activeTab === "all",
  });

  // Filter queue to only this doctor's patients
  const myAppointments = queueData?.appointments?.filter((apt) => {
    // If the session user is a doctor, filter by their associated doctor ID
    return true; // Show all for now, API already filters by clinic
  }) || [];

  const activeAppointments = myAppointments.filter(
    (a) => a.status === "waiting" || a.status === "in_consultation"
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Stethoscope className="size-6" />
          My Patients
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {session?.user?.name} - Today&apos;s patients and search
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="today">
            Today&apos;s Queue
            {activeAppointments.length > 0 && (
              <Badge className="ml-2 bg-primary text-primary-foreground text-xs">
                {activeAppointments.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="all">All Patients</TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Today&apos;s Patients</CardTitle>
            </CardHeader>
            <CardContent>
              {queueLoading ? (
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-16" />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {myAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="flex items-center gap-4 p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                    >
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-lg">
                        {apt.tokenNumber}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{apt.patient.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {apt.patient.age}y, {apt.patient.gender} | {apt.patient.phone}
                        </p>
                      </div>
                      <Badge className={statusConfig[apt.status]?.className || ""}>
                        {statusConfig[apt.status]?.label || apt.status}
                      </Badge>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => router.push(`/doctor/patients/${apt.patient.id}`)}
                        >
                          View
                        </Button>
                        {(apt.status === "in_consultation" || apt.status === "completed") && (
                          <Button
                            size="sm"
                            onClick={() => router.push(`/doctor/prescribe/${apt.id}`)}
                          >
                            Prescribe
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                  {myAppointments.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      No patients in today&apos;s queue
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="all" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Search patients..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {patientsLoading ? (
                <div className="space-y-2">
                  {[...Array(8)].map((_, i) => (
                    <Skeleton key={i} className="h-12" />
                  ))}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Age</TableHead>
                      <TableHead>Gender</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Blood Group</TableHead>
                      <TableHead>Last Visit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {patients?.map((patient) => (
                      <TableRow
                        key={patient.id}
                        className="cursor-pointer"
                        onClick={() => router.push(`/doctor/patients/${patient.id}`)}
                      >
                        <TableCell className="font-medium text-primary hover:underline">
                          {patient.name}
                        </TableCell>
                        <TableCell>{patient.age}y</TableCell>
                        <TableCell>{patient.gender}</TableCell>
                        <TableCell>{patient.phone}</TableCell>
                        <TableCell>
                          {patient.bloodGroup ? (
                            <Badge variant="outline">{patient.bloodGroup}</Badge>
                          ) : "-"}
                        </TableCell>
                        <TableCell>
                          {patient.appointments?.[0]?.date
                            ? new Date(patient.appointments[0].date).toLocaleDateString("en-IN")
                            : "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!patients || patients.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          {search ? "No patients found" : "No patients registered"}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

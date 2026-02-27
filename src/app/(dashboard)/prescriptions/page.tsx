"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { FileText, Printer, Eye } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

interface PrescriptionListItem {
  id: string;
  diagnosis: string;
  medicines: string;
  instructions: string | null;
  followUpDate: string | null;
  createdAt: string;
  patient: { id: string; name: string; age: number; gender: string };
  doctor: { id: string; name: string; specialization: string };
  appointment: { id: string; date: string; tokenNumber: number };
}

export default function PrescriptionsPage() {
  const router = useRouter();

  const { data: prescriptions, isLoading } = useQuery<PrescriptionListItem[]>({
    queryKey: ["prescriptions"],
    queryFn: () => fetch("/api/prescriptions").then((r) => r.json()),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FileText className="size-6" />
          Prescriptions
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          View and manage prescriptions
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Recent Prescriptions {prescriptions && `(${prescriptions.length})`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Diagnosis</TableHead>
                  <TableHead>Medicines</TableHead>
                  <TableHead>Follow-up</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prescriptions?.map((rx) => {
                  let medicineCount = 0;
                  try {
                    medicineCount = JSON.parse(rx.medicines).length;
                  } catch {
                    medicineCount = 0;
                  }

                  return (
                    <TableRow key={rx.id}>
                      <TableCell className="text-sm">
                        {new Date(rx.appointment.date).toLocaleDateString("en-IN")}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p
                            className="font-medium text-primary hover:underline cursor-pointer"
                            onClick={() => router.push(`/patients/${rx.patient.id}`)}
                          >
                            {rx.patient.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {rx.patient.age}y, {rx.patient.gender}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{rx.doctor.name}</TableCell>
                      <TableCell>
                        <span className="text-sm">{rx.diagnosis}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {medicineCount} medicines
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">
                        {rx.followUpDate
                          ? new Date(rx.followUpDate).toLocaleDateString("en-IN")
                          : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => router.push(`/prescriptions/${rx.id}`)}
                          >
                            <Eye className="size-3 mr-1" />
                            View
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              const w = window.open(`/prescriptions/${rx.id}`, "_blank");
                              if (w) {
                                w.onload = () => w.print();
                              }
                            }}
                          >
                            <Printer className="size-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {(!prescriptions || prescriptions.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No prescriptions found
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

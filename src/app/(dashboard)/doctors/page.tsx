"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  UserCog,
  Plus,
  Edit,
  Stethoscope,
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";

interface Doctor {
  id: string;
  name: string;
  specialization: string;
  qualification: string | null;
  phone: string | null;
  consultationFee: number;
  createdAt: string;
}

export default function DoctorsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [form, setForm] = useState({
    name: "",
    specialization: "",
    qualification: "",
    phone: "",
    consultationFee: "500",
  });

  const { data: doctors, isLoading } = useQuery<Doctor[]>({
    queryKey: ["doctors"],
    queryFn: () => fetch("/api/doctors").then((r) => r.json()),
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof form) =>
      fetch("/api/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          consultationFee: parseFloat(data.consultationFee),
        }),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to create doctor");
        return r.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctors"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: "Doctor added successfully", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to add doctor", variant: "error" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: typeof form & { id: string }) =>
      fetch(`/api/doctors/${data.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          specialization: data.specialization,
          qualification: data.qualification,
          phone: data.phone,
          consultationFee: parseFloat(data.consultationFee),
        }),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to update doctor");
        return r.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctors"] });
      setDialogOpen(false);
      setEditingDoctor(null);
      resetForm();
      toast({ title: "Doctor updated successfully", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to update doctor", variant: "error" });
    },
  });

  const resetForm = () => {
    setForm({
      name: "",
      specialization: "",
      qualification: "",
      phone: "",
      consultationFee: "500",
    });
  };

  const openEdit = (doctor: Doctor) => {
    setEditingDoctor(doctor);
    setForm({
      name: doctor.name,
      specialization: doctor.specialization,
      qualification: doctor.qualification || "",
      phone: doctor.phone || "",
      consultationFee: String(doctor.consultationFee),
    });
    setDialogOpen(true);
  };

  const openCreate = () => {
    setEditingDoctor(null);
    resetForm();
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <UserCog className="size-6" />
            Doctors
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage clinic doctors
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4 mr-1" />
          Add Doctor
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors?.map((doctor) => (
            <Card key={doctor.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 shrink-0">
                    <Stethoscope className="size-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-lg">{doctor.name}</h3>
                    <p className="text-sm text-muted-foreground">{doctor.specialization}</p>
                    {doctor.qualification && (
                      <p className="text-xs text-muted-foreground">{doctor.qualification}</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm">
                  {doctor.phone && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Phone</span>
                      <span>{doctor.phone}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Consultation Fee</span>
                    <span className="font-bold text-primary">Rs. {doctor.consultationFee}</span>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-4"
                  onClick={() => openEdit(doctor)}
                >
                  <Edit className="size-4 mr-1" />
                  Edit
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Doctor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingDoctor ? "Edit Doctor" : "Add New Doctor"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Dr. Name"
              />
            </div>
            <div className="space-y-2">
              <Label>Specialization *</Label>
              <Input
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                placeholder="e.g., General Physician"
              />
            </div>
            <div className="space-y-2">
              <Label>Qualification</Label>
              <Input
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                placeholder="e.g., MBBS, MD"
              />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Phone number"
              />
            </div>
            <div className="space-y-2">
              <Label>Consultation Fee (Rs.) *</Label>
              <Input
                type="number"
                value={form.consultationFee}
                onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
                placeholder="500"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            {editingDoctor ? (
              <Button
                onClick={() => updateMutation.mutate({ ...form, id: editingDoctor.id })}
                disabled={!form.name || !form.specialization || updateMutation.isPending}
              >
                {updateMutation.isPending ? "Updating..." : "Update Doctor"}
              </Button>
            ) : (
              <Button
                onClick={() => createMutation.mutate(form)}
                disabled={!form.name || !form.specialization || createMutation.isPending}
              >
                {createMutation.isPending ? "Adding..." : "Add Doctor"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

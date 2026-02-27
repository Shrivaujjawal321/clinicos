"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Receipt,
  Plus,
  Trash2,
  CreditCard,
  Banknote,
  Smartphone,
  Search,
  IndianRupee,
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
import { Badge } from "@/components/ui/badge";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toaster";

interface BillItem {
  description: string;
  amount: number;
}

interface BillListItem {
  id: string;
  billNumber: string;
  items: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  status: string;
  paymentMethod: string | null;
  createdAt: string;
  patient: { id: string; name: string; phone: string };
  appointment: {
    id: string;
    doctor: { name: string };
  } | null;
}

interface Patient {
  id: string;
  name: string;
  phone: string;
  age: number;
  gender: string;
}

export default function BillingPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("bills");
  const [createOpen, setCreateOpen] = useState(false);
  const [patientSearch, setPatientSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState("");
  const [billItems, setBillItems] = useState<BillItem[]>([
    { description: "Consultation Fee", amount: 500 },
  ]);
  const [discount, setDiscount] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentDialog, setPaymentDialog] = useState<string | null>(null);

  const { data: bills, isLoading } = useQuery<BillListItem[]>({
    queryKey: ["bills", statusFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      return fetch(`/api/billing?${params.toString()}`).then((r) => r.json());
    },
  });

  const { data: patients } = useQuery<Patient[]>({
    queryKey: ["patients-bill-search", patientSearch],
    queryFn: () =>
      fetch(`/api/patients?search=${patientSearch}&limit=10`).then((r) => r.json()),
    enabled: createOpen,
  });

  const createBillMutation = useMutation({
    mutationFn: (data: {
      patientId: string;
      items: string;
      subtotal: number;
      tax: number;
      discount: number;
      total: number;
    }) =>
      fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to create bill");
        return r.json();
      }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      setCreateOpen(false);
      setBillItems([{ description: "Consultation Fee", amount: 500 }]);
      setDiscount(0);
      setSelectedPatient("");
      toast({
        title: "Bill created",
        description: `Bill #${data.billNumber} created successfully`,
        variant: "success",
      });
    },
    onError: () => {
      toast({ title: "Failed to create bill", variant: "error" });
    },
  });

  const payBillMutation = useMutation({
    mutationFn: ({ id, paymentMethod }: { id: string; paymentMethod: string }) =>
      fetch(`/api/billing/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "paid", paymentMethod }),
      }).then((r) => {
        if (!r.ok) throw new Error("Failed to update bill");
        return r.json();
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      setPaymentDialog(null);
      // Mock Razorpay
      if (variables.paymentMethod === "Razorpay") {
        console.log("[Razorpay Mock] Payment processed successfully for bill");
      }
      toast({ title: "Payment recorded", variant: "success" });
    },
  });

  const subtotal = billItems.reduce((sum, item) => sum + (item.amount || 0), 0);
  const tax = Math.round(subtotal * 0.05 * 100) / 100;
  const total = subtotal + tax - discount;

  const addItem = () => {
    setBillItems([...billItems, { description: "", amount: 0 }]);
  };

  const removeItem = (index: number) => {
    setBillItems(billItems.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof BillItem, value: string | number) => {
    const updated = [...billItems];
    if (field === "amount") {
      updated[index] = { ...updated[index], [field]: Number(value) };
    } else {
      updated[index] = { ...updated[index], [field]: value as string };
    }
    setBillItems(updated);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Receipt className="size-6" />
            Billing
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage patient bills and payments
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="size-4 mr-1" />
          Create Bill
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="bills">All Bills</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="paid">Paid</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="bills" className="mt-4">
          <BillsTable
            bills={bills}
            isLoading={isLoading}
            onPayClick={setPaymentDialog}
          />
        </TabsContent>
        <TabsContent value="pending" className="mt-4">
          <BillsTable
            bills={bills?.filter((b) => b.status === "pending")}
            isLoading={isLoading}
            onPayClick={setPaymentDialog}
          />
        </TabsContent>
        <TabsContent value="paid" className="mt-4">
          <BillsTable
            bills={bills?.filter((b) => b.status === "paid")}
            isLoading={isLoading}
            onPayClick={setPaymentDialog}
          />
        </TabsContent>
      </Tabs>

      {/* Create Bill Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Bill</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Search Patient</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or phone..."
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              {patients && patients.length > 0 && (
                <div className="max-h-32 overflow-y-auto border rounded-md">
                  {patients.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPatient(p.id)}
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-accent transition-colors ${
                        selectedPatient === p.id ? "bg-primary/10 text-primary" : ""
                      }`}
                    >
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted-foreground ml-2">{p.phone}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Bill Items</Label>
              {billItems.map((item, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    placeholder="Description"
                    value={item.description}
                    onChange={(e) => updateItem(index, "description", e.target.value)}
                    className="flex-1"
                  />
                  <Input
                    type="number"
                    placeholder="Amount"
                    value={item.amount || ""}
                    onChange={(e) => updateItem(index, "amount", e.target.value)}
                    className="w-28"
                  />
                  {billItems.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeItem(index)}
                      className="shrink-0 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={addItem}>
                <Plus className="size-4 mr-1" />
                Add Item
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Discount (Rs.)</Label>
              <Input
                type="number"
                value={discount || ""}
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="w-32"
              />
            </div>

            <div className="border-t pt-3 space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>Rs. {subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tax (5%)</span>
                <span>Rs. {tax.toLocaleString("en-IN")}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Discount</span>
                  <span>- Rs. {discount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-lg border-t pt-2">
                <span>Total</span>
                <span>Rs. {total.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() =>
                createBillMutation.mutate({
                  patientId: selectedPatient,
                  items: JSON.stringify(billItems),
                  subtotal,
                  tax,
                  discount,
                  total,
                })
              }
              disabled={
                !selectedPatient ||
                billItems.length === 0 ||
                total <= 0 ||
                createBillMutation.isPending
              }
            >
              {createBillMutation.isPending ? "Creating..." : "Create Bill"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={!!paymentDialog} onOpenChange={() => setPaymentDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            {[
              { method: "Cash", icon: Banknote, color: "bg-green-100 hover:bg-green-200 text-green-700" },
              { method: "UPI", icon: Smartphone, color: "bg-purple-100 hover:bg-purple-200 text-purple-700" },
              { method: "Card", icon: CreditCard, color: "bg-blue-100 hover:bg-blue-200 text-blue-700" },
              { method: "Razorpay", icon: IndianRupee, color: "bg-orange-100 hover:bg-orange-200 text-orange-700" },
            ].map(({ method, icon: Icon, color }) => (
              <button
                key={method}
                onClick={() => {
                  if (paymentDialog) {
                    payBillMutation.mutate({ id: paymentDialog, paymentMethod: method });
                  }
                }}
                disabled={payBillMutation.isPending}
                className={`flex flex-col items-center gap-2 p-4 rounded-lg border transition-colors ${color}`}
              >
                <Icon className="size-8" />
                <span className="text-sm font-medium">{method}</span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BillsTable({
  bills,
  isLoading,
  onPayClick,
}: {
  bills?: BillListItem[];
  isLoading: boolean;
  onPayClick: (id: string) => void;
}) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Bill #</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead>Doctor</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bills?.map((bill) => (
              <TableRow key={bill.id}>
                <TableCell className="font-mono text-sm">{bill.billNumber}</TableCell>
                <TableCell className="font-medium">{bill.patient.name}</TableCell>
                <TableCell className="text-sm">
                  {bill.appointment?.doctor?.name || "-"}
                </TableCell>
                <TableCell className="text-right font-bold">
                  Rs. {bill.total.toLocaleString("en-IN")}
                </TableCell>
                <TableCell>
                  <Badge
                    className={
                      bill.status === "paid"
                        ? "bg-green-100 text-green-700"
                        : "bg-amber-100 text-amber-700"
                    }
                  >
                    {bill.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {bill.paymentMethod || "-"}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {new Date(bill.createdAt).toLocaleDateString("en-IN")}
                </TableCell>
                <TableCell className="text-right">
                  {bill.status === "pending" && (
                    <Button size="xs" onClick={() => onPayClick(bill.id)}>
                      Pay
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {(!bills || bills.length === 0) && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No bills found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

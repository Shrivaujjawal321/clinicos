"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  Users,
  Calendar,
  IndianRupee,
  Clock,
  Plus,
  UserPlus,
  Stethoscope,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface DashboardData {
  patientsToday: number;
  totalPatients: number;
  appointmentsToday: number;
  todayRevenue: number;
  pendingBills: number;
  statusCounts: {
    waiting: number;
    in_consultation: number;
    completed: number;
    cancelled: number;
  };
  doctorAvailability: Array<{
    id: string;
    name: string;
    specialization: string;
    activePatients: number;
    waitingPatients: number;
  }>;
  revenueTrend: Array<{
    date: string;
    revenue: number;
  }>;
}

const PIE_COLORS = ["#f59e0b", "#3b82f6", "#22c55e", "#ef4444"];

export default function DashboardPage() {
  const router = useRouter();

  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["dashboard"],
    queryFn: () => fetch("/api/dashboard").then((r) => r.json()),
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  const pieData = data
    ? [
        { name: "Waiting", value: data.statusCounts.waiting },
        { name: "In Consultation", value: data.statusCounts.in_consultation },
        { name: "Completed", value: data.statusCounts.completed },
        { name: "Cancelled", value: data.statusCounts.cancelled },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex gap-2">
          <Button
            onClick={() => router.push("/queue")}
            variant="outline"
            size="sm"
          >
            <Plus className="size-4 mr-1" />
            New Appointment
          </Button>
          <Button
            onClick={() => router.push("/patients")}
            size="sm"
          >
            <UserPlus className="size-4 mr-1" />
            Register Patient
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Patients Today</p>
                <p className="text-3xl font-bold">{data?.patientsToday || 0}</p>
              </div>
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-100">
                <Users className="size-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Appointments</p>
                <p className="text-3xl font-bold">
                  {data?.appointmentsToday || 0}
                </p>
              </div>
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-purple-100">
                <Calendar className="size-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Revenue Today</p>
                <p className="text-3xl font-bold">
                  <span className="text-xl">Rs. </span>
                  {(data?.todayRevenue || 0).toLocaleString("en-IN")}
                </p>
              </div>
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-100">
                <IndianRupee className="size-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending Bills</p>
                <p className="text-3xl font-bold">{data?.pendingBills || 0}</p>
              </div>
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-amber-100">
                <Clock className="size-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Appointment Status</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((_, index) => (
                      <Cell
                        key={index}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] text-muted-foreground">
                No appointments today
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue Trend (7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={data?.revenueTrend || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => {
                    const d = new Date(v);
                    return `${d.getDate()}/${d.getMonth() + 1}`;
                  }}
                  fontSize={12}
                />
                <YAxis fontSize={12} />
                <Tooltip
                  formatter={(value: number) => [
                    `Rs. ${value.toLocaleString("en-IN")}`,
                    "Revenue",
                  ]}
                  labelFormatter={(label) => {
                    const d = new Date(label);
                    return d.toLocaleDateString("en-IN");
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="oklch(0.627 0.194 175.995)"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Doctor Availability */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Doctor Availability</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data?.doctorAvailability?.map((doctor) => (
              <div
                key={doctor.id}
                className="flex items-center gap-4 p-4 rounded-lg border bg-card"
              >
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
                  <Stethoscope className="size-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{doctor.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {doctor.specialization}
                  </p>
                  <div className="flex gap-2 mt-1">
                    {doctor.activePatients > 0 && (
                      <Badge variant="default" className="text-xs bg-blue-500">
                        Consulting
                      </Badge>
                    )}
                    {doctor.waitingPatients > 0 && (
                      <Badge variant="secondary" className="text-xs">
                        {doctor.waitingPatients} waiting
                      </Badge>
                    )}
                    {doctor.activePatients === 0 &&
                      doctor.waitingPatients === 0 && (
                        <Badge variant="outline" className="text-xs text-green-600">
                          Available
                        </Badge>
                      )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

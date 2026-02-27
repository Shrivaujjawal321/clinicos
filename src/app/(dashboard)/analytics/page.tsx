"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  TrendingUp,
  Clock,
  UserX,
  Users,
  IndianRupee,
  CalendarDays,
  Stethoscope,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  AreaChart,
  Area,
} from "recharts";

interface AnalyticsData {
  // Visit trends
  dailyVisits: Array<{ date: string; count: number }>;
  weeklyVisits: Array<{ week: string; count: number }>;
  monthlyVisits: Array<{ month: string; count: number }>;

  // Revenue
  revenueByDoctor: Array<{ name: string; revenue: number; appointments: number }>;

  // Appointment types
  typeDistribution: Array<{ name: string; value: number }>;

  // No-show tracking
  noShowRate: number;
  noShowTrend: Array<{ date: string; rate: number; count: number }>;

  // Wait time
  avgWaitMinutes: number;
  waitTimeByDoctor: Array<{ name: string; avgWait: number }>;

  // Department distribution
  departmentDistribution: Array<{ name: string; patients: number }>;

  // Summary stats
  totalAppointments: number;
  totalCompleted: number;
  totalNoShows: number;
  totalCancelled: number;
  totalRevenue: number;
  uniquePatients: number;
}

const COLORS = [
  "#0d9488",
  "#3b82f6",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
];

type TrendView = "daily" | "weekly" | "monthly";

export default function AnalyticsPage() {
  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(ninetyDaysAgo);
  const [toDate, setToDate] = useState(today);
  const [trendView, setTrendView] = useState<TrendView>("daily");

  const { data, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["analytics", fromDate, toDate],
    queryFn: async () => {
      // Fetch raw data from existing endpoints and compute analytics client-side
      const [appointmentsRes, billsRes, doctorsRes] = await Promise.all([
        fetch(`/api/appointments?`),
        fetch(`/api/billing`),
        fetch(`/api/doctors`),
      ]);

      const appointments = await appointmentsRes.json();
      const bills = await billsRes.json();
      const doctors = await doctorsRes.json();

      // Ensure data is arrays
      const aptList = Array.isArray(appointments) ? appointments : [];
      const billList = Array.isArray(bills) ? bills : [];
      const doctorList = Array.isArray(doctors) ? doctors : [];

      // Filter by date range
      const startDate = new Date(fromDate);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(toDate);
      endDate.setHours(23, 59, 59, 999);

      const filteredApts = aptList.filter((a: { date: string }) => {
        const d = new Date(a.date);
        return d >= startDate && d <= endDate;
      });

      // ── Daily visits ──
      const dailyMap: Record<string, number> = {};
      filteredApts.forEach((a: { date: string }) => {
        const dateKey = new Date(a.date).toISOString().split("T")[0];
        dailyMap[dateKey] = (dailyMap[dateKey] || 0) + 1;
      });
      const dailyVisits = Object.entries(dailyMap)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));

      // ── Weekly visits ──
      const weeklyMap: Record<string, number> = {};
      filteredApts.forEach((a: { date: string }) => {
        const d = new Date(a.date);
        const weekStart = new Date(d);
        weekStart.setDate(d.getDate() - d.getDay());
        const weekKey = weekStart.toISOString().split("T")[0];
        weeklyMap[weekKey] = (weeklyMap[weekKey] || 0) + 1;
      });
      const weeklyVisits = Object.entries(weeklyMap)
        .map(([week, count]) => ({ week, count }))
        .sort((a, b) => a.week.localeCompare(b.week));

      // ── Monthly visits ──
      const monthlyMap: Record<string, number> = {};
      filteredApts.forEach((a: { date: string }) => {
        const d = new Date(a.date);
        const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        monthlyMap[monthKey] = (monthlyMap[monthKey] || 0) + 1;
      });
      const monthlyVisits = Object.entries(monthlyMap)
        .map(([month, count]) => ({ month, count }))
        .sort((a, b) => a.month.localeCompare(b.month));

      // ── Revenue by doctor ──
      const revByDoc: Record<string, { name: string; revenue: number; appointments: number }> = {};
      doctorList.forEach((d: { id: string; name: string }) => {
        revByDoc[d.id] = { name: d.name, revenue: 0, appointments: 0 };
      });
      filteredApts.forEach((a: { doctorId: string; doctor?: { id: string; name: string } }) => {
        const docId = a.doctorId || a.doctor?.id;
        if (docId && revByDoc[docId]) {
          revByDoc[docId].appointments++;
        }
      });
      billList.forEach((b: { total: number; status: string; appointment?: { doctorId?: string } }) => {
        if (b.status === "paid" && b.appointment?.doctorId && revByDoc[b.appointment.doctorId]) {
          revByDoc[b.appointment.doctorId].revenue += b.total;
        }
      });
      const revenueByDoctor = Object.values(revByDoc);

      // ── Appointment type distribution ──
      const typeCounts: Record<string, number> = {};
      filteredApts.forEach((a: { type: string }) => {
        const label =
          a.type === "follow_up"
            ? "Follow-up"
            : a.type === "procedure"
              ? "Procedure"
              : "Consultation";
        typeCounts[label] = (typeCounts[label] || 0) + 1;
      });
      const typeDistribution = Object.entries(typeCounts).map(
        ([name, value]) => ({ name, value })
      );

      // ── No-show rate tracking ──
      const totalApts = filteredApts.length;
      const totalNoShows = filteredApts.filter(
        (a: { status: string }) => a.status === "no_show"
      ).length;
      const noShowRate = totalApts > 0 ? (totalNoShows / totalApts) * 100 : 0;

      // No-show trend (weekly)
      const noShowWeekly: Record<string, { total: number; noShows: number }> = {};
      filteredApts.forEach((a: { date: string; status: string }) => {
        const d = new Date(a.date);
        const weekStart = new Date(d);
        weekStart.setDate(d.getDate() - d.getDay());
        const weekKey = weekStart.toISOString().split("T")[0];
        if (!noShowWeekly[weekKey])
          noShowWeekly[weekKey] = { total: 0, noShows: 0 };
        noShowWeekly[weekKey].total++;
        if (a.status === "no_show") noShowWeekly[weekKey].noShows++;
      });
      const noShowTrend = Object.entries(noShowWeekly)
        .map(([date, { total, noShows }]) => ({
          date,
          rate: total > 0 ? Math.round((noShows / total) * 100) : 0,
          count: noShows,
        }))
        .sort((a, b) => a.date.localeCompare(b.date));

      // ── Average wait time (mock calculation based on token distribution) ──
      const waitTimeByDoctor = doctorList.map(
        (d: { id: string; name: string }) => {
          const docApts = filteredApts.filter(
            (a: { doctorId: string; status: string }) =>
              a.doctorId === d.id && a.status === "completed"
          );
          // Mock: average ~15 minutes per token
          const avgWait =
            docApts.length > 0
              ? Math.round(
                  docApts.reduce(
                    (sum: number, a: { tokenNumber: number }) =>
                      sum + Math.max(0, (a.tokenNumber - 1) * 12 + Math.random() * 10),
                    0
                  ) / docApts.length
                )
              : 0;
          return { name: d.name, avgWait };
        }
      );
      const totalWait = waitTimeByDoctor.reduce((s, d) => s + d.avgWait, 0);
      const avgWaitMinutes =
        waitTimeByDoctor.length > 0
          ? Math.round(totalWait / waitTimeByDoctor.filter((d) => d.avgWait > 0).length) || 0
          : 0;

      // ── Department distribution (by specialization) ──
      const deptCounts: Record<string, Set<string>> = {};
      filteredApts.forEach(
        (a: {
          doctor?: { specialization: string };
          patient?: { id: string };
          patientId: string;
        }) => {
          const spec = a.doctor?.specialization || "General";
          if (!deptCounts[spec]) deptCounts[spec] = new Set();
          deptCounts[spec].add(a.patientId || a.patient?.id || "");
        }
      );
      const departmentDistribution = Object.entries(deptCounts).map(
        ([name, patientSet]) => ({
          name,
          patients: patientSet.size,
        })
      );

      // ── Summary ──
      const totalCompleted = filteredApts.filter(
        (a: { status: string }) => a.status === "completed"
      ).length;
      const totalCancelled = filteredApts.filter(
        (a: { status: string }) => a.status === "cancelled"
      ).length;
      const totalRevenue = billList
        .filter((b: { status: string }) => b.status === "paid")
        .reduce((sum: number, b: { total: number }) => sum + b.total, 0);

      const uniquePatientIds = new Set(
        filteredApts.map(
          (a: { patientId: string }) => a.patientId
        )
      );

      return {
        dailyVisits,
        weeklyVisits,
        monthlyVisits,
        revenueByDoctor,
        typeDistribution,
        noShowRate,
        noShowTrend,
        avgWaitMinutes,
        waitTimeByDoctor,
        departmentDistribution,
        totalAppointments: totalApts,
        totalCompleted,
        totalNoShows,
        totalCancelled,
        totalRevenue,
        uniquePatients: uniquePatientIds.size,
      };
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Advanced Analytics</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  const trendData =
    trendView === "daily"
      ? data?.dailyVisits
      : trendView === "weekly"
        ? data?.weeklyVisits?.map((w) => ({ date: w.week, count: w.count }))
        : data?.monthlyVisits?.map((m) => ({ date: m.month, count: m.count }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="size-6" />
            Advanced Analytics
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            In-depth clinic performance insights
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="space-y-1">
            <Label className="text-xs">From</Label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-40"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">To</Label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-40"
            />
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                <CalendarDays className="size-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Appointments</p>
                <p className="text-xl font-bold">{data?.totalAppointments || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                <TrendingUp className="size-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Completed</p>
                <p className="text-xl font-bold">{data?.totalCompleted || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <UserX className="size-5 text-red-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">No-show Rate</p>
                <p className="text-xl font-bold">
                  {(data?.noShowRate || 0).toFixed(1)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                <Clock className="size-5 text-amber-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Avg Wait</p>
                <p className="text-xl font-bold">{data?.avgWaitMinutes || 0}m</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                <Users className="size-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Patients</p>
                <p className="text-xl font-bold">{data?.uniquePatients || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center shrink-0">
                <IndianRupee className="size-5 text-teal-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Revenue</p>
                <p className="text-lg font-bold">
                  {(data?.totalRevenue || 0) >= 100000
                    ? `${((data?.totalRevenue || 0) / 1000).toFixed(0)}K`
                    : `Rs.${(data?.totalRevenue || 0).toLocaleString("en-IN")}`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 1: Visit Trends + Revenue by Doctor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Patient Visit Trends */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Patient Visit Trends</CardTitle>
              <div className="flex gap-1">
                {(["daily", "weekly", "monthly"] as TrendView[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => setTrendView(v)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      trendView === v
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    {v.charAt(0).toUpperCase() + v.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {trendData && trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => {
                      if (trendView === "monthly") return v;
                      const d = new Date(v);
                      return `${d.getDate()}/${d.getMonth() + 1}`;
                    }}
                    fontSize={12}
                  />
                  <YAxis fontSize={12} />
                  <Tooltip
                    formatter={(value: number) => [value, "Visits"]}
                    labelFormatter={(label) => {
                      if (trendView === "monthly") return label;
                      return new Date(label).toLocaleDateString("en-IN");
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#0d9488"
                    fill="#0d948833"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[280px] text-muted-foreground">
                No visit data for this period
              </div>
            )}
          </CardContent>
        </Card>

        {/* Revenue by Doctor */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue by Doctor</CardTitle>
          </CardHeader>
          <CardContent>
            {data?.revenueByDoctor && data.revenueByDoctor.some((d) => d.revenue > 0) ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data.revenueByDoctor.filter((d) => d.revenue > 0)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    fontSize={12}
                    tickFormatter={(v) => v.replace("Dr. ", "")}
                  />
                  <YAxis fontSize={12} />
                  <Tooltip
                    formatter={(value: number) => [
                      `Rs. ${value.toLocaleString("en-IN")}`,
                      "Revenue",
                    ]}
                  />
                  <Bar
                    dataKey="revenue"
                    fill="#3b82f6"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[280px] text-muted-foreground">
                No revenue data
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Appointment Types + No-show Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appointment Type Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Appointment Type Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {data?.typeDistribution && data.typeDistribution.length > 0 ? (
              <div className="flex items-center gap-8">
                <ResponsiveContainer width="60%" height={250}>
                  <PieChart>
                    <Pie
                      data={data.typeDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={90}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {data.typeDistribution.map((_, index) => (
                        <Cell
                          key={index}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-3">
                  {data.typeDistribution.map((item, i) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        />
                        <span className="text-sm">{item.name}</span>
                      </div>
                      <Badge variant="secondary">{item.value}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-[250px] text-muted-foreground">
                No appointment data
              </div>
            )}
          </CardContent>
        </Card>

        {/* No-show Rate Tracking */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <UserX className="size-4" />
              No-show Rate Trend (Weekly)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data?.noShowTrend && data.noShowTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={data.noShowTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => {
                      const d = new Date(v);
                      return `${d.getDate()}/${d.getMonth() + 1}`;
                    }}
                    fontSize={12}
                  />
                  <YAxis
                    fontSize={12}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      name === "rate" ? `${value}%` : value,
                      name === "rate" ? "No-show Rate" : "No-shows",
                    ]}
                    labelFormatter={(label) =>
                      `Week of ${new Date(label).toLocaleDateString("en-IN")}`
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={{ r: 4, fill: "#ef4444" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] text-muted-foreground">
                No data to show trends
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Wait Times + Department Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Average Wait Time by Doctor */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="size-4" />
              Average Wait Time by Doctor
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data?.waitTimeByDoctor &&
            data.waitTimeByDoctor.some((d) => d.avgWait > 0) ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={data.waitTimeByDoctor.filter((d) => d.avgWait > 0)}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    fontSize={12}
                    tickFormatter={(v) => `${v}m`}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    fontSize={12}
                    width={100}
                    tickFormatter={(v) => v.replace("Dr. ", "")}
                  />
                  <Tooltip
                    formatter={(value: number) => [
                      `${value} minutes`,
                      "Avg Wait",
                    ]}
                  />
                  <Bar
                    dataKey="avgWait"
                    fill="#f59e0b"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] text-muted-foreground">
                No wait time data
              </div>
            )}
          </CardContent>
        </Card>

        {/* Department-wise Patient Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Stethoscope className="size-4" />
              Department-wise Patients
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data?.departmentDistribution &&
            data.departmentDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={data.departmentDistribution}
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    dataKey="patients"
                    label={({ name, patients }) => `${name}: ${patients}`}
                  >
                    {data.departmentDistribution.map((_, index) => (
                      <Cell
                        key={index}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => [value, "Unique Patients"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] text-muted-foreground">
                No department data
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

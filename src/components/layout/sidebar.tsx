"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard,
  ListOrdered,
  Users,
  Calendar,
  FileText,
  Receipt,
  BarChart3,
  Settings,
  Stethoscope,
  UserCog,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["admin"],
  },
  {
    label: "Queue",
    href: "/queue",
    icon: ListOrdered,
    roles: ["admin", "doctor", "receptionist"],
  },
  {
    label: "Patients",
    href: "/patients",
    icon: Users,
    roles: ["admin", "receptionist"],
  },
  {
    label: "My Patients",
    href: "/doctor/patients",
    icon: Users,
    roles: ["doctor"],
  },
  {
    label: "Appointments",
    href: "/appointments",
    icon: Calendar,
    roles: ["admin", "receptionist"],
  },
  {
    label: "Prescriptions",
    href: "/prescriptions",
    icon: FileText,
    roles: ["admin", "doctor"],
  },
  {
    label: "Billing",
    href: "/billing",
    icon: Receipt,
    roles: ["admin", "receptionist"],
  },
  {
    label: "Doctors",
    href: "/doctors",
    icon: UserCog,
    roles: ["admin"],
  },
  {
    label: "Reports",
    href: "/reports",
    icon: BarChart3,
    roles: ["admin"],
  },
  {
    label: "Analytics",
    href: "/analytics",
    icon: Activity,
    roles: ["admin"],
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    roles: ["admin"],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const userRole = session?.user?.role || "receptionist";

  const filteredNavItems = navItems.filter((item) =>
    item.roles.includes(userRole)
  );

  return (
    <aside className="no-print hidden lg:flex w-64 flex-col border-r bg-sidebar h-screen sticky top-0">
      <div className="flex items-center gap-3 px-6 py-5 border-b">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary">
          <Stethoscope className="size-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-sidebar-foreground">
            ClinicOS
          </h1>
          <p className="text-xs text-muted-foreground">Practice Management</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {filteredNavItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <item.icon className="size-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t">
        <div className="text-xs text-muted-foreground text-center">
          ClinicOS v1.0
        </div>
      </div>
    </aside>
  );
}

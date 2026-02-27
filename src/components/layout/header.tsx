"use client";

import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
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
  LogOut,
  Menu,
  UserCog,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useState } from "react";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["admin"] },
  { label: "Queue", href: "/queue", icon: ListOrdered, roles: ["admin", "doctor", "receptionist"] },
  { label: "Patients", href: "/patients", icon: Users, roles: ["admin", "receptionist"] },
  { label: "My Patients", href: "/doctor/patients", icon: Users, roles: ["doctor"] },
  { label: "Appointments", href: "/appointments", icon: Calendar, roles: ["admin", "receptionist"] },
  { label: "Prescriptions", href: "/prescriptions", icon: FileText, roles: ["admin", "doctor"] },
  { label: "Billing", href: "/billing", icon: Receipt, roles: ["admin", "receptionist"] },
  { label: "Doctors", href: "/doctors", icon: UserCog, roles: ["admin"] },
  { label: "Reports", href: "/reports", icon: BarChart3, roles: ["admin"] },
  { label: "Settings", href: "/settings", icon: Settings, roles: ["admin"] },
];

const roleColors: Record<string, string> = {
  admin: "bg-purple-100 text-purple-700",
  doctor: "bg-blue-100 text-blue-700",
  receptionist: "bg-green-100 text-green-700",
};

export function Header() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const userRole = session?.user?.role || "receptionist";

  const filteredNavItems = navItems.filter((item) =>
    item.roles.includes(userRole)
  );

  const initials = session?.user?.name
    ? session.user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  return (
    <header className="no-print sticky top-0 z-40 flex items-center justify-between h-16 px-4 lg:px-6 border-b bg-card/80 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <SheetHeader className="px-6 py-5 border-b">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary">
                  <Stethoscope className="size-5 text-primary-foreground" />
                </div>
                <SheetTitle className="text-lg font-bold">ClinicOS</SheetTitle>
              </div>
            </SheetHeader>
            <nav className="px-3 py-4 space-y-1">
              {filteredNavItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-accent"
                    )}
                  >
                    <item.icon className="size-5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </SheetContent>
        </Sheet>

        <div className="hidden lg:block">
          <h2 className="text-sm font-medium text-muted-foreground">
            HealthFirst Clinic
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-2">
              <Avatar size="sm">
                <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:flex flex-col items-start">
                <span className="text-sm font-medium">
                  {session?.user?.name}
                </span>
              </div>
              <Badge
                variant="secondary"
                className={cn("text-xs capitalize hidden sm:inline-flex", roleColors[userRole])}
              >
                {userRole}
              </Badge>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span>{session?.user?.name}</span>
                <span className="text-xs text-muted-foreground font-normal">
                  {session?.user?.email}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="size-4 mr-2" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

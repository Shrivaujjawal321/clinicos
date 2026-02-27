"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Stethoscope, LogIn, Shield, UserRound, Headset } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const demoAccounts = [
  {
    label: "Admin",
    email: "admin@clinicos.com",
    password: "password123",
    icon: Shield,
    description: "Full access to all features",
    color: "bg-purple-100 text-purple-700 border-purple-200",
  },
  {
    label: "Doctor",
    email: "doctor@clinicos.com",
    password: "password123",
    icon: UserRound,
    description: "Queue, patients, prescriptions",
    color: "bg-blue-100 text-blue-700 border-blue-200",
  },
  {
    label: "Receptionist",
    email: "reception@clinicos.com",
    password: "password123",
    icon: Headset,
    description: "Queue, patients, billing",
    color: "bg-green-100 text-green-700 border-green-200",
  },
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Invalid email or password");
      setLoading(false);
    } else {
      router.push("/queue");
      router.refresh();
    }
  };

  const loginWithDemo = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      email: demoEmail,
      password: demoPassword,
      redirect: false,
    });

    if (result?.error) {
      setError("Invalid credentials");
      setLoading(false);
    } else {
      router.push("/queue");
      router.refresh();
    }
  };

  return (
    <div className="w-full max-w-md px-4">
      <div className="flex flex-col items-center mb-8">
        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 mb-4 shadow-lg shadow-teal-500/25">
          <Stethoscope className="size-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
          ClinicOS
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Clinic Practice Management
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sign In</CardTitle>
          <CardDescription>
            Enter your credentials to access the system
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              <LogIn className="size-4 mr-2" />
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">
                  Demo Accounts
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {demoAccounts.map((account) => (
                <button
                  key={account.email}
                  onClick={() =>
                    loginWithDemo(account.email, account.password)
                  }
                  disabled={loading}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left hover:shadow-sm transition-shadow disabled:opacity-50 ${account.color}`}
                >
                  <account.icon className="size-5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{account.label}</div>
                    <div className="text-xs opacity-75">
                      {account.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

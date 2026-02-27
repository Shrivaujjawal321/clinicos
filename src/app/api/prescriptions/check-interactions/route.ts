import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkDrugInteractions } from "@/lib/mock-ai";
import { z } from "zod/v4";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const checkInteractionsSchema = z.object({
  medicines: z
    .array(z.string().min(1))
    .min(2, "At least 2 medicines required to check interactions"),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorized();
    }

    const body = await request.json();
    const parsed = checkInteractionsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const result = checkDrugInteractions(parsed.data.medicines);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error checking drug interactions:", error);
    return NextResponse.json(
      { error: "Failed to check drug interactions" },
      { status: 500 }
    );
  }
}

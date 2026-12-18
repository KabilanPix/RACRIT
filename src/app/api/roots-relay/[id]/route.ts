import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const adminPass = req.headers.get("x-admin-password");
    const expectedPass = process.env.ADMIN_PASSWORD;

    if (!expectedPass || adminPass !== expectedPass) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const { status } = await req.json();
    if (status !== "verified" && status !== "rejected" && status !== "pending") {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const updated = await prisma.relaySubmission.update({
      where: { id: numericId },
      data: { status },
    });

    return NextResponse.json({ submission: updated });
  } catch (error) {
    console.error("PATCH /api/roots-relay/[id] error:", error);
    return NextResponse.json({ error: "Failed to update submission" }, { status: 500 });
  }
}

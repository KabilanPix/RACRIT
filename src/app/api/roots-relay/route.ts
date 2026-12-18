import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// Simple in-memory rate limiter (max 5 submissions per 15 mins per IP)
const rateLimitMap = new Map<string, number[]>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateLimitMap.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS) {
    rateLimitMap.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateLimitMap.set(ip, timestamps);
  return false;
}

export async function GET(req: NextRequest) {
  try {
    const adminPass = req.headers.get("x-admin-password");
    const expectedPass = process.env.ADMIN_PASSWORD;

    if (adminPass !== null) {
      if (!expectedPass) {
        return NextResponse.json(
          { error: "ADMIN_PASSWORD is not configured in .env" },
          { status: 401 }
        );
      }
      if (adminPass !== expectedPass) {
        return NextResponse.json(
          { error: "Invalid admin password" },
          { status: 401 }
        );
      }
      const submissions = await prisma.relaySubmission.findMany({
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ submissions });
    }

    const verified = await prisma.relaySubmission.findMany({
      where: { status: "verified" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        clubName: true,
        country: true,
        city: true,
        activityDate: true,
        saplingsCount: true,
        photos: true,
        description: true,
        nominatedBy: true,
        nextNominee: true,
        socialHandle: true,
        status: true,
        nodeId: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ submissions: verified });
  } catch (error) {
    console.error("GET /api/roots-relay error:", error);
    return NextResponse.json({ submissions: [], warning: "Database unavailable" });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many submissions. Please try again in a few minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();

    // Honeypot check
    if (body.website && String(body.website).trim() !== "") {
      return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    }

    const {
      clubName,
      country,
      city,
      contactName,
      contactEmail,
      activityDate,
      saplingsCount,
      photos,
      description,
      nominatedBy,
      nextNominee,
      coordinateWithTeam,
      socialHandle,
      consent,
      nodeId,
    } = body;

    if (!clubName?.trim() || !country?.trim() || !city?.trim()) {
      return NextResponse.json(
        { error: "Club name, country, and city are required." },
        { status: 400 }
      );
    }

    if (!contactName?.trim() || !contactEmail?.trim() || !/^\S+@\S+\.\S+$/.test(contactEmail)) {
      return NextResponse.json(
        { error: "A valid contact name and email address are required." },
        { status: 400 }
      );
    }

    if (!activityDate || new Date(activityDate) > new Date()) {
      return NextResponse.json(
        { error: "Please provide a valid planting date (not in the future)." },
        { status: 400 }
      );
    }

    const saplings = Number(saplingsCount);
    if (!Number.isInteger(saplings) || saplings < 1) {
      return NextResponse.json(
        { error: "Number of saplings planted must be at least 1." },
        { status: 400 }
      );
    }

    if (!nominatedBy?.trim()) {
      return NextResponse.json({ error: "Please select who nominated your club." }, { status: 400 });
    }

    if (consent !== true) {
      return NextResponse.json(
        { error: "Consent to publish photos on the event page is required." },
        { status: 400 }
      );
    }

    if (!Array.isArray(photos) || photos.length < 1 || photos.length > 5) {
      return NextResponse.json(
        { error: "Please upload between 1 and 5 photos." },
        { status: 400 }
      );
    }

    for (const p of photos) {
      if (typeof p !== "string" || (!p.startsWith("data:image/") && !p.startsWith("https://"))) {
        return NextResponse.json({ error: "Invalid image format." }, { status: 400 });
      }
      if (p.length > 7_000_000) {
        return NextResponse.json(
          { error: "Each image must be under 5MB." },
          { status: 400 }
        );
      }
    }

    // Duplicate club detection (same clubName + country)
    const existing = await prisma.relaySubmission.findFirst({
      where: {
        clubName: { equals: clubName.trim(), mode: "insensitive" },
        country: { equals: country.trim(), mode: "insensitive" },
        status: { not: "rejected" },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "This club has already submitted to the Roots Across Borders relay." },
        { status: 409 }
      );
    }

    const created = await prisma.relaySubmission.create({
      data: {
        clubName: clubName.trim(),
        country: country.trim(),
        city: city.trim(),
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        activityDate,
        saplingsCount: saplings,
        photos,
        description: description?.trim() || null,
        nominatedBy: nominatedBy.trim(),
        nextNominee: nextNominee?.trim() || null,
        coordinateWithTeam: Boolean(coordinateWithTeam),
        socialHandle: socialHandle?.trim() || null,
        status: "pending",
        nodeId: typeof nodeId === "number" ? nodeId : null,
      },
    });

    return NextResponse.json({
      success: true,
      id: created.id,
      message: "Submission received! It will appear on the tree once verified by the team.",
    });
  } catch (error) {
    console.error("POST /api/roots-relay error:", error);
    return NextResponse.json(
      { error: "Failed to save submission. Please try again." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidateAdminCaches } from "@/lib/api-cache";
import { sendPNRNotification } from "@/lib/emailService";
import { sendFlightBookingWhatsApp } from "@/lib/whatsappService";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      pnr,
      type = "flight",
      origin,
      destination,
      airline,
      flightNumber,
      departureDate,
      returnDate,
      totalAmount,
      currency = "USD",
      passengers = [],
      customerName,
      customerEmail,
      customerPhone,
    } = body;

    if (!origin || !destination || !totalAmount) {
      return NextResponse.json(
        { success: false, error: "Missing required booking details" },
        { status: 400 }
      );
    }

    const generatedPnr = pnr || `AMD-${Math.floor(1000 + Math.random() * 9000)}`;
    const phoneNum = customerPhone || passengers?.[0]?.phone || "";
    const cleanEmail =
      typeof customerEmail === "string" && customerEmail.trim()
        ? customerEmail.trim().toLowerCase()
        : "";
    const parsedAmount = Number.isFinite(Number(totalAmount)) ? Number(totalAmount) : 0;

    // 1. Ensure or find User in PostgreSQL
    let user;
    if (cleanEmail) {
      user = await prisma.user.upsert({
        where: { email: cleanEmail },
        update: { name: customerName || "Passenger", phone: phoneNum || undefined },
        create: {
          email: cleanEmail,
          name: customerName || "Passenger",
          phone: phoneNum || undefined,
          role: "CUSTOMER",
        },
      });
    }

    // 2. Create Booking in PostgreSQL
    const newBooking = await prisma.booking.create({
      data: {
        pnr: generatedPnr,
        userId: user?.id,
        type,
        origin,
        destination,
        airline: airline || "Emirates",
        flightNumber: flightNumber || "EK-204",
        departureDate: new Date(departureDate || Date.now()),
        returnDate: returnDate ? new Date(returnDate) : null,
        totalAmount: parsedAmount,
        currency,
        status: "CONFIRMED",
        passengers: {
          create: passengers.map((p: any) => ({
            firstName: p.firstName || "John",
            lastName: p.lastName || "Doe",
            email: (p.email ? String(p.email).trim().toLowerCase() : "") || cleanEmail || null,
            passportNo: p.passportNo || `P${Math.floor(1000000 + Math.random() * 9000000)}`,
            type: p.type || "ADULT",
          })),
        },
        payment: {
          create: {
            amount: parsedAmount,
            currency,
            gateway: "Stripe",
            transactionId: `TXN-${Date.now()}`,
            status: "PAID",
          },
        },
      },
      include: {
        passengers: true,
        payment: true,
      },
    });

    invalidateAdminCaches();

    const pName = customerName || (passengers[0] ? `${passengers[0].firstName} ${passengers[0].lastName}` : "Passenger");

    // Send PNR email notification asynchronously
    sendPNRNotification({
      pnrNumber: generatedPnr,
      passengerName: pName,
      passengerEmail: customerEmail,
      flightDetails: {
        airline: airline || "Emirates",
        flightNumber: flightNumber || "EK-204",
        origin,
        destination,
        departureDate: new Date(departureDate || Date.now()).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
        returnDate: returnDate ? new Date(returnDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : undefined,
        totalAmount: `${currency} ${totalAmount}`,
      },
      status: "CONFIRMED",
    }).catch((emailErr) => console.error("[Booking PNR Email Async Error]:", emailErr));

    // Send Flight Booking UltraMsg WhatsApp notification asynchronously
    if (phoneNum) {
      sendFlightBookingWhatsApp({
        pnr: generatedPnr,
        passengerName: pName,
        origin,
        destination,
        airline: airline || "Emirates",
        departureDate: new Date(departureDate || Date.now()).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
        totalAmount,
        currency,
        phone: phoneNum,
      }).catch((waErr) => console.error("[Flight WhatsApp Async Error]:", waErr));
    }

    return NextResponse.json({
      success: true,
      message: "Booking created successfully in Supabase PostgreSQL!",
      booking: newBooking,
    });
  } catch (error: any) {
    console.error("Failed to create booking:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to save booking to database" },
      { status: 500 }
    );
  }
}


import dbConnect from "@/lib/db";
import QuoteRequestModel from "@/models/QuoteRequest";
import { requestIp } from "@/lib/attempt-limit";

export async function GET() {
  return Response.json({
    success: true,
    message: "Quotes API is available",
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!name || !message) {
      return Response.json(
        { success: false, message: "Name and message are required." },
        { status: 400 }
      );
    }

    await dbConnect();
    await QuoteRequestModel.create({
      name,
      email,
      phone,
      message,
      sourceIp: requestIp(request),
    });

    return Response.json({
      success: true,
      message: "Quote request received",
      data: { name, email, phone },
    });
  } catch {
    return Response.json(
      {
        success: false,
        message: "Invalid request body",
      },
      { status: 400 }
    );
  }
}

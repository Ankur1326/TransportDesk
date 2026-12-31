import dbConnect from "@/lib/db";
import { isStrongPassword } from "@/lib/auth-config";
import { hashResetToken, verifyResetSession } from "@/lib/password-reset";
import PasswordResetModel from "@/models/PasswordReset";
import UserModel from "@/models/User";

function fail(message: string, status: number) {
  return Response.json({ success: false, message }, { status });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request body", 400);
  }

  const resetToken = typeof body.resetToken === "string" ? body.resetToken : "";
  const password = typeof body.password === "string" ? body.password : "";
  const email = verifyResetSession(resetToken);

  if (!email) return fail("That reset session is invalid or has expired", 400);
  if (!isStrongPassword(password)) {
    return fail("Password must be 8+ characters with upper and lower case letters and a number", 400);
  }

  try {
    await dbConnect();
    const now = new Date();
    const resetRequest = await PasswordResetModel.findOneAndDelete({
      email,
      resetTokenHash: hashResetToken(resetToken),
      resetTokenExpiresAt: { $gt: now },
    });

    if (!resetRequest) {
      return fail("That reset session is invalid or has expired", 400);
    }

    const user = await UserModel.findOne({ email });
    if (!user) {
      await PasswordResetModel.deleteOne({ _id: resetRequest._id });
      return fail("We couldn't reset your password. Please try again.", 400);
    }

    user.password = password;
    await user.save();

    return Response.json({
      success: true,
      message: "Your password has been reset. You can sign in now.",
    });
  } catch (error) {
    console.error("Password reset failed:", error instanceof Error ? error.message : error);
    return fail("We couldn't reset your password. Please try again.", 500);
  }
}

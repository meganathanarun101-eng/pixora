import { NextResponse } from "next/server";
import { cookieName } from "@/lib/session";

export async function POST() {
  const response = NextResponse.json({ logged_out: true });
  response.cookies.set(cookieName, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return response;
}

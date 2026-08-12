import { NextResponse } from "next/server";
import { checkBackendStatus } from "@/lib/backendStatus";

export async function GET() {
  const status = await checkBackendStatus();
  return NextResponse.json(status, { status: status.backend === "up" ? 200 : 503 });
}

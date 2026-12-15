import { NextResponse } from "next/server";
import { askFinanceAssistant } from "@/lib/gemini/chat";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const text = url.searchParams.get("q") ?? "";
  const userId = url.searchParams.get("user") ?? "";

  const result = await askFinanceAssistant({ userId, text });
  return NextResponse.json(result);
}

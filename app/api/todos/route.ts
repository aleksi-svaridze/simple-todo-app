import { NextResponse } from "next/server";
import { createTodo, listTodos } from "@/lib/todos";

export async function GET() {
  return NextResponse.json(await listTodos());
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  if (!title) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }
  return NextResponse.json(await createTodo(title), { status: 201 });
}

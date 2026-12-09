import { NextResponse } from "next/server";
import { deleteTodo, getTodo, updateTodo } from "@/lib/todos";

type Ctx = { params: Promise<{ id: string }> };

const notFound = () =>
  NextResponse.json({ error: "Todo not found" }, { status: 404 });

export async function GET(_req: Request, { params }: Ctx) {
  const todo = await getTodo((await params).id);
  return todo ? NextResponse.json(todo) : notFound();
}

export async function PATCH(request: Request, { params }: Ctx) {
  const body = await request.json().catch(() => null);
  const patch: { title?: string; completed?: boolean } = {};
  if (typeof body?.title === "string") {
    const title = body.title.trim();
    if (!title) {
      return NextResponse.json({ error: "Title cannot be empty" }, { status: 400 });
    }
    patch.title = title;
  }
  if (typeof body?.completed === "boolean") patch.completed = body.completed;

  const todo = await updateTodo((await params).id, patch);
  return todo ? NextResponse.json(todo) : notFound();
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const ok = await deleteTodo((await params).id);
  return ok ? new NextResponse(null, { status: 204 }) : notFound();
}

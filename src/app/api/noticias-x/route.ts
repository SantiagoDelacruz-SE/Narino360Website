import { NextResponse } from "next/server";
import { body, editor, errorResponse, sameOrigin } from "@/lib/http";
import { AppError, xPostUrl } from "@/lib/domain";
import { listActivities } from "@/lib/db";
import { previewXPost } from "@/lib/x-news";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    await editor();
    const url = xPostUrl((await body(request)).url);
    if (listActivities().some((a) => a.xUrl === url))
      throw new AppError("Esta publicación de X ya está registrada.", 409);
    return NextResponse.json(await previewXPost(url));
  } catch (error) {
    return errorResponse(error);
  }
}

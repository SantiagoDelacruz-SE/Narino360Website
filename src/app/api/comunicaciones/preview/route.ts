import { editor, body, errorResponse, sameOrigin } from "@/lib/http";
import { facebookPreview } from "@/lib/facebook-preview";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    await editor();
    return Response.json(await facebookPreview((await body(request)).url));
  } catch (error) {
    return errorResponse(error);
  }
}

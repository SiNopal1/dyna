import { NextResponse } from "next/server";
import { DYNA_AI_SKILL_FILENAME, DYNA_AI_SKILL_MARKDOWN } from "@/lib/aiSkillContent";

export async function GET() {
  return new NextResponse(DYNA_AI_SKILL_MARKDOWN, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${DYNA_AI_SKILL_FILENAME}"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}

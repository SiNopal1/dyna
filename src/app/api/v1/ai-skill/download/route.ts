import { NextRequest, NextResponse } from "next/server";
import {
  DYNA_AI_SKILL_FILENAME,
  DYNA_AI_SKILL_MARKDOWN,
  DYNA_SHORT_ANSWER_SKILL_FILENAME,
  DYNA_SHORT_ANSWER_SKILL_MARKDOWN,
} from "@/lib/aiSkillContent";

export async function GET(request: NextRequest) {
  const skill = request.nextUrl.searchParams.get("skill");
  const isShortAnswer = skill === "short-answer";

  const filename = isShortAnswer ? DYNA_SHORT_ANSWER_SKILL_FILENAME : DYNA_AI_SKILL_FILENAME;
  const content = isShortAnswer ? DYNA_SHORT_ANSWER_SKILL_MARKDOWN : DYNA_AI_SKILL_MARKDOWN;

  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}

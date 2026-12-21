import { z } from "zod";
import { MAX_DESCRIPTION_LENGTH, MIN_DESCRIPTION_LENGTH } from "@/lib/workload/constants";
import { failure, guarded, readBody } from "@/lib/server/http";
import { runIntake, type IntakeFailure } from "@/lib/server/intake";
import { LIMITS_PER_IP, clientIp, withinLimit } from "@/lib/server/rate-limit";

export const maxDuration = 30;

const bodySchema = z.object({
  description: z.string().trim().min(MIN_DESCRIPTION_LENGTH).max(MAX_DESCRIPTION_LENGTH),
});

const FAILURES: Record<IntakeFailure, { status: number; message: string }> = {
  disabled: {
    status: 503,
    message: "Reading descriptions is switched off right now. Fill in the form below instead.",
  },
  budget: {
    status: 503,
    message:
      "We have used up today's AI budget. Fill in the form below instead. The numbers work the same way.",
  },
  timeout: {
    status: 504,
    message: "That took too long to read. Try again, or fill in the form below.",
  },
  error: {
    status: 502,
    message: "We could not read that just now. Try again, or fill in the form below.",
  },
  invalid: {
    status: 502,
    message: "We could not turn that into numbers we trust. Fill in the form below instead.",
  },
  not_a_workload: {
    status: 422,
    message:
      "That does not look like an LLM workload. Say what you use a model for and roughly how often.",
  },
};

export const POST = guarded(async (request) => {
  if (!(await withinLimit(LIMITS_PER_IP.intake, clientIp(request.headers)))) {
    return failure(
      429,
      "rate_limited",
      "You have used this 10 times in the last hour. Fill in the form below, or come back later.",
    );
  }
  const body = await readBody(request, bodySchema);
  if (!body) {
    return failure(
      400,
      "bad_request",
      `Write between ${MIN_DESCRIPTION_LENGTH} and ${MAX_DESCRIPTION_LENGTH.toLocaleString("en-US")} characters.`,
    );
  }

  const result = await runIntake(body.description);
  if (result.ok) return Response.json({ lines: result.lines });
  const { status, message } = FAILURES[result.reason];
  return failure(status, result.reason, message);
});

import { failure, guarded, readBody } from "@/lib/server/http";
import { LIMITS_PER_IP, clientIp, withinLimit } from "@/lib/server/rate-limit";
import { createReport } from "@/lib/server/reports";
import { workloadSchema } from "@/lib/workload/schema";

export const POST = guarded(async (request) => {
  if (!(await withinLimit(LIMITS_PER_IP.report, clientIp(request.headers)))) {
    return failure(429, "rate_limited", "Too many reports in the last hour. Try again later.");
  }
  const workload = await readBody(request, workloadSchema);
  if (!workload) return failure(400, "bad_request", "Some of the workload values are not valid.");
  const { id } = await createReport(workload);
  return Response.json({ id }, { status: 201 });
});

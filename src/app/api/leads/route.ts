import { leadSchema } from "@/lib/leads";
import { reportEmail, sendEmail } from "@/lib/server/email";
import { failure, guarded, readBody } from "@/lib/server/http";
import { saveLead } from "@/lib/server/leads";
import { LIMITS_PER_IP, clientIp, withinLimit } from "@/lib/server/rate-limit";
import { getReport } from "@/lib/server/reports";
import { siteUrl } from "@/lib/site";

export const POST = guarded(async (request) => {
  if (!(await withinLimit(LIMITS_PER_IP.lead, clientIp(request.headers)))) {
    return failure(429, "rate_limited", "Too many attempts in the last hour. Try again later.");
  }
  const lead = await readBody(request, leadSchema);
  if (!lead) return failure(400, "bad_request", "Check the email address and try again.");
  // Bots get the same answer as people, so they have no reason to try something else.
  if (lead.website) return Response.json({ emailed: true }, { status: 201 });

  const stored = await getReport(lead.reportId);
  if (!stored) return failure(404, "not_found", "We could not find that report.");

  const isNew = await saveLead(lead);
  // Repeats are not emailed again, so the form cannot be used to flood someone's inbox.
  const emailed = isNew
    ? await sendEmail(
        lead.email,
        reportEmail(lead.kind, stored.report, `${siteUrl()}/r/${stored.id}`),
      )
    : true;
  return Response.json({ emailed }, { status: 201 });
});

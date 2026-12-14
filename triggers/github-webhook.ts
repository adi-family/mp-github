import { agents, events, secrets, trigger } from "@adi/sdk";

if (!trigger.hasPayload()) {
  console.log("[github-webhook] empty payload (manual test fire) — nothing to process");
  process.exit(0);
}

const rawBytes = await trigger.rawPayload();
const headers = await trigger.headers();

const secretVar = trigger.extra("webhook_secret_env", "GITHUB_WEBHOOK_SECRET")!;
const webhookSecret = await secrets.get(secretVar);
const signature = headers["x-hub-signature-256"];

if (webhookSecret) {
  if (!signature?.trim()) {
    console.error("[github-webhook] missing X-Hub-Signature-256 header");
    process.exit(1);
  }
  if (
    !trigger.verifyHmac({
      secret: webhookSecret,
      signature,
      payload: rawBytes,
      algorithm: "sha256",
      prefix: "sha256=",
    })
  ) {
    console.error("[github-webhook] invalid X-Hub-Signature-256");
    process.exit(1);
  }
} else {
  console.warn(
    `[github-webhook] ${secretVar} is not set — skipping X-Hub-Signature-256 verification`,
  );
}

let payload: Record<string, any>;
try {
  payload = JSON.parse(new TextDecoder().decode(rawBytes));
} catch (err) {
  console.error(`[github-webhook] payload is not valid JSON: ${err}`);
  process.exit(1);
}

const rawEvent = (headers["x-github-event"] || "webhook").toLowerCase();
const ghEvent = rawEvent.replace(/[^a-z0-9_-]+/g, "_") || "webhook";
const rawAction = typeof payload.action === "string" ? payload.action.toLowerCase() : "";
const action = rawAction.replace(/[^a-z0-9_-]+/g, "_");
const eventKey = action ? `${ghEvent}.${action}` : ghEvent;

const repo: string = payload.repository?.full_name ?? "";
const sender: string = payload.sender?.login ?? "";
const pr = payload.pull_request;
const issue = payload.issue;
const workflowRun = payload.workflow_run;
const comment = payload.comment;

const title: string =
  pr?.title ??
  issue?.title ??
  workflowRun?.display_title ??
  workflowRun?.name ??
  payload.head_commit?.message?.split("\n")[0] ??
  payload.zen ??
  eventKey;
const url: string =
  comment?.html_url ??
  pr?.html_url ??
  issue?.html_url ??
  workflowRun?.html_url ??
  payload.compare ??
  payload.repository?.html_url ??
  "";
const number = pr?.number ?? issue?.number;
const conclusion: string = workflowRun?.conclusion ?? "";

console.log(
  `[github-webhook] ${eventKey}${repo ? ` ${repo}` : ""}${number ? `#${number}` : ""}: ${title}${url ? ` (${url})` : ""}`,
);

const summary = {
  event: ghEvent,
  ...(action ? { action } : {}),
  ...(repo ? { repository: repo } : {}),
  ...(sender ? { sender } : {}),
  ...(number !== undefined ? { number } : {}),
  ...(conclusion ? { conclusion } : {}),
  title,
  ...(url ? { url } : {}),
  ...(headers["x-github-delivery"] ? { delivery_id: headers["x-github-delivery"] } : {}),
};

if (trigger.extraBool("emit_events", true)) {
  const eventName = `github.${eventKey}`;
  try {
    await events.emit(eventName, summary);
  } catch (err) {
    console.error(`[github-webhook] failed to emit ${eventName}: ${err}`);
  }
}

if (ghEvent === "ping") {
  process.exit(0);
}

const agent = trigger.extra("agent");
const eventsRaw = trigger.extra(
  "events",
  "pull_request.opened,issues.opened,workflow_run.completed",
)!;
const allowedEvents =
  eventsRaw === "*"
    ? null
    : new Set(
        eventsRaw
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
      );

const matchesEvent =
  !allowedEvents || allowedEvents.has(eventKey) || allowedEvents.has(ghEvent);

// For workflow_run.completed, only launch the agent on failures unless explicitly matched by "*"
const skipPassingWorkflow =
  ghEvent === "workflow_run" &&
  action === "completed" &&
  conclusion === "success" &&
  eventsRaw !== "*";

if (agent && matchesEvent && !skipPassingWorkflow) {
  const lines = [
    `GitHub ${eventKey}${repo ? ` in ${repo}` : ""}${number ? ` (#${number})` : ""}: ${title}`,
    sender ? `Actor: ${sender}` : "",
    conclusion ? `Workflow conclusion: ${conclusion}` : "",
    url ? `URL: ${url}` : "",
    "",
    "Use the github MCP server to inspect the full context (diff, comments, or workflow logs), then summarize findings and recommended next steps.",
  ].filter((line, idx, arr) => line !== "" || (idx > 0 && idx < arr.length - 1));

  try {
    await agents.run(agent, { message: lines.join("\n") });
  } catch (err) {
    console.error(`[github-webhook] failed to launch agent ${agent}: ${err}`);
    process.exit(1);
  }
}

# GitHub

Connect ADI agents and assistants to [GitHub](https://github.com/github/github-mcp-server) through GitHub's official remote Model Context Protocol (MCP) server, and react automatically to incoming GitHub repository and organization webhooks.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `github` | GitHub's official Streamable HTTP MCP server (`https://api.githubcopilot.com/mcp/`) |
| trigger | `github-webhook` | Webhook trigger (`POST /api/hooks/github-webhook`) that verifies `X-Hub-Signature-256`, emits `github.<event>[.<action>]` ADI events, and optionally launches an agent |

## What it does

- **Repositories & code** — Browse files, branches, commits, releases, and search code across your repositories.
- **Pull requests & issues** — Create, triage, label, comment on, and review pull requests and issues.
- **Actions & security** — Inspect workflow runs, job logs, and repository security alerts.
- **Webhook automation** — Receive GitHub webhooks (`pull_request`, `issues`, `workflow_run`, `push`, etc.), verify HMAC-SHA256 signatures, emit `github.<event>[.<action>]` platform events, and optionally launch an agent to review PRs, triage issues, or diagnose failed CI runs.

## Install it

```sh
adi-mono marketplace install adi/github
```

This registers:

1. The `github` MCP server definition (`https://api.githubcopilot.com/mcp/`, Streamable HTTP transport) in your ADI MCP store.
2. The `github-webhook` webhook trigger (installed **disabled** by default).

Attach the MCP server to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp github
```

Verify both elements:

```sh
adi-mono mcp show github
adi-mono triggers show github-webhook
```

## Configure the webhook trigger

ADI includes a built-in end-to-end encrypted **ADI Relay**, so you do not need to expose a local port or run a separate tunnel.

1. **Register on ADI Relay and enable the trigger**:

```sh
adi-mono triggers save github-webhook --enabled true \
  --extra relay=public-eu \
  --extra agent=<your-agent>
```

This prints your public webhook URL (`https://eu.webhooks.withadi.dev/h/<endpoint_id>`).

2. **Add the webhook in GitHub** — In your repository or organization (**Settings → Webhooks → Add webhook**), paste the relay URL as the **Payload URL**, set **Content type** to `application/json`, enter a **Secret**, and choose the events you want (`Pull requests`, `Issues`, `Workflow runs`, etc.).

3. **Store the webhook secret in ADI** so `github-webhook` verifies `X-Hub-Signature-256` (HMAC-SHA256):

```sh
adi-mono secrets set GITHUB_WEBHOOK_SECRET "<your-webhook-secret>"
```

### Trigger settings (`[extra]`)

| key | default | description |
| --- | --- | --- |
| `webhook_secret_env` | `GITHUB_WEBHOOK_SECRET` | Name of the ADI secret holding your GitHub webhook secret for `X-Hub-Signature-256` verification. |
| `agent` | `""` | Optional ADI agent id to launch when a matching webhook arrives. |
| `events` | `pull_request.opened,issues.opened,workflow_run.completed` | Comma-separated GitHub `event.action` or `event` names that launch `agent` (`*` matches all; passing `workflow_run.completed` runs are skipped unless `*`). |
| `emit_events` | `true` | Emit `github.<event>[.<action>]` events onto the ADI event bus. |

## Authentication (MCP)

- **Transport**: Streamable HTTP (`https://api.githubcopilot.com/mcp/`)
- **Auth**: OAuth 2.1 — sign in with your GitHub account when prompted. All actions respect your existing repository and organization permissions.

## Verify

Once connected and authenticated, try asking your agent:

> "List my open pull requests across repositories."

## Links

- Official MCP documentation: https://github.com/github/github-mcp-server
- GitHub Webhooks documentation: https://docs.github.com/en/webhooks

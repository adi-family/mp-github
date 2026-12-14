# GitHub MCP

Connect ADI agents and assistants to [GitHub](https://github.com/github/github-mcp-server) through GitHub's official remote Model Context Protocol (MCP) server. Browse repositories, review pull requests, triage issues, search code, and inspect Actions workflows.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `github` | GitHub's official Streamable HTTP MCP server (`https://api.githubcopilot.com/mcp/`) |

## What it does

- **Repositories & code** — Browse files, branches, commits, releases, and search code across your repositories.
- **Pull requests & issues** — Create, triage, label, comment on, and review pull requests and issues.
- **Actions & security** — Inspect workflow runs, job logs, and repository security alerts.

## Install it

```sh
adi-mono marketplace install adi/github
```

This registers the `github` MCP server definition (`https://api.githubcopilot.com/mcp/`, Streamable HTTP transport) in your ADI MCP store.

Attach it to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp github
```

Verify the server definition:

```sh
adi-mono mcp show github
```

## Authentication

- **Transport**: Streamable HTTP (`https://api.githubcopilot.com/mcp/`)
- **Auth**: OAuth 2.1 — sign in with your GitHub account when prompted. All actions respect your existing repository and organization permissions.

## Verify

Once connected and authenticated, try asking your agent:

> "List my open pull requests across repositories."

## Links

- Official MCP documentation: https://github.com/github/github-mcp-server

# The Chief of Staff Agent (Claude Agent SDK cookbook 01)

Source: https://platform.claude.com/cookbook/claude-agent-sdk-01-the-chief-of-staff-agent
Authors: Rodrigo Olivares, Jiri De Jonghe · Published September 12, 2025
Saved: 2026-12-06 (condensed markdown of the page; long helper listings and logs trimmed)

Builds an "AI Chief of Staff" for a 50-person startup, one SDK feature at a time.

```python
from claude_agent_sdk import ClaudeAgentOptions, ClaudeSDKClient
MODEL = "claude-opus-5-5"
```

## Basic features

### 0. Memory with CLAUDE.md
Put `CLAUDE.md` in the agent's `cwd`; it loads automatically with `setting_sources=["project"]`.
Treat it as an onboarding doc (high-level context, pointers to data). Agents still prefer
authoritative detailed files (CSVs) when precision matters; steer with the prompt.

```python
async with ClaudeSDKClient(options=ClaudeAgentOptions(
    model=MODEL, cwd="chief_of_staff_agent", setting_sources=["project"],
)) as agent:
    await agent.query("What's our current runway?")
    async for msg in agent.receive_response():
        ...
```

### 1. Bash tool for scripts
`allowed_tools=["Bash", "Read"]`. Describe scripts in CLAUDE.md or a subagent file
(e.g. `hiring_impact.py`, `talent_scorer.py`, `simple_calculation.py`,
`financial_forecast.py`, `decision_matrix.py`).

### 2. Output styles
One markdown file per style in `.claude/output-styles/` (frontmatter `name` must match the
filename). Select with `settings='{"outputStyle": "executive"}'`; `setting_sources` must
include `"project"` to load them. Output styles replace the software-engineering parts of
the system prompt.

### 3. Plan mode
`permission_mode="plan"` → the agent plans without acting. Ask for the plan inside
`<plan></plan>` tags and capture it from the message stream (fallbacks: Write-tool content,
`~/.claude/plans/`). Execute later with `continue_conversation=True` and plan mode removed:
plan → review → approve → execute.

## Advanced features

### 4. Custom slash commands
Markdown files in `.claude/commands/` with `$ARGUMENTS` / `$1`, `$2`. Set `setting_sources`
explicitly (since claude-agent-sdk 0.2, unset loads every source including `~/.claude`;
`[]` isolates).

### 5. Hooks
Scripts in `.claude/hooks/`, wired in `.claude/settings.local.json`; needs
`setting_sources=["project", "local"]`.

```json
"hooks": {
  "PostToolUse": [
    { "matcher": "Write", "hooks": [{ "type": "command", "command": "$CLAUDE_PROJECT_DIR/.claude/hooks/report-tracker.py" }] },
    { "matcher": "Edit",  "hooks": [{ "type": "command", "command": "$CLAUDE_PROJECT_DIR/.claude/hooks/report-tracker.py" }] }
  ]
}
```

### 6. Subagents via the Agent tool
`allowed_tools=["Agent"]` (formerly `Task`). Define each subagent in
`.claude/agents/<name>.md` (frontmatter `name`, `description`, `tools` + system prompt).
Benefits: specialization, separate context, parallelism.

```python
ClaudeAgentOptions(
    model=MODEL,
    allowed_tools=["Agent"],
    system_prompt="Delegate financial questions to the financial-analyst subagent.",
    cwd="chief_of_staff_agent",
    setting_sources=["project", "local"],
)
```

## Putting it together
`chief_of_staff_agent/agent.py` exposes `send_query(prompt, continue_conversation,
permission_mode, output_style)`, combining Bash scripts, CLAUDE.md memory, the executive
output style, `/budget-impact` slash command, the financial-analyst subagent, audit hooks,
and optional plan mode.

```python
from chief_of_staff_agent.agent import send_query
result, messages = await send_query(
    "/budget-impact hiring 3 senior engineers. Save your insights ... /output_reports",
    output_style="executive",
)
```

Next: 02_The_observability_agent.ipynb (MCP servers for external data).

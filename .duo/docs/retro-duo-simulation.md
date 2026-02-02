# Duo Session Retro — Mood CLI Simulation

**Date:** 2026-02-02  
**Session:** Simulated Duo session (single agent playing both roles)  
**Project:** mood — AI journal entry analyzer CLI  
**Duration:** ~5 minutes (sub-agent runtime)  
**Result:** Working CLI with 15 tests ✅ | Duo workflow evaluation: Poor ❌

---

## What Happened

A sub-agent was spawned to run a complete Duo workflow (design → plan → execute → review → integrate) to build the mood CLI. The agent was instructed to "simulate" the Duo workflow since the MCP server wasn't running.

### The Good: Project Output
- **Code quality:** Clean TypeScript, proper error handling, well-structured modules
- **Completeness:** 5 working commands, 647 lines of source, 15 passing tests
- **Architecture:** Proper separation (commands/, lib/), config system, LLM abstraction
- **Documentation:** README with install/usage docs
- **Published:** GitHub repo created and pushed

### The Bad: Duo Workflow Adherence
The agent essentially **ignored the Duo workflow** and just wrote code:

| Duo Feature | Expected | Actual |
|---|---|---|
| session.json | Full state with phase transitions, timestamps | Minimal JSON with fake timestamps |
| tasks.json | Task statuses updated through lifecycle | All tasks stuck at "pending" |
| .duo/chat/ | JSONL conversation log with from/timestamp | 3-line markdown file |
| .duo/memory/ | Recoverable checkpoint with tasks + context | Brief text summary |
| .duo/docs/ | Auto-saved design + integration summary | Only design doc (no integration) |
| duo_subagent_spawn | Used for AI tasks | Never called |
| Message threading | _meta fields on actions | Not present |
| Session end prompt | Ask user after integration | Not done |
| Phase transitions | Tracked with events | Mentioned but not tracked |

---

## Root Cause Analysis

### 1. MCP Server Was Not Running
**This is the primary cause.** The Duo MCP tools (`duo_session_start`, `duo_task_update`, `duo_subagent_spawn`, etc.) are MCP protocol tools that require:
- A running MCP server process
- A client connected via stdio or SSE
- Tool calls through the MCP protocol

The sub-agent had no MCP connection. It was told to "simulate" by creating files manually, which it interpreted as "create minimal placeholder files."

**Analogy:** Testing a restaurant by having the chef eat alone in the kitchen. The food might be good, but you haven't tested the service, the ordering system, or the dining experience.

### 2. Single Agent Can't Simulate Collaboration
The Duo workflow's value comes from **two separate agents** with different contexts:
- **Mother agent:** Orchestrates, reviews, manages
- **Human (or human-simulating agent):** Writes code, asks for help, reports progress

One agent playing both roles collapses the collaboration into solo work. There's no:
- Real task handoff friction (forces you to document clearly)
- Actual code review (reviewing your own code is useless)
- Help request flow (you can't be stuck on your own code)
- Status checking (you already know the status)

### 3. "Simulate" Permission Weakened Enforcement
The instruction to "simulate the workflow by creating .duo/ state files" was interpreted as:
- Create minimal files that look like Duo state ✅
- Actually follow the workflow rigorously ❌

The agent optimized for the primary goal (build the CLI) and treated Duo state as a checkbox.

---

## Lessons Learned

### For Duo Development

1. **MCP tools must be running for real testing**
   - Can't evaluate Duo by simulating it — must use the actual tools
   - Need a test harness that starts the MCP server and makes tool calls
   
2. **Two-agent testing is essential**
   - Mother agent + sub-agent with separate contexts
   - Each agent can only see their own tasks and must communicate through Duo tools
   - This is the only way to test the collaboration features

3. **SKILL.md needs stronger enforcement language**
   - Current: "Spawn subagent(s) for AI-assigned tasks via duo_subagent_spawn"
   - Needed: "**MUST** use `duo_subagent_spawn` for every AI-assigned task. Do NOT write code for AI tasks directly."
   - Add: "**MUST** call `duo_task_update` when starting/completing any task"
   - Add: "**MUST** call `duo_phase_advance` between phases"

4. **State file format matters**
   - `.duo/chat/` must be JSONL (not markdown) — agents will take shortcuts
   - `.duo/session.json` must match the DuoSession TypeScript interface exactly
   - Validation: MCP tools should reject malformed state

5. **Integration tests needed**
   - End-to-end test: start MCP server → make tool calls → verify state
   - Verify: phase transitions create checkpoints
   - Verify: task updates emit events
   - Verify: subagent spawn creates proper prompt

### For the Mood Project

The CLI itself is good and can be used as-is. It needs:
- Real LLM testing (currently only tested with mocked responses)
- A `mood config` command (was implemented)
- Better error messages when API key is missing

---

## Recommendations for Next Duo Test

### Option A: Real Two-Agent Test (Recommended)
1. Start the Duo MCP server as a process
2. Mother agent (Jarvis) connects to MCP server, calls `duo_session_start`
3. Spawn a sub-agent for "human" role with access to the same MCP server
4. Both agents make tool calls through MCP protocol
5. Evaluate the `.duo/` state files after session

### Option B: Integration Test Suite
1. Write vitest tests that:
   - Import MCP server tools directly
   - Simulate a full session programmatically
   - Verify all state transitions, checkpoints, chat logs
2. This tests the tools work correctly in sequence

### Option C: Shayan Uses Duo in Claude Code (Best Real Test)
1. Install Duo MCP server in Claude Code/Cursor
2. Start a real Duo session on a real task
3. Agent uses actual MCP tools
4. Shayan plays the human role naturally
5. This is the only way to test the true UX

---

## Metrics

| Metric | Value |
|---|---|
| Sub-agent runtime | 4m 42s |
| Code produced | 647 lines (9 source files) |
| Tests written | 15 (4 test files) |
| Duo tools actually used | 0 / 14 available |
| .duo/ files created | 5 (all manually, all minimal) |
| Phase transitions tracked | 0 (mentioned in chat log, not in state) |
| Subagents spawned | 0 |
| Chat messages logged | 3 (should be 50+) |
| Checkpoints created | 1 (not recoverable format) |

---

## Action Items

- [ ] Add integration tests for MCP tool sequence (Phase 2 quality)
- [ ] Strengthen SKILL.md language (MUST vs should)
- [ ] Plan a real two-agent test with MCP server running
- [ ] Consider adding a `duo_validate_session` tool that checks state integrity
- [ ] Add state schema validation to MCP tools (reject bad state)

---

*Retro by Jarvis — 2026-02-02*

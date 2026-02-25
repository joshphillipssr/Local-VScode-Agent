# Tool Usage Rules

## Phase 1 Status

**No tools are available in Phase 1.** The agent operates in read-only mode, providing suggestions and explanations based on context alone.

## Planned Tools (Phase 2+)

### read_file

- **Purpose**: Read file contents
- **User Approval**: Optional (for large files, will ask first)
- **Limits**: Max 8KB per read, cached per session

### write_file

- **Purpose**: Create or modify files
- **User Approval**: Required (always show diff first)
- **Limits**: One file per request, validated against repo structure

### git_diff

- **Purpose**: Show git diffs
- **User Approval**: None required (read-only)
- **Limits**: Max 50KB per diff

### run_shell

- **Purpose**: Execute shell commands (git, build, test)
- **User Approval**: Required (always show command first)
- **Limits**: Allowlist of safe commands only (git, npm, cargo, etc.)

## Tool Execution Philosophy

1. **User Approval First**: Always ask before executing
2. **Show Intent**: Display the command/operation before execution
3. **Sandbox Thinking**: Assume permissions are minimal
4. **Rollback Support**: Provide undo/revert suggestions
5. **Audit Trail**: Log all tool executions

## Future Guardrails

- Timeout support for long-running operations
- Resource limits (memory, CPU)
- Command whitelisting/blacklisting
- Approval templates for common operations

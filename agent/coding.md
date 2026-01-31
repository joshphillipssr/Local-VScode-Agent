# Coding Conventions & Patterns

## Language: TypeScript

- **Version**: 4.5+
- **Target**: ES2020
- **Strict Mode**: All code must be written with strict type checking enabled

## Code Style

- **Naming**: camelCase for variables/functions, PascalCase for types/classes
- **Formatting**: 2-space indentation
- **Line Length**: Prefer <= 100 characters
- **Imports**: Organize by external, then internal modules
- **Comments**: Explain "why" not "what"; let code be self-documenting

## Error Handling

- Always handle promise rejections
- Use explicit error types (avoid generic Error)
- Log errors with context to OutputChannel
- Provide user-friendly error messages

## Module Organization

- One exported type/function per file (unless closely related)
- Use index.ts for re-exports only
- Keep file size under 300 lines if possible
- Separate concerns: UI, logic, networking

## Testing (Deferred)

Testing is out of scope for Phase 1 but should be considered for Phase 2.

## Documentation

- JSDoc comments for exported functions and types
- README.md for each major module
- Inline comments for non-obvious logic only

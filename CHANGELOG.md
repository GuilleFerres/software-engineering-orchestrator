# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- SEO-001 repository foundations: README, AGENTS, CLAUDE, PRODUCT, ARCHITECTURE, ROADMAP, SECURITY, and this changelog.
- ADR-0001 to ADR-0009 recording the SEO-001 technical decisions.
- SEO-000 capability discovery evidence.
- Architecture notes: layer model, security layers, and open questions.
- `.gitignore`, including the Gentle AI `.atl/` directory.
- SEO-002 experimental validation evidence (E01–E09) and the ADR-0006 clarification about `origin`.
- SEO-003 design: role definitions, Zod-syntax contracts, layered policy design, and ADR-0010 and ADR-0011.

- SEO-004 Policy Engine: Zod contracts, effective-policy resolution (ceiling ∩ profile), pure pre-flight evaluation, and post-run audit logic, with Vitest tests at 100% coverage.
- SEO-005 provider router: closed routing table, capability-catalog snapshot, reasoning-option translation, `checkRequested` shared with the pre-flight; ADR-0012 (proposed) and router design note.
- Tooling: `package.json`, `tsconfig.json`, `vitest.config.ts`, `.npmrc` (`ignore-scripts`, exact versions) and a lockfile.

### Changed

- `TaskRequest.requested.effort` replaced by an `options` map (matches T3 `delegate_task` target options).
- Open questions Q1–Q8 updated from SEO-002 evidence; Q9 added.

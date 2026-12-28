# Data Model

Un-encodable persistence, downgrade, caching, and priority-lane invariants across the daemon (`$PASEO_HOME`) and client stores.

## Store surface and identity rules

- **Store surface:** Each store method maps to one SQL statement or transaction. Callers never coordinate read-merge-write locks, queues, or uniqueness races outside the store.
- **Opaque IDs and lexical roots:** Normalize project roots with `path.resolve`, never `realpath`. New `projectId` (`prj_<16 hex>`) and `workspaceId` (`wks_<hex>`) values are opaque; never parse or rekey them. Legacy path- or remote-shaped IDs remain readable without merging.
- **`projectKey`:** Persisted cross-host equivalence metadata. Consumers never derive it from live Git.
- **`cwd` vs `worktreeRoot`:** Intentionally differ for subprojects inside a worktree. Archive runs lifecycle teardown from `cwd` and removes `worktreeRoot` only after its last active reference disappears.
- **Memory caching:** Only unarchived agents and active workspaces stay cached in memory (long-lived hosts carry roughly 100 archived rows per active row). Queries that include archived records must use SQLite indexes; never load the whole table.

## Daemon database

`$PASEO_HOME/paseo.db` uses `node:sqlite` (requires Node 22.16 or newer) and stores agents, workspaces, timelines, message queues, receipts, subscriptions, access control, and MCP tokens.

- **Migrations and downgrades:** Pending migrations run in one startup transaction. Mark destructive changes `breaking` so `schema_versions.min_reader_version` stops older daemons with `DatabaseSchemaTooNewError`. Additive migrations keep older daemons working.
- **Open failures:** `DatabaseOpenError` stops the daemon. Never delete or recreate `paseo.db`.
- **Permissions and durability:** Enforce mode `0600` on `paseo.db`, `-wal`, and `-shm` on every open. Use WAL with `synchronous = NORMAL`.
- **Checkpointing:** SQLite auto-checkpoint stalled the event loop for up to 100 ms during streaming. Keep auto-checkpoint disabled in favor of the worker thread (re-enable only if the worker exits).
- **Synchronous callbacks:** `read` and `write` callbacks must stay synchronous so transactions never span an `await` or interleave.
- **JSON-string columns:** Store text and structured payloads as JSON strings so NUL bytes and lone surrogates round-trip through `node:sqlite`.
- **Legacy migration and copy scripts:** Older daemons cannot read records moved into `paseo.db`. Restoring `agents.migrated/` or `workspaces*.json.migrated` is the only rollback. Tools copying `$PASEO_HOME` metadata must use `scripts/copy-stored-agents.mjs` and `scripts/copy-stored-workspaces.mjs`.
- **Access control downgrade:** Downgrading to `v0.22.4` keeps host passwords enforced, but drops access control and invite-only relay enforcement until re-upgrade (data stays intact on disk).
- **Receipts retention:** Finished receipts expire after 14 days. In-flight creations and `pending` messages are never deleted because their outcome is unknown.

### Agent message queues

Undelivered per-recipient messages persist in `paseo.db` as JSON strings so NUL bytes and lone surrogates survive restarts. See [agent-lifecycle.md](agent-lifecycle.md).

### Agent subscriptions

Durable subscriber-to-target edges in `paseo.db` are unique per `(subscriber_agent_id, target_agent_id, COALESCE(target_server_id, ''))`. Legacy `finish-subscriptions.json` migrates once and renames to `.migrated`. See [agent-lifecycle.md](agent-lifecycle.md#relationships).

## Usage ledger

**Path:** `$PASEO_HOME/usage-ledger/{agentId}.json`

The usage ledger stores normalized token and cost contributions emitted by agent providers. It is independent from agent records and timeline history, so archived agents keep their historical usage and daemon restart can rebuild lifetime and today totals without live provider state.

Each file contains:

| Field           | Type                   | Description                                                                   |
| --------------- | ---------------------- | ----------------------------------------------------------------------------- |
| `version`       | `1`                    | Store payload version                                                         |
| `records`       | `UsageLedgerRecord[]`  | Contribution records for one agent                                            |
| `snapshotBases` | `UsageSnapshotBasis[]` | Last accepted turn-scoped provider snapshot used to dedupe and compute deltas |

`UsageLedgerRecord` stores `agentId`, `provider`, `basisScope: "turn"`, `usageTurnKey`, optional `sessionId` / `workspaceId` / `model` / `turnId`, `cwd`, `sourceEventType`, `timestamp`, `basisKey`, `usage`, and normalized `contribution`. A historical cost backfill adds `costPricingRevision`; receipt IDs remain unchanged.

`contribution` only accumulates `inputTokens`, `cachedInputTokens`, `outputTokens`, and `totalCostUsd`. Context-window fields remain in the raw usage snapshot when provided, but they are not included in contribution totals or record identity.

The ledger uses turn-scoped snapshot bases. `usage_updated` and `turn_completed` for the same turn share one `basisKey`, and identical final snapshots do not double-count. Provider snapshot regressions within the same turn are treated as stale events and do not write negative contribution or lower the stored basis.

Provider adapters must normalize native usage semantics into a monotonic, turn-scoped snapshot before emitting usage events. In particular, Codex app-server reports both a thread-cumulative `total` and a request-scoped `last`; its adapter derives thread-total deltas, accumulates them within the active Paseo turn, and uses `last` only as the safe baseline for the first observation or a native counter reset. Passing `last` through directly causes valid later requests to look stale, while passing the full thread `total` through would recount resumed history. A `usageTurnKey` must also remain unique across provider-session and daemon restarts because snapshot bases persist beyond either process.

Writes use `writeJsonFileAtomic`. Files are parsed with Zod at daemon bootstrap; corrupt or schema-invalid ledger files are logged and skipped instead of blocking agent lifecycle. There is no migration framework. Compatibility is maintained by accepting optional fields and keeping new persisted data isolated from the agent record schema.

### Cost estimates

Codex estimates use the bundled LiteLLM snapshot in `packages/server/src/server/model-pricing/`.
Update it with `npm run pricing:update -- <full LiteLLM commit SHA>` (omit the SHA to resolve
upstream main). Review the rates and run the pricing tests before releasing. Keep the source
revision and license with the snapshot. Runtime pricing never fetches GitHub.

Match provider and model exactly; do not infer unknown variants from a family prefix. Select
long-context rates per request, not from the turn's accumulated tokens. Codex fast mode uses
Priority rates. Missing models, unsupported tiers and incomplete counts remain unpriced;
the status bar exposes partial amounts instead of silently treating missing cost as zero.

After loading the ledger, queue missing Codex cost backfill outside daemon readiness and
serialize it with live writes. Preserve existing costs and never reprice history when the
catalogue changes. Turns with any existing cost are excluded because a later cumulative
snapshot may already cover earlier missing amounts. Historical records without a service tier
use standard pricing, and each recorded token delta is treated as one request; these remain
estimates because old receipts did not preserve every request boundary. This backfill does not
rewrite provider transcripts.

## Saved Prompt library

**Path:** `$PASEO_HOME/prompt-library.json`

The daemon owns one saved Prompt library for the Host. Every browser, desktop app, mobile app, and
terminal connected to that Host reads and changes the same collection. Prompts are not scoped to a
project, workspace, or agent.

```typescript
{
  version: 1,
  items: Array<{
    id: string;
    title: string;
    content: string;
  }>
}
```

Writes are atomic and serialized. Skip malformed individual entries so one bad Prompt does not hide
the rest. Treat malformed JSON or a malformed root envelope as a load error; normal CRUD must not
overwrite it, while an explicit clear can recover the library.

`@paseo:prompt-library` is the legacy app-local AsyncStorage key. On the first library open, the app
asks before merging valid legacy entries into the current Host. Merge is idempotent by exact
normalized title and content, preserves Host order, and allocates a new ID when an imported ID
collides. Remove the legacy key only after the Host merge succeeds so a failed migration can be
retried without data loss.

## Schedule targets

Persist `{ type: "agent", agentId }` to reuse a session or `{ type: "new-agent", config }` to start a new one. Keep the selected target across edits and restarts.

## Daemon config and compound commits

- **`config.json` strict parsing:** `PersistedConfigSchema` parses strictly, so older daemons drop unknown fields on write. Gate new config UI on `server_info.features.*`.
- **Profile list semantics:** `terminalProfiles` and `agentProfiles` replace wholesale (never merge). For `terminalProfiles`, absent means defaults while `[]` means none; for `agentProfiles`, both mean none.
- **`paseoTools` scope:** Controls catalog visibility only. It is not a security boundary for agents with shell access.
- **Skill selection:** `agents.skills.selection` does not persist installed state; installed state is derived from disk.
- **Workspace label compound commit:** `workspace-labels.transaction.json` flipping to committed is the durable commit point. Recovery rolls back prepared-only transactions and never reapplies stale after-images over later mutations. If state is uncertain live, writes freeze with `workspace_label_storage_uncertain` until restart.

## Client stores

### Replica row store

IndexedDB (web/Electron) and `expo-sqlite` (native) store typed `(serverId, kind, id)` rows. The store is unencrypted at rest.

- **Cap and eviction:** 32 MiB budget with whole-host LRU eviction. Track `(key, utf8ByteSize)` only in memory, never payloads.
- **IndexedDB size index:** Opening an IndexedDB written before the size index existed drops its rows so uncounted rows cannot bypass the budget.
- **Cross-tab safety:** Tabs commit directory deltas only when the persisted checkpoint revision matches the revision they read or wrote.
- **Schema stability:** Add new row kinds without bumping the schema version; a bump drops every cached row. Older builds skip unknown kinds and delete them on the next baseline replacement, so new kinds must be optional on read.
- **Atomicity:** Directory changes and their checkpoint commit together. Invalid directory rows repair together with their checkpoint so a launch cannot accept a partial baseline.
- **Accounts row:** Holds host account metadata for prompt authors across disconnects; permissions, devices, and invites are never saved.

### Saved hosts

`@paseo:daemon-registry` is shared across all builds on a device (including downgrades) and holds passwords. Never remove this key. Read entries individually, skip unreadable ones, and write them back on every save.

## Git process limits

Every daemon Git command shares global rate (default 64 starts/s) and concurrency (default 8) limits across three priority lanes: `high` (worktree create/archive), `normal` (caller-waited operations such as diffs), and `background` (reconciliation, watcher/poll refreshes, fetches).

Daemon-initiated fan-out must run in `background`. One rescan over ~90 worktrees queues over 1,000 commands and starved cold diffs when run in `normal`.

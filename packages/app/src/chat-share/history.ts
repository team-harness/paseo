import type { AgentProvider } from "@getpaseo/protocol/agent-types";
import { parseTree, type Node as JsonNode, type ParseError } from "jsonc-parser";
import type {
  DaemonClient,
  FetchAgentTimelinePayload,
  ProviderSubagentTimelinePayload,
} from "@getpaseo/client/internal/daemon-client";
import { fetchAgentTimelineOnce } from "@/timeline/fetch-agent-timeline-once";
import { processTimelineResponse, type TimelineCursor } from "@/timeline/session-stream-reducers";
import { planTimelineOlderFetch, planTimelineTailFetch } from "@/timeline/timeline-sync-plan";
import { applyStreamEvent, type StreamItem } from "@/types/stream";

// Canonical schema is owned by https://github.com/team-harness/threadshare.
export const THREADSHARE_HISTORY_FORMAT = "threadshare-history@v1" as const;
export const THREADSHARE_HISTORY_SCHEMA_VERSION = 1 as const;

export type SharedChatEntry =
  | {
      id: string;
      createdAt: string;
      kind: "message";
      role: "user" | "assistant";
      markdown: string;
    }
  | {
      id: string;
      createdAt: string;
      kind: "tool";
      name: string;
      status: "running" | "completed" | "failed" | "canceled";
      input?: unknown;
      output?: unknown;
      error?: unknown;
    }
  | { id: string; createdAt: string; kind: "thought"; text: string; status: "loading" | "ready" }
  | {
      id: string;
      createdAt: string;
      kind: "todo";
      items: Array<{ text: string; completed: boolean }>;
    }
  | {
      id: string;
      createdAt: string;
      kind: "activity";
      message: string;
      level: "system" | "info" | "success" | "error";
    }
  | {
      id: string;
      createdAt: string;
      kind: "compaction";
      status: "loading" | "completed";
      trigger?: "auto" | "manual";
      preTokens?: number;
    };

export interface PaseoChatHistory {
  format: typeof THREADSHARE_HISTORY_FORMAT;
  schemaVersion: typeof THREADSHARE_HISTORY_SCHEMA_VERSION;
  exportedAt: string;
  conversation: {
    id: string;
    title: string;
    source: "paseo";
    provider?: string;
    model?: string;
  };
  entries: SharedChatEntry[];
}

export interface ExportChatHistoryInput {
  agentId: string;
  title: string;
  provider?: AgentProvider;
  model?: string | null;
  items: readonly StreamItem[];
  exportedAt?: Date;
}

export interface LoadCompleteChatHistoryInput {
  client: Pick<DaemonClient, "fetchAgentTimeline">;
  agentId: string;
  localTail: readonly StreamItem[];
  liveHead: readonly StreamItem[];
}

export interface LoadCompleteProviderSubagentChatHistoryInput {
  client: Pick<DaemonClient, "fetchProviderSubagentTimeline">;
  parentAgentId: string;
  subagentId: string;
}

interface TimelineSnapshot {
  tail: StreamItem[];
  head: StreamItem[];
  cursor: TimelineCursor | undefined;
}

const REDACTED_VALUE = "[REDACTED]";
const BEARER_PROSE_TERMS = new Set([
  "authentication",
  "authorization",
  "credential",
  "credentials",
  "mechanism",
  "middleware",
  "protocol",
  "specification",
  "standard",
]);
const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

interface JsonRedaction {
  offset: number;
  length: number;
  text: string;
}

function isSensitiveKey(key: string): boolean {
  const normalized = key.replace(/[^a-z0-9]/gi, "").toLowerCase();
  const isTokenMetric =
    /^(?:input|output|prompt|completion|cached|reasoning|total|max|min)tokens?(?:count|used|usage|limit|remaining|type|status|expires|expiry|ttl|length)?$/.test(
      normalized,
    ) ||
    /^tokens?(?:count|used|usage|limit|remaining|max|min|type|status|expires|expiry|ttl|length)$/.test(
      normalized,
    );
  const isAuthMetadata =
    /^(?:auth|oauth|authentication|authorization)(?:status|state|enabled|mode|type|scheme|required)$/.test(
      normalized,
    );
  if (isTokenMetric || isAuthMetadata) return false;

  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const wordForms = words.flatMap((word) =>
    word.endsWith("s") ? [word, word.slice(0, -1)] : [word],
  );
  const hasSensitiveWord = wordForms.some((word) =>
    [
      "auth",
      "authentication",
      "authorization",
      "cookie",
      "credential",
      "oauth",
      "passphrase",
      "passwd",
      "password",
      "secret",
      "token",
    ].includes(word),
  );
  if (hasSensitiveWord) return true;

  const hasSensitiveKey =
    wordForms.includes("key") &&
    ["access", "api", "encryption", "private", "secret", "signing", "ssh"].some((word) =>
      wordForms.includes(word),
    );
  if (hasSensitiveKey) return true;

  const forms = normalized.endsWith("s") ? [normalized, normalized.slice(0, -1)] : [normalized];
  const sensitiveNames = [
    "accesskey",
    "apikey",
    "auth",
    "authentication",
    "authorization",
    "credential",
    "clientsecret",
    "passphrase",
    "passwd",
    "password",
    "privatekey",
    "secret",
    "secretkey",
    "token",
    "accesskeyid",
    "accesskeysecret",
    "secretaccesskey",
    "refreshtoken",
    "sessiontoken",
    "cookie",
  ];
  return forms.some((form) => sensitiveNames.some((name) => form === name || form.endsWith(name)));
}

function isBasicCredential(value: string): boolean {
  const unpadded = value.replace(/=+$/, "");
  if (unpadded.length < 2 || unpadded.length % 4 === 1) return false;

  let bits = 0;
  let bitCount = 0;
  for (const character of unpadded) {
    const sextet = BASE64_ALPHABET.indexOf(character);
    if (sextet < 0) return false;
    bits = (bits << 6) | sextet;
    bitCount += 6;
    if (bitCount < 8) continue;
    bitCount -= 8;
    const byte = (bits >> bitCount) & 0xff;
    if (byte === 0x3a) return true;
    bits &= (1 << bitCount) - 1;
  }
  return false;
}

function redactPlainText(value: string): string {
  return value
    .replace(
      /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
      REDACTED_VALUE,
    )
    .replace(/\b([a-z][a-z0-9+.-]*:\/\/[^:\s/@]+:)[^@\s/]+@/gi, `$1${REDACTED_VALUE}@`)
    .replace(
      /((?:"|')?(?:api[_-]?keys?|access[_-]?key(?:s|[_-]?(?:ids?|secrets?))?|secret[_-]?access[_-]?keys?|access[_-]?tokens?|refresh[_-]?tokens?|session[_-]?tokens?|auths?|authentications?|authorizations?|cookies?|credentials?|client[_-]?secrets?|passwords?|private[_-]?keys?|secrets?|tokens?)(?:"|')?\s*[:=]\s*)(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?:Basic|Bearer|Token)\s+[A-Za-z0-9._~+/=-]+|[^\s,;]+)/gi,
      `$1${REDACTED_VALUE}`,
    )
    .replace(/\b(Basic)\s+([A-Za-z0-9+/]+={0,2})/gi, (match, scheme, token) =>
      isBasicCredential(token) ? `${scheme} ${REDACTED_VALUE}` : match,
    )
    .replace(/\b(Bearer)\s+([A-Za-z0-9._~+/=-]+)/gi, (match, scheme, token) =>
      /^[A-Za-z]+$/.test(token) && BEARER_PROSE_TERMS.has(token.toLowerCase())
        ? match
        : `${scheme} ${REDACTED_VALUE}`,
    )
    .replace(/\b[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, REDACTED_VALUE)
    .replace(/\b(?:sk|rk)[-_][A-Za-z0-9_-]{8,}\b/g, REDACTED_VALUE)
    .replace(/\b(?:ghp|gho|ghu|ghs|github_pat)_[A-Za-z0-9_]{8,}\b/g, REDACTED_VALUE)
    .replace(
      /\b(?:AKIA[0-9A-Z]{16}|LTAI[A-Za-z0-9]{8,}|AIza[A-Za-z0-9_-]{20,}|xox[baprs]-[A-Za-z0-9-]{8,})\b/g,
      REDACTED_VALUE,
    );
}

function collectJsonRedactions(node: JsonNode, redactions: JsonRedaction[]): void {
  if (node.type === "property") {
    const keyNode = node.children?.[0];
    const valueNode = node.children?.[1];
    if (!valueNode) return;

    if (typeof keyNode?.value === "string" && isSensitiveKey(keyNode.value)) {
      redactions.push({
        offset: valueNode.offset,
        length: valueNode.length,
        text: JSON.stringify(REDACTED_VALUE),
      });
      return;
    }

    collectJsonRedactions(valueNode, redactions);
    return;
  }

  if (node.type === "string" && typeof node.value === "string") {
    const redacted = redactPlainText(node.value);
    if (redacted !== node.value) {
      redactions.push({ offset: node.offset, length: node.length, text: JSON.stringify(redacted) });
    }
    return;
  }

  for (const child of node.children ?? []) {
    collectJsonRedactions(child, redactions);
  }
}

function redactJsonText(value: string): string | undefined {
  const errors: ParseError[] = [];
  const root = parseTree(value, errors);
  if (!root || errors.length > 0) return undefined;

  const redactions: JsonRedaction[] = [];
  collectJsonRedactions(root, redactions);

  let redacted = value;
  for (const replacement of redactions.sort((left, right) => right.offset - left.offset)) {
    redacted =
      redacted.slice(0, replacement.offset) +
      replacement.text +
      redacted.slice(replacement.offset + replacement.length);
  }
  return redacted;
}

function redactSecrets(value: string): string {
  return redactJsonText(value) ?? redactPlainText(value);
}

function toJsonValue(value: unknown): unknown {
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "string") return redactSecrets(value);
  if (typeof value === "number") return Number.isFinite(value) ? value : String(value);
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map(toJsonValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, child]) =>
        isSensitiveKey(key) ? [key, REDACTED_VALUE] : [key, toJsonValue(child)],
      ),
    );
  }
  return value === undefined ? undefined : String(value);
}

function iso(value: Date): string {
  return value.toISOString();
}

function cursorForTimelinePage(page: FetchAgentTimelinePayload): TimelineCursor | undefined {
  if (!page.startCursor || !page.endCursor) {
    return undefined;
  }

  return {
    epoch: page.epoch,
    startSeq: page.startCursor.seq,
    endSeq: page.endCursor.seq,
  };
}

function applyTimelinePage(input: {
  page: FetchAgentTimelinePayload;
  snapshot: TimelineSnapshot;
  isInitial: boolean;
}): TimelineSnapshot {
  const result = processTimelineResponse({
    payload: input.page,
    currentTail: input.snapshot.tail,
    currentHead: input.snapshot.head,
    currentCursor: input.snapshot.cursor,
    isInitializing: input.isInitial,
    hasActiveInitDeferred: input.isInitial,
    initRequestDirection: "tail",
    sendingClientMessageIds: [],
  });

  return {
    tail: result.tail,
    head: result.head,
    cursor: result.cursor ?? undefined,
  };
}

export async function loadCompleteChatHistory({
  client,
  agentId,
  localTail,
  liveHead,
}: LoadCompleteChatHistoryInput): Promise<StreamItem[]> {
  let page = await fetchAgentTimelineOnce(client, agentId, planTimelineTailFetch());
  let snapshot = applyTimelinePage({
    page,
    snapshot: {
      tail: [...localTail],
      head: [...liveHead],
      // The captured live head must survive its canonical counterpart from the tail page.
      cursor: cursorForTimelinePage(page),
    },
    isInitial: true,
  });

  while (page.hasOlder) {
    if (!snapshot.cursor) {
      throw new Error("Unable to load the complete conversation history");
    }

    const nextPage = await fetchAgentTimelineOnce(
      client,
      agentId,
      planTimelineOlderFetch({ epoch: snapshot.cursor.epoch, seq: snapshot.cursor.startSeq }),
    );
    if (nextPage.epoch !== page.epoch || nextPage.reset) {
      throw new Error("Conversation history changed while it was being shared");
    }

    snapshot = applyTimelinePage({
      page: nextPage,
      snapshot,
      isInitial: false,
    });
    page = nextPage;
  }

  return [...snapshot.tail, ...snapshot.head];
}

export async function loadCompleteProviderSubagentChatHistory({
  client,
  parentAgentId,
  subagentId,
}: LoadCompleteProviderSubagentChatHistoryInput): Promise<StreamItem[]> {
  let page = await client.fetchProviderSubagentTimeline(parentAgentId, subagentId, {
    direction: "tail",
    limit: 40,
  });
  const epoch = page.epoch;
  const rows = new Map<number, ProviderSubagentTimelinePayload["rows"][number]>();

  while (true) {
    if (page.epoch !== epoch || page.reset || page.staleCursor || page.gap) {
      throw new Error("Conversation history changed while it was being shared");
    }
    for (const row of page.rows) {
      rows.set(row.seq, row);
    }
    if (!page.hasOlder) {
      break;
    }

    const firstSeq = Math.min(...rows.keys());
    if (!Number.isFinite(firstSeq)) {
      throw new Error("Unable to load the complete conversation history");
    }
    page = await client.fetchProviderSubagentTimeline(parentAgentId, subagentId, {
      direction: "before",
      cursor: { epoch, seq: firstSeq },
      limit: 40,
    });
  }

  let timeline = { tail: [] as StreamItem[], head: [] as StreamItem[] };
  for (const row of [...rows.values()].sort((left, right) => left.seq - right.seq)) {
    if (!page.provider) {
      throw new Error("Unable to load the complete conversation history");
    }
    timeline = applyStreamEvent({
      tail: timeline.tail,
      head: timeline.head,
      event: { type: "timeline", provider: page.provider, item: row.item },
      timestamp: new Date(row.timestamp),
    });
  }
  return [...timeline.tail, ...timeline.head];
}

export function selectChatHistoryFromPrompt(
  items: readonly StreamItem[],
  promptSeq: number,
): StreamItem[] | null {
  const startIndex = items.findIndex(
    (item) => item.kind === "user_message" && item.timelineCursor?.anchorSeq === promptSeq,
  );
  return startIndex === -1 ? null : items.slice(startIndex);
}

export function selectChatHistoryFromUserMessage(
  items: readonly StreamItem[],
  userMessageId: string,
): StreamItem[] | null {
  const startIndex = items.findIndex(
    (item) => item.kind === "user_message" && item.id === userMessageId,
  );
  return startIndex === -1 ? null : items.slice(startIndex);
}

function selectChatHistoryRange(
  items: readonly StreamItem[],
  isStart: (item: StreamItem) => boolean,
  isEnd: (item: StreamItem) => boolean,
): StreamItem[] | null {
  const startIndex = items.findIndex(isStart);
  const endIndex = items.findIndex(isEnd);
  if (startIndex === -1 || endIndex < startIndex) {
    return null;
  }
  const nextTurnIndex = items.findIndex(
    (item, index) => index > endIndex && item.kind === "user_message",
  );
  return items.slice(startIndex, nextTurnIndex === -1 ? undefined : nextTurnIndex);
}

export function selectChatHistoryPromptRange(
  items: readonly StreamItem[],
  startPromptSeq: number,
  endPromptSeq: number,
): StreamItem[] | null {
  return selectChatHistoryRange(
    items,
    (item) => item.kind === "user_message" && item.timelineCursor?.anchorSeq === startPromptSeq,
    (item) => item.kind === "user_message" && item.timelineCursor?.anchorSeq === endPromptSeq,
  );
}

export function selectChatHistoryUserMessageRange(
  items: readonly StreamItem[],
  startUserMessageId: string,
  endUserMessageId: string,
): StreamItem[] | null {
  return selectChatHistoryRange(
    items,
    (item) => item.kind === "user_message" && item.id === startUserMessageId,
    (item) => item.kind === "user_message" && item.id === endUserMessageId,
  );
}

function normalizeToolStatus(
  status: "executing" | "running" | "completed" | "failed" | "canceled",
): "running" | "completed" | "failed" | "canceled" {
  return status === "executing" ? "running" : status;
}

function exportItem(item: StreamItem): SharedChatEntry | null {
  const base = { id: item.id, createdAt: iso(item.timestamp) };

  switch (item.kind) {
    case "user_message":
      return { ...base, kind: "message", role: "user", markdown: redactSecrets(item.text) };
    case "assistant_message":
      return { ...base, kind: "message", role: "assistant", markdown: redactSecrets(item.text) };
    case "thought":
      return { ...base, kind: "thought", text: redactSecrets(item.text), status: item.status };
    case "todo_list":
      return {
        ...base,
        kind: "todo",
        items: item.items.map((todo) => ({
          text: redactSecrets(todo.text),
          completed: todo.completed,
        })),
      };
    case "notification":
      return {
        ...base,
        kind: "activity",
        message: redactSecrets(item.message),
        level: item.level === "warning" ? "info" : item.level,
      };
    case "compaction":
      return {
        ...base,
        kind: "compaction",
        status: item.status,
        ...(item.trigger ? { trigger: item.trigger } : {}),
        ...(item.preTokens === undefined ? {} : { preTokens: item.preTokens }),
      };
    case "plugin":
    case "provider_switch":
    case "turn_summary":
      return null;
    case "tool_call": {
      if (item.payload.source === "agent") {
        const { data } = item.payload;
        return {
          ...base,
          kind: "tool",
          name: data.name,
          status: normalizeToolStatus(data.status),
          input: toJsonValue(data.detail),
          ...(data.error === undefined ? {} : { error: toJsonValue(data.error) }),
        };
      }
      const { data } = item.payload;
      return {
        ...base,
        kind: "tool",
        name: data.toolName,
        status: normalizeToolStatus(data.status),
        input: toJsonValue(data.arguments),
        ...(data.result === undefined ? {} : { output: toJsonValue(data.result) }),
        ...(data.error === undefined ? {} : { error: toJsonValue(data.error) }),
      };
    }
  }
}

export function exportChatHistory(input: ExportChatHistoryInput): PaseoChatHistory {
  return {
    format: THREADSHARE_HISTORY_FORMAT,
    schemaVersion: THREADSHARE_HISTORY_SCHEMA_VERSION,
    exportedAt: iso(input.exportedAt ?? new Date()),
    conversation: {
      id: input.agentId,
      title: redactSecrets(input.title.trim() || "Paseo conversation"),
      source: "paseo",
      ...(input.provider ? { provider: input.provider } : {}),
      ...(input.model ? { model: input.model } : {}),
    },
    entries: input.items
      .map(exportItem)
      .filter((entry): entry is SharedChatEntry => entry !== null),
  };
}

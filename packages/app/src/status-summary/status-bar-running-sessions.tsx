import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Pressable, Text, View, type TextStyle } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { useTranslation } from "react-i18next";
import { usePathname } from "expo-router";
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right";
import BriefcaseBusiness from "lucide-react-native/icons/briefcase-business";
import CheckCircle2 from "lucide-react-native/icons/circle-check";
import CirclePlay from "lucide-react-native/icons/circle-play";
import CircleX from "lucide-react-native/icons/circle-x";
import Pin from "lucide-react-native/icons/pin";
import PinOff from "lucide-react-native/icons/pin-off";
import RefreshCw from "lucide-react-native/icons/refresh-cw";
import ShieldQuestion from "lucide-react-native/icons/shield-question-mark";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import type { StatusAgentSnapshot } from "@getpaseo/protocol/messages";
import { AdaptiveModalSheet } from "@/components/adaptive-modal-sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getParentAgentIdFromLabels } from "@getpaseo/protocol/agent-labels";
import { useIsCompactFormFactor } from "@/constants/layout";
import { useAgentHistory } from "@/hooks/use-agent-history";
import type { AggregatedAgent } from "@/hooks/use-aggregated-agents";
import { useSidebarWorkspacePinController } from "@/hooks/use-sidebar-workspace-pin";
import { useSessionStore } from "@/stores/session-store";
import { getHostRuntimeStore } from "@/runtime/host-runtime";
import { agentHistoryQueryKey } from "@/hooks/agent-history-query-key";
import { useQueryClient } from "@tanstack/react-query";
import { navigateToAgent } from "@/utils/navigate-to-agent";
import { formatTimeAgo } from "@/utils/time";
import { AgentStatusDot } from "@/components/agent-status-dot";
import {
  buildStatusBarSessionList,
  navigateToStatusBarSession,
  type StatusBarSessionListItem,
  type StatusBarSessionIdentity,
  type StatusBarSessionTarget,
} from "./status-bar-session-navigation";
import type { StatusBarHostSummary } from "./view-model";
import {
  formatStatusBarSessionMeta,
  formatStatusBarSessionSubtitle,
  formatStatusBarSessionTitle,
  formatStatusBarSessionUsage,
} from "./status-bar-session-format";
import { refreshStatusSummary } from "./query-core";

const ThemedArrowUpRight = withUnistyles(ArrowUpRight, (theme) => ({
  color: theme.colors.foregroundMuted,
}));
const ThemedBriefcaseBusiness = withUnistyles(BriefcaseBusiness, (theme) => ({
  color: theme.colors.foregroundMuted,
}));
const ThemedRefreshCw = withUnistyles(RefreshCw, (theme) => ({
  color: theme.colors.foregroundMuted,
}));
const ThemedTriangleAlert = withUnistyles(TriangleAlert, (theme) => ({
  color: theme.colors.statusWarning,
}));
const ThemedCirclePlay = withUnistyles(CirclePlay, (theme) => ({
  color: theme.colors.foreground,
}));
const ThemedCircleX = withUnistyles(CircleX, (theme) => ({
  color: theme.colors.palette.red[500],
}));
const ThemedPin = withUnistyles(Pin, (theme) => ({
  color: theme.colors.foregroundMuted,
}));
const ThemedPinOff = withUnistyles(PinOff, (theme) => ({
  color: theme.colors.foregroundMuted,
}));
const ThemedCheckCircle2 = withUnistyles(CheckCircle2, (theme) => ({
  color: theme.colors.palette.green[500],
}));
const ThemedShieldQuestion = withUnistyles(ShieldQuestion, (theme) => ({
  color: theme.colors.statusWarning,
}));
const COMPACT_SNAP_POINTS = ["45%", "85%"];

const compactTriggerStyle = ({ pressed }: { pressed: boolean }) => [
  styles.trigger,
  pressed ? styles.triggerPressed : null,
];

const compactErrorTriggerStyle = ({ pressed }: { pressed: boolean }) => [
  styles.trigger,
  styles.errorTrigger,
  pressed ? styles.triggerPressed : null,
];

const desktopTriggerStyle = ({
  pressed,
  hovered,
  open,
}: {
  pressed: boolean;
  hovered: boolean;
  open: boolean;
}) => [
  styles.trigger,
  hovered || open ? styles.triggerHovered : null,
  pressed ? styles.triggerPressed : null,
];

const desktopErrorTriggerStyle = ({
  pressed,
  hovered,
  open,
}: {
  pressed: boolean;
  hovered: boolean;
  open: boolean;
}) => [
  styles.trigger,
  styles.errorTrigger,
  hovered || open ? styles.triggerHovered : null,
  pressed ? styles.triggerPressed : null,
];

const rowPrimaryStyle = ({ pressed, hovered = false }: { pressed: boolean; hovered?: boolean }) => [
  styles.rowPrimary,
  hovered ? styles.rowHovered : null,
  pressed ? styles.rowPressed : null,
];

const iconButtonStyle = ({ pressed, hovered = false }: { pressed: boolean; hovered?: boolean }) => [
  styles.iconButton,
  hovered ? styles.iconButtonHovered : null,
  pressed ? styles.iconButtonPressed : null,
];

const historyRefreshButtonStyle = ({
  pressed,
  hovered = false,
}: {
  pressed: boolean;
  hovered?: boolean;
}) => [
  styles.historyRefreshButton,
  hovered ? styles.iconButtonHovered : null,
  pressed ? styles.iconButtonPressed : null,
];

const historyRefreshButtonDisabledStyle = () => [
  styles.historyRefreshButton,
  styles.iconButtonDisabled,
];
const disabledIconButtonStyle = () => [styles.iconButton, styles.iconButtonDisabled];

interface StatusBarRunningSessionsTriggerProps {
  serverId: string;
  runningAgents: StatusAgentSnapshot[];
  needsAttentionAgents: StatusAgentSnapshot[];
  recentlyCompletedAgents: StatusAgentSnapshot[];
  hostSummaries?: StatusBarHostSummary[];
  workspacePinSources?: StatusBarWorkspacePinSource[];
}

export interface StatusBarWorkspacePinSource {
  serverId: string;
  canUseWorkspacePinning: boolean;
}

const EMPTY_WORKSPACE_PIN_SOURCES: StatusBarWorkspacePinSource[] = [];
const NO_WORKSPACE_PIN_SOURCE: StatusBarWorkspacePinSource = {
  serverId: "",
  canUseWorkspacePinning: false,
};

function getWorkspacePinSource(
  workspacePinSources: StatusBarWorkspacePinSource[],
  serverId: string,
): StatusBarWorkspacePinSource {
  return (
    workspacePinSources.find((source) => source.serverId === serverId) ?? NO_WORKSPACE_PIN_SOURCE
  );
}

export function StatusBarRunningSessionsTrigger({
  runningAgents,
  needsAttentionAgents,
  recentlyCompletedAgents,
  hostSummaries,
  ...interactiveProps
}: StatusBarRunningSessionsTriggerProps) {
  const hasHostSummaries = hostSummaries !== undefined;
  const hasSessionSnapshots = hasHostSummaries
    ? hostSummaries.some(
        (host) =>
          host.summary.activity.runningAgents.length > 0 ||
          host.summary.activity.needsAttentionAgents.length > 0 ||
          host.summary.activity.recentlyCompletedAgents.length > 0,
      )
    : runningAgents.length > 0 ||
      needsAttentionAgents.length > 0 ||
      recentlyCompletedAgents.length > 0;

  if (!hasSessionSnapshots) {
    return <SessionStatusStaticView />;
  }

  return (
    <InteractiveRunningSessionsTrigger
      {...interactiveProps}
      runningAgents={runningAgents}
      needsAttentionAgents={needsAttentionAgents}
      recentlyCompletedAgents={recentlyCompletedAgents}
      hostSummaries={hostSummaries}
    />
  );
}

function SessionStatusStaticView() {
  const { t } = useTranslation();

  return (
    <View style={styles.trigger} testID="status-bar-sessions-static">
      <TriggerContent runningCount={0} label={t("statusBar.sessions.trigger")} />
    </View>
  );
}

function InteractiveRunningSessionsTrigger({
  serverId,
  runningAgents,
  needsAttentionAgents,
  recentlyCompletedAgents,
  hostSummaries,
  workspacePinSources = EMPTY_WORKSPACE_PIN_SOURCES,
}: StatusBarRunningSessionsTriggerProps) {
  const isCompact = useIsCompactFormFactor();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const runtime = getHostRuntimeStore();
  const [openPanel, setOpenPanel] = useState<StatusBarSessionPanel | null>(null);
  const sessions = useSessionStore((state) => state.sessions);
  const sessionSources = useMemo(
    () =>
      hostSummaries?.map((host) => ({
        serverId: host.serverId,
        serverLabel: host.serverLabel,
        runningAgents: host.summary.activity.runningAgents,
        needsAttentionAgents: host.summary.activity.needsAttentionAgents,
        recentlyCompletedAgents: host.summary.activity.recentlyCompletedAgents,
      })) ?? [
        {
          serverId,
          serverLabel: undefined,
          runningAgents,
          needsAttentionAgents,
          recentlyCompletedAgents,
        },
      ],
    [hostSummaries, needsAttentionAgents, recentlyCompletedAgents, runningAgents, serverId],
  );
  const items = useMemo(
    () =>
      sessionSources.flatMap((source) => {
        const session = sessions[source.serverId];
        const agentHierarchy = new Map<string, StatusBarSessionIdentity>(
          [...(session?.agents?.values() ?? [])].map((agent) => [
            agent.id,
            {
              agentId: agent.id,
              parentAgentId: agent.parentAgentId,
              provider: agent.provider,
              cwd: agent.cwd,
              workspaceId: agent.workspaceId ?? null,
              title: agent.title,
            },
          ]),
        );
        return buildStatusBarSessionList({
          serverId: source.serverId,
          ...(sessionSources.length > 1 ? { serverLabel: source.serverLabel } : {}),
          needsAttentionAgents: source.needsAttentionAgents,
          runningAgents: source.runningAgents,
          recentlyCompletedAgents: source.recentlyCompletedAgents,
          liveWorkspaceIds: new Set(session?.workspaces?.keys() ?? []),
          agentHierarchy,
        });
      }),
    [sessionSources, sessions],
  );
  const hasItems = items.length > 0;
  const errorItems = useMemo(() => items.filter(isFailedSessionItem), [items]);
  const hasErrorItems = errorItems.length > 0;
  const attentionCount = items.filter((item) => item.group === "attention").length;
  const runningCount = items.filter((item) => item.group === "running").length;

  useEffect(() => {
    setOpenPanel(null);
  }, [pathname, serverId]);

  useEffect(() => {
    const activePanelHasItems =
      openPanel === null ||
      (openPanel === "sessions" && hasItems) ||
      (openPanel === "errors" && hasErrorItems);
    if (!activePanelHasItems) {
      setOpenPanel(null);
    }
  }, [hasErrorItems, hasItems, openPanel]);

  const refreshSessions = useCallback(() => {
    const refreshes = sessionSources.flatMap((source) => {
      const client = runtime.getClient(source.serverId);
      return client
        ? [refreshStatusSummary({ queryClient, serverId: source.serverId, client })]
        : [];
    });
    return Promise.allSettled(refreshes);
  }, [queryClient, runtime, sessionSources]);

  const handlePanelOpenChange = useCallback(
    ({ panel, open }: { panel: StatusBarSessionPanel; open: boolean }) => {
      const panelHasItems = panel === "errors" ? hasErrorItems : hasItems;
      const shouldOpen = panelHasItems && open;
      setOpenPanel(shouldOpen ? panel : null);
      if (shouldOpen) {
        void refreshSessions();
      }
    },
    [hasErrorItems, hasItems, refreshSessions],
  );
  const handleErrorsOpenChange = useCallback(
    (open: boolean) => handlePanelOpenChange({ panel: "errors", open }),
    [handlePanelOpenChange],
  );
  const handleSessionsOpenChange = useCallback(
    (open: boolean) => handlePanelOpenChange({ panel: "sessions", open }),
    [handlePanelOpenChange],
  );

  const handleNavigate = useCallback(
    (target: StatusBarSessionTarget) => {
      setOpenPanel(null);
      void refreshSessions();
      if (isCompact) {
        requestAnimationFrame(() => {
          navigateToStatusBarSession(target);
        });
        return;
      }
      navigateToStatusBarSession(target);
    },
    [isCompact, refreshSessions],
  );

  if (!hasItems) {
    return null;
  }

  return (
    <>
      {hasErrorItems ? (
        <StatusBarSessionListTrigger
          isCompact={isCompact}
          items={errorItems}
          mode="errors"
          open={openPanel === "errors"}
          onNavigate={handleNavigate}
          onOpenChange={handleErrorsOpenChange}
          workspacePinSources={workspacePinSources}
        />
      ) : null}
      <StatusBarSessionListTrigger
        attentionCount={attentionCount}
        isCompact={isCompact}
        items={items}
        mode="sessions"
        open={openPanel === "sessions"}
        runningCount={runningCount}
        onNavigate={handleNavigate}
        onOpenChange={handleSessionsOpenChange}
        workspacePinSources={workspacePinSources}
      />
    </>
  );
}

type StatusBarSessionPanel = "errors" | "sessions";

function StatusBarSessionListTrigger({
  attentionCount,
  isCompact,
  items,
  mode,
  open,
  runningCount,
  onNavigate,
  onOpenChange,
  workspacePinSources,
}: {
  attentionCount?: number;
  isCompact: boolean;
  items: StatusBarSessionListItem[];
  mode: StatusBarSessionPanel;
  open: boolean;
  runningCount?: number;
  onNavigate: (target: StatusBarSessionTarget) => void;
  onOpenChange: (open: boolean) => void;
  workspacePinSources: StatusBarWorkspacePinSource[];
}) {
  const { t } = useTranslation();
  const isErrors = mode === "errors";
  const title = t(isErrors ? "statusBar.rows.errors" : "statusBar.sessions.title");
  const sheetHeader = useMemo(() => ({ title }), [title]);
  const testIDPrefix = isErrors ? "status-bar-errors" : "status-bar-sessions";
  const triggerBody = isErrors ? (
    <ErrorTriggerContent count={items.length} label={t("statusBar.rows.errors")} />
  ) : (
    <TriggerContent
      attentionCount={attentionCount}
      runningCount={runningCount}
      label={t("statusBar.sessions.trigger")}
    />
  );
  const handleCompactOpen = useCallback(() => onOpenChange(true), [onOpenChange]);
  const handleClose = useCallback(() => onOpenChange(false), [onOpenChange]);
  const list = (
    <StatusBarSessionsList
      groupLabel={isErrors ? t("statusBar.rows.errors") : undefined}
      items={items}
      onNavigate={onNavigate}
      workspacePinSources={workspacePinSources}
    />
  );

  if (isCompact) {
    return (
      <>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={title}
          onPress={handleCompactOpen}
          style={isErrors ? compactErrorTriggerStyle : compactTriggerStyle}
          testID={`${testIDPrefix}-trigger`}
        >
          {triggerBody}
        </Pressable>
        <AdaptiveModalSheet
          header={sheetHeader}
          visible={open}
          onClose={handleClose}
          snapPoints={COMPACT_SNAP_POINTS}
          testID={`${testIDPrefix}-sheet`}
        >
          {list}
        </AdaptiveModalSheet>
      </>
    );
  }

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger
        accessibilityRole="button"
        accessibilityLabel={title}
        style={isErrors ? desktopErrorTriggerStyle : desktopTriggerStyle}
        testID={`${testIDPrefix}-trigger`}
      >
        {triggerBody}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="end"
        width={360}
        maxHeight={420}
        scrollable
        testID={`${testIDPrefix}-panel`}
      >
        {list}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function isFailedSessionItem(item: StatusBarSessionListItem): boolean {
  const { snapshot } = item;
  return (
    snapshot.stateBucket === "failed" ||
    snapshot.status === "error" ||
    snapshot.attentionReason === "error"
  );
}

function ErrorTriggerContent({ count, label }: { count: number; label: string }) {
  return (
    <>
      <Text style={styles.triggerLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.triggerErrorValue} numberOfLines={1}>
        {count}
      </Text>
    </>
  );
}

export function StatusBarSessionHistoryTrigger({
  serverId,
  showAllHosts = false,
  hostServerIds,
  workspacePinSources = EMPTY_WORKSPACE_PIN_SOURCES,
}: {
  serverId: string;
  showAllHosts?: boolean;
  hostServerIds?: readonly string[];
  workspacePinSources?: StatusBarWorkspacePinSource[];
}) {
  const isCompact = useIsCompactFormFactor();
  const pathname = usePathname();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { agents, isInitialLoad, isError, isRevalidating, refreshAll } = useAgentHistory({
    serverId: showAllHosts ? undefined : serverId,
    serverIds: showAllHosts ? (hostServerIds ?? []) : undefined,
  });
  const [open, setOpen] = useState(false);
  const [isManualRefresh, setIsManualRefresh] = useState(false);
  const sheetHeader = useMemo(() => ({ title: t("statusBar.history.title") }), [t]);
  const items = useMemo(() => agents.filter(isStatusBarHistoryVisible), [agents]);
  const hostServerIdsKey = JSON.stringify([...new Set(hostServerIds ?? [])].sort());
  const isRefreshing = isManualRefresh || isRevalidating;

  useEffect(() => {
    setOpen(false);
  }, [hostServerIdsKey, pathname, serverId, showAllHosts]);

  const refreshHistory = useCallback(() => {
    if (isInitialLoad || isRefreshing) {
      return;
    }
    setIsManualRefresh(true);
    void refreshAll().finally(() => {
      setIsManualRefresh(false);
    });
  }, [isInitialLoad, isRefreshing, refreshAll]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen);
      if (nextOpen) {
        refreshHistory();
      }
    },
    [refreshHistory],
  );

  const handleNavigate = useCallback(
    (agent: AggregatedAgent) => {
      setOpen(false);
      const openAgent = () => {
        navigateToAgent({
          serverId: agent.serverId,
          agentId: agent.id,
          workspaceId: agent.workspaceId,
          pin: false,
        });
      };

      const navigate = () => {
        if (isCompact) {
          requestAnimationFrame(openAgent);
          return;
        }
        openAgent();
      };

      if (agent.archivedAt) {
        const client = useSessionStore.getState().sessions[agent.serverId]?.client ?? null;
        if (client) {
          void client
            .refreshAgent(agent.id)
            .then(() => {
              navigate();
              return queryClient.invalidateQueries({
                queryKey: agentHistoryQueryKey(agent.serverId),
              });
            })
            .catch(() => {});
          return;
        }
      }

      navigate();
    },
    [isCompact, queryClient],
  );

  const handleCompactOpen = useCallback(() => {
    handleOpenChange(true);
  }, [handleOpenChange]);

  const handleClose = useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  const triggerBody = (
    <TriggerContent count={items.length} label={t("statusBar.history.trigger")} />
  );

  if (isCompact) {
    return (
      <>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("statusBar.history.title")}
          onPress={handleCompactOpen}
          style={compactTriggerStyle}
          testID="status-bar-history-trigger"
        >
          {triggerBody}
        </Pressable>
        <AdaptiveModalSheet
          header={sheetHeader}
          visible={open}
          onClose={handleClose}
          snapPoints={COMPACT_SNAP_POINTS}
          testID="status-bar-history-sheet"
        >
          <StatusBarHistoryList
            items={items}
            isLoading={isInitialLoad}
            isError={isError}
            isRefreshing={isRefreshing}
            workspacePinSources={workspacePinSources}
            showServerLabel={showAllHosts}
            onRefresh={refreshHistory}
            onNavigate={handleNavigate}
          />
        </AdaptiveModalSheet>
      </>
    );
  }

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        accessibilityRole="button"
        accessibilityLabel={t("statusBar.history.title")}
        style={desktopTriggerStyle}
        testID="status-bar-history-trigger"
      >
        {triggerBody}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="end"
        width={360}
        maxHeight={420}
        scrollable
        testID="status-bar-history-panel"
      >
        <StatusBarHistoryList
          items={items}
          isLoading={isInitialLoad}
          isError={isError}
          isRefreshing={isRefreshing}
          workspacePinSources={workspacePinSources}
          showServerLabel={showAllHosts}
          onRefresh={refreshHistory}
          onNavigate={handleNavigate}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function isStatusBarHistoryVisible(agent: AggregatedAgent): boolean {
  return agent.status !== "closed" && getParentAgentIdFromLabels(agent.labels) === null;
}

function TriggerContent({
  attentionCount,
  count,
  label,
  runningCount,
}: {
  attentionCount?: number;
  count?: number;
  label: string;
  runningCount?: number;
}) {
  return (
    <>
      <Text style={styles.triggerLabel} numberOfLines={1}>
        {label}
      </Text>
      {attentionCount !== undefined && attentionCount > 0 ? (
        <TriggerMetric
          kind="attention"
          value={attentionCount}
          valueStyle={styles.triggerAttentionValue}
          testID="status-bar-sessions-attention-count"
        />
      ) : null}
      {runningCount !== undefined ? (
        <TriggerMetric
          kind="running"
          value={runningCount}
          valueStyle={styles.triggerValue}
          testID="status-bar-sessions-running-count"
        />
      ) : null}
      {count !== undefined ? (
        <Text style={styles.triggerValue} numberOfLines={1}>
          {count}
        </Text>
      ) : null}
    </>
  );
}

function TriggerMetric({
  kind,
  testID,
  value,
  valueStyle,
}: {
  kind: "attention" | "running";
  testID: string;
  value: number;
  valueStyle: TextStyle;
}) {
  return (
    <View style={styles.triggerMetric} testID={testID}>
      {kind === "attention" ? <ThemedTriangleAlert size={12} /> : <ThemedCirclePlay size={12} />}
      <Text style={valueStyle} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function StatusBarSessionsList({
  groupLabel,
  items,
  onNavigate,
  workspacePinSources,
}: {
  groupLabel?: string;
  items: StatusBarSessionListItem[];
  onNavigate: (target: StatusBarSessionTarget) => void;
  workspacePinSources: StatusBarWorkspacePinSource[];
}) {
  const { t } = useTranslation();
  if (items.length === 0) {
    return (
      <View style={styles.emptyState} testID="status-bar-sessions-empty">
        <Text style={styles.emptyText}>{t("statusBar.sessions.empty")}</Text>
      </View>
    );
  }

  const groups = groupLabel ? [{ kind: "attention" as const, items }] : groupItems(items);
  return (
    <View style={styles.list} testID="status-bar-sessions-list">
      {groups.map((group) => (
        <View key={group.kind} style={styles.group}>
          <Text style={styles.groupLabel}>
            {groupLabel ?? getStatusBarSessionGroupLabel(group.kind, t)}
          </Text>
          <View style={styles.groupRows}>
            {group.items.map((item) => (
              <StatusBarSessionRow
                key={item.key}
                item={item}
                onNavigate={onNavigate}
                workspacePinSource={getWorkspacePinSource(
                  workspacePinSources,
                  item.primaryTarget.serverId,
                )}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function StatusBarHistoryList({
  items,
  isError,
  isLoading,
  isRefreshing,
  workspacePinSources,
  showServerLabel,
  onRefresh,
  onNavigate,
}: {
  items: AggregatedAgent[];
  isError: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  workspacePinSources: StatusBarWorkspacePinSource[];
  showServerLabel: boolean;
  onRefresh: () => void;
  onNavigate: (agent: AggregatedAgent) => void;
}) {
  const { t } = useTranslation();
  const refreshDisabled = isLoading || isRefreshing;
  const refreshButtonStyle = refreshDisabled
    ? historyRefreshButtonDisabledStyle
    : historyRefreshButtonStyle;
  const refreshLabel = t(
    isRefreshing ? "statusBar.history.actions.refreshing" : "statusBar.history.actions.refresh",
  );
  const content = (() => {
    if (isLoading) {
      return (
        <View style={styles.emptyState} testID="status-bar-history-loading">
          <Text style={styles.emptyText}>{t("statusBar.history.loading")}</Text>
        </View>
      );
    }
    if (isError && items.length === 0) {
      return (
        <View style={styles.emptyState} testID="status-bar-history-error">
          <Text style={styles.emptyText}>{t("statusBar.history.error")}</Text>
        </View>
      );
    }
    if (items.length === 0) {
      return (
        <View style={styles.emptyState} testID="status-bar-history-empty">
          <Text style={styles.emptyText}>{t("statusBar.history.empty")}</Text>
        </View>
      );
    }

    return (
      <View style={styles.groupRows}>
        {items.map((item) => (
          <StatusBarHistoryRow
            key={`${item.serverId}:${item.id}`}
            item={item}
            onNavigate={onNavigate}
            workspacePinSource={getWorkspacePinSource(workspacePinSources, item.serverId)}
            showServerLabel={showServerLabel}
          />
        ))}
      </View>
    );
  })();

  return (
    <View style={styles.list} testID="status-bar-history-list">
      <View style={styles.group}>
        <View style={styles.historyHeader}>
          <Text style={styles.historyHeaderLabel} numberOfLines={1}>
            {t("statusBar.history.group")}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={refreshLabel}
            disabled={refreshDisabled}
            hitSlop={6}
            onPress={onRefresh}
            style={refreshButtonStyle}
            testID="status-bar-history-refresh"
          >
            <ThemedRefreshCw size={14} />
          </Pressable>
        </View>
        {content}
      </View>
    </View>
  );
}

function StatusBarHistoryRow({
  item,
  onNavigate,
  workspacePinSource,
  showServerLabel,
}: {
  item: AggregatedAgent;
  onNavigate: (agent: AggregatedAgent) => void;
  workspacePinSource: StatusBarWorkspacePinSource;
  showServerLabel: boolean;
}) {
  const { t } = useTranslation();
  const title = item.title?.trim() || t("agentList.fallbackTitle");
  const subtitle = formatHistorySubtitle(item);
  const meta = [showServerLabel ? item.serverLabel : null, formatStatusBarHistoryMeta(item)]
    .filter(Boolean)
    .join(" · ");
  const handlePress = useCallback(() => {
    onNavigate(item);
  }, [item, onNavigate]);

  return (
    <View style={styles.row} testID={`status-bar-history-row-${item.id}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("statusBar.history.actions.openAgent", { title })}
        onPress={handlePress}
        style={rowPrimaryStyle}
      >
        <View style={styles.rowText}>
          <View style={styles.historyTitleRow}>
            <Text style={styles.historyTitleText} numberOfLines={1}>
              {title}
            </Text>
            <StatusBarHistoryStatus agent={item} />
          </View>
          <Text style={styles.rowSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
          <Text style={styles.rowMeta} numberOfLines={1}>
            {meta}
          </Text>
        </View>
        <ThemedArrowUpRight size={14} />
      </Pressable>
      {workspacePinSource.canUseWorkspacePinning ? (
        <WorkspacePinButton
          serverId={item.serverId}
          workspaceId={item.workspaceId ?? null}
          testID={`status-bar-history-pin-${item.id}`}
        />
      ) : null}
    </View>
  );
}

function StatusBarHistoryStatus({ agent }: { agent: AggregatedAgent }) {
  const { t } = useTranslation();
  const label = formatStatusBarHistoryStatus(agent, t);

  return (
    <View style={styles.historyStatus} testID={`status-bar-history-status-${agent.id}`}>
      <AgentStatusDot
        status={agent.status}
        requiresAttention={agent.requiresAttention}
        attentionReason={agent.attentionReason}
        pendingPermissionCount={agent.pendingPermissionCount}
        showInactive
      />
      <Text style={styles.historyStatusText} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function WorkspacePinButton({
  serverId,
  testID,
  workspaceId,
}: {
  serverId: string;
  testID: string;
  workspaceId: string | null;
}) {
  const { t } = useTranslation();
  const toggleWorkspacePin = useSidebarWorkspacePinController();
  const workspace = useSessionStore((state) =>
    workspaceId ? (state.sessions[serverId]?.workspaces.get(workspaceId) ?? null) : null,
  );
  const pinned = workspace?.pinnedAt != null;
  const label = t(pinned ? "sidebar.workspace.actions.unpin" : "sidebar.workspace.actions.pin");
  const handlePress = useCallback(() => {
    if (!workspace || !workspaceId) {
      return;
    }
    toggleWorkspacePin({
      serverId,
      workspaceId,
      workspaceKey: `${serverId}:${workspaceId}`,
      pinnedAt: workspace.pinnedAt,
    });
  }, [serverId, toggleWorkspacePin, workspace, workspaceId]);

  if (!workspace || !workspaceId) {
    return null;
  }

  return (
    <IconButton accessibilityLabel={label} onPress={handlePress} testID={testID}>
      {pinned ? <ThemedPinOff size={14} /> : <ThemedPin size={14} />}
    </IconButton>
  );
}

function StatusBarSessionRow({
  item,
  onNavigate,
  workspacePinSource,
}: {
  item: StatusBarSessionListItem;
  onNavigate: (target: StatusBarSessionTarget) => void;
  workspacePinSource: StatusBarWorkspacePinSource;
}) {
  const { t } = useTranslation();
  const usage = formatStatusBarSessionUsage(item.snapshot);
  const statusLabel = formatStatusBarSessionStatus(item.snapshot, item.group, t);
  const meta = [item.serverLabel, statusLabel, usage, formatStatusBarSessionMeta(item.snapshot)]
    .filter(Boolean)
    .join(" · ");
  const title = formatStatusBarSessionTitle(item.snapshot);
  const handlePrimaryPress = useCallback(() => {
    onNavigate(item.primaryTarget);
  }, [item.primaryTarget, onNavigate]);
  const handleWorkspacePress = useCallback(() => {
    if (item.workspaceTarget) {
      onNavigate(item.workspaceTarget);
    }
  }, [item.workspaceTarget, onNavigate]);
  return (
    <View style={styles.row} testID={`status-bar-session-row-${item.snapshot.agentId}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("statusBar.sessions.actions.openAgent", { title })}
        onPress={handlePrimaryPress}
        style={rowPrimaryStyle}
      >
        <SessionStatusIcon snapshot={item.snapshot} group={item.group} />
        <View style={styles.rowText}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.rowSubtitle} numberOfLines={1}>
            {formatStatusBarSessionSubtitle(item.snapshot)}
          </Text>
          <Text style={styles.rowMeta} numberOfLines={1}>
            {meta}
          </Text>
        </View>
        <ThemedArrowUpRight size={14} />
      </Pressable>
      {item.workspaceTarget ? (
        <IconButton
          accessibilityLabel={t("statusBar.sessions.actions.openWorkspace")}
          testID={`status-bar-session-workspace-${item.snapshot.agentId}`}
          onPress={handleWorkspacePress}
        >
          <ThemedBriefcaseBusiness size={14} />
        </IconButton>
      ) : null}
      {workspacePinSource.canUseWorkspacePinning ? (
        <WorkspacePinButton
          serverId={item.primaryTarget.serverId}
          workspaceId={item.snapshot.workspaceId ?? null}
          testID={`status-bar-session-pin-${item.snapshot.agentId}`}
        />
      ) : null}
    </View>
  );
}

function SessionStatusIcon({
  group,
  snapshot,
}: {
  group: StatusBarSessionListItem["group"];
  snapshot: StatusAgentSnapshot;
}) {
  const icon = (() => {
    if (snapshot.attentionReason === "permission") {
      return <ThemedShieldQuestion size={14} />;
    }
    if (snapshot.attentionReason === "error" || snapshot.status === "error") {
      return <ThemedCircleX size={14} />;
    }
    if (snapshot.attentionReason === "finished") {
      return <ThemedCheckCircle2 size={14} />;
    }
    if (group === "running" || snapshot.status === "running") {
      return <ThemedCirclePlay size={14} />;
    }
    return <ThemedTriangleAlert size={14} />;
  })();

  return <View style={styles.rowStatusIcon}>{icon}</View>;
}

function formatStatusBarSessionStatus(
  snapshot: StatusAgentSnapshot,
  group: StatusBarSessionListItem["group"],
  t: (key: string) => string,
): string | null {
  if (snapshot.attentionReason === "permission") {
    return t("statusBar.sessions.status.permission");
  }
  if (snapshot.attentionReason === "error" || snapshot.status === "error") {
    return t("statusBar.sessions.status.error");
  }
  if (snapshot.attentionReason === "finished") {
    return t("statusBar.sessions.status.finished");
  }
  if (group === "running" || snapshot.status === "running") {
    return t("statusBar.sessions.status.active");
  }
  return null;
}

function getStatusBarSessionGroupLabel(
  group: StatusBarSessionListItem["group"],
  t: (key: string) => string,
): string {
  if (group === "attention") return t("statusBar.sessions.groups.attention");
  if (group === "running") return t("statusBar.sessions.groups.running");
  return t("statusBar.sessions.groups.recent");
}

function IconButton({
  accessibilityLabel,
  children,
  disabled = false,
  onPress,
  testID,
}: {
  accessibilityLabel: string;
  children: ReactNode;
  disabled?: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={disabled ? disabledIconButtonStyle : iconButtonStyle}
      testID={testID}
    >
      {children}
    </Pressable>
  );
}

function groupItems(items: StatusBarSessionListItem[]) {
  const groups: Array<{
    kind: StatusBarSessionListItem["group"];
    items: StatusBarSessionListItem[];
  }> = [];
  for (const kind of ["attention", "running", "recent"] as const) {
    const groupItemsForKind = items.filter((item) => item.group === kind);
    if (groupItemsForKind.length > 0) {
      groups.push({ kind, items: groupItemsForKind });
    }
  }
  return groups;
}

export function formatHistorySubtitle(agent: Pick<AggregatedAgent, "cwd" | "provider">): string {
  const cwd = formatCwd(agent.cwd);
  return cwd ? `${agent.provider} · ${cwd}` : agent.provider;
}

export function formatStatusBarHistoryMeta(agent: Pick<AggregatedAgent, "lastActivityAt">): string {
  return formatTimeAgo(agent.lastActivityAt);
}

export function formatStatusBarHistoryStatus(
  agent: Pick<
    AggregatedAgent,
    "attentionReason" | "pendingPermissionCount" | "requiresAttention" | "status"
  >,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  const pendingPermissionCount = agent.pendingPermissionCount ?? 0;
  if (pendingPermissionCount > 0) {
    return t("agentList.badges.pending", { count: pendingPermissionCount });
  }
  if (agent.attentionReason === "permission") {
    return t("agentList.badges.attention");
  }
  if (agent.status === "error" || agent.attentionReason === "error") {
    return t("agentList.status.error");
  }
  if (agent.status === "running") {
    return t("agentList.status.running");
  }
  if (agent.requiresAttention) {
    return t("agentList.badges.attention");
  }
  if (agent.status === "initializing") {
    return t("agentList.status.initializing");
  }
  if (agent.status === "idle") {
    return t("agentList.status.idle");
  }
  return t("agentList.status.closed");
}

function formatCwd(cwd: string): string {
  const normalized = cwd.trim().replace(/\/+$/, "");
  if (!normalized) return "";
  const segments = normalized.split("/");
  const lastSegment = segments.findLast(Boolean);
  return lastSegment ?? normalized;
}

const styles = StyleSheet.create((theme) => ({
  trigger: {
    minWidth: 92,
    maxWidth: 148,
    height: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[1],
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.borderWidth[1],
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing[2],
    backgroundColor: theme.colors.surface1,
  },
  triggerHovered: {
    borderColor: theme.colors.borderAccent,
  },
  errorTrigger: {
    minWidth: 0,
    borderColor: theme.colors.statusDanger,
  },
  triggerPressed: {
    opacity: theme.opacity[50],
  },
  triggerLabel: {
    flexShrink: 1,
    color: theme.colors.foregroundMuted,
    fontSize: theme.fontSize.sm,
  },
  triggerMetric: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[0],
  },
  triggerValue: {
    color: theme.colors.foreground,
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.normal,
  },
  triggerAttentionValue: {
    color: theme.colors.statusWarning,
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.normal,
  },
  triggerErrorValue: {
    color: theme.colors.statusDanger,
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.normal,
  },
  list: {
    minWidth: 0,
    gap: theme.spacing[3],
    paddingVertical: theme.spacing[2],
  },
  group: {
    gap: theme.spacing[1],
  },
  groupLabel: {
    color: theme.colors.foregroundMuted,
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.medium,
    paddingHorizontal: theme.spacing[3],
  },
  historyHeader: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[3],
  },
  historyHeaderLabel: {
    minWidth: 0,
    flex: 1,
    color: theme.colors.foregroundMuted,
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.medium,
  },
  groupRows: {
    gap: theme.spacing[1],
  },
  row: {
    minWidth: 0,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "stretch",
    gap: theme.spacing[1],
    paddingHorizontal: theme.spacing[2],
  },
  rowPrimary: {
    minWidth: 0,
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing[2],
    paddingVertical: theme.spacing[2],
  },
  rowStatusIcon: {
    width: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  rowHovered: {
    backgroundColor: theme.colors.surface2,
  },
  rowPressed: {
    opacity: theme.opacity[50],
  },
  rowText: {
    minWidth: 0,
    flex: 1,
    gap: theme.spacing[0],
  },
  historyTitleRow: {
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  historyTitleText: {
    color: theme.colors.foreground,
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.normal,
    minWidth: 0,
    flexShrink: 1,
  },
  historyStatus: {
    flexShrink: 0,
    maxWidth: 96,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[1],
  },
  historyStatusText: {
    minWidth: 0,
    flexShrink: 1,
    color: theme.colors.foregroundMuted,
    fontSize: theme.fontSize.sm,
  },
  rowTitle: {
    color: theme.colors.foreground,
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.normal,
  },
  rowSubtitle: {
    color: theme.colors.foregroundMuted,
    fontSize: theme.fontSize.sm,
  },
  rowMeta: {
    color: theme.colors.foregroundMuted,
    fontSize: theme.fontSize.sm,
  },
  iconButton: {
    width: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.borderRadius.md,
  },
  iconButtonHovered: {
    backgroundColor: theme.colors.surface2,
  },
  iconButtonPressed: {
    opacity: theme.opacity[50],
  },
  iconButtonDisabled: {
    opacity: theme.opacity[50],
  },
  historyRefreshButton: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.borderRadius.md,
  },
  emptyState: {
    padding: theme.spacing[4],
    alignItems: "center",
  },
  emptyText: {
    color: theme.colors.foregroundMuted,
    fontSize: theme.fontSize.sm,
  },
}));

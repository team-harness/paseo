import React, { createContext, memo, type ReactNode, use } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

const RetainedPanelActiveContext = createContext(true);
// The nearest panel's own selection before its ancestors' visibility is applied.
const RetainedPanelLocalActiveContext = createContext(true);

/**
 * Whether the enclosing retained panels are on screen. A control with nothing to take down passes
 * `subscribe: false`: it reads `true` and does not re-render when a panel is shown or hidden.
 */
export function useRetainedPanelActive({
  subscribe = true,
}: { subscribe?: boolean } = {}): boolean {
  return subscribe ? use(RetainedPanelActiveContext) : true;
}

export function useRetainedPanelLocalActive(): boolean {
  return use(RetainedPanelLocalActiveContext);
}

interface RetainedPanelProps {
  active: boolean;
  children: ReactNode;
  localActive?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

interface RetainedPanelActivityProps {
  active: boolean;
  children: ReactNode;
  localActive?: boolean;
}

export function RetainedPanelActivity({
  active,
  children,
  localActive = active,
}: RetainedPanelActivityProps) {
  const parentActive = useRetainedPanelActive();
  return (
    <RetainedPanelActiveContext value={parentActive && active}>
      <RetainedPanelLocalActiveContext value={localActive}>
        {children}
      </RetainedPanelLocalActiveContext>
    </RetainedPanelActiveContext>
  );
}

/**
 * Keeps expensive panel state mounted without letting an inactive panel render
 * on screen. The stable, non-collapsible native root is intentional: retained
 * panels must not detach or reparent their native descendants when visibility
 * changes.
 */
export const RetainedPanel = memo(function RetainedPanel({
  active,
  children,
  localActive,
  style,
  testID,
}: RetainedPanelProps) {
  const visibleStyle = StyleSheet.compose<ViewStyle, ViewStyle, ViewStyle>(styles.root, style);
  const panelStyle = active
    ? visibleStyle
    : StyleSheet.compose<ViewStyle, ViewStyle, ViewStyle>(visibleStyle, styles.hidden);

  return (
    <RetainedPanelActivity active={active} localActive={localActive}>
      <View
        collapsable={false}
        pointerEvents={active ? "auto" : "none"}
        style={panelStyle}
        testID={testID}
      >
        {children}
      </View>
    </RetainedPanelActivity>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  hidden: {
    display: "none",
  },
});

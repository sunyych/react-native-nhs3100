import { StyleSheet } from 'react-native';

// Design tokens - Colors (exported for use in components)
export const colors = {
  background: '#F5F5F5',
  white: '#FFFFFF',
  primary: '#007AFF',
  primaryDisabled: '#C0C0C0',
  textPrimary: '#333',
  textSecondary: '#666',
  textTertiary: '#999',
  success: '#34C759',
  error: '#FF3B30',
  border: '#E0E0E0',
  borderLight: '#F0F0F0',
  shadow: '#000',
};

// Design tokens - Font sizes
const fontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 24,
};

// Design tokens - Spacing
const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 32,
};

// Design tokens - Border radius
const borderRadius = {
  sm: 4,
  md: 8,
};

// Common shadow styles
const cardShadow = {
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.1,
  shadowRadius: 4,
  elevation: 3,
};

const cardShadowSmall = {
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.1,
  shadowRadius: 2,
  elevation: 2,
};

export const styles = StyleSheet.create({
  // ========== Layout ==========
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },

  // ========== Cards ==========
  section: {
    backgroundColor: colors.white,
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    ...cardShadow,
  },
  chartContainer: {
    padding: spacing.lg,
    alignItems: 'center',
    backgroundColor: colors.white,
    margin: spacing.lg,
    borderRadius: borderRadius.md,
    ...cardShadow,
  },
  item: {
    backgroundColor: colors.white,
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    ...cardShadow,
  },

  // ========== Typography ==========
  sectionTitle: {
    fontSize: fontSizes.lg,
    fontWeight: 'bold',
    marginBottom: spacing.md,
    color: colors.textPrimary,
  },
  label: {
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
  value: {
    fontSize: fontSizes.md,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  inputLabel: {
    fontSize: fontSizes.sm,
    fontWeight: '500',
    marginBottom: spacing.sm,
    color: colors.textSecondary,
  },
  instruction: {
    fontSize: fontSizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
    padding: spacing.lg,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textTertiary,
    marginTop: spacing.xxl,
    fontSize: fontSizes.md,
  },
  emptySubtext: {
    fontSize: fontSizes.sm,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  itemTagId: {
    fontSize: fontSizes.md,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  itemStatus: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  itemData: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  itemTime: {
    fontSize: fontSizes.xs,
    color: colors.textTertiary,
  },
  eventTime: {
    fontSize: fontSizes.xs,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
  },
  eventDescription: {
    fontSize: fontSizes.md,
    color: colors.textPrimary,
  },
  dataIndex: {
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
  dataValue: {
    fontSize: fontSizes.md,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  tabText: {
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  buttonText: {
    color: colors.white,
    fontSize: fontSizes.md,
    fontWeight: '600',
  },
  progressText: {
    marginTop: spacing.sm,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  yAxisText: {
    color: colors.textTertiary,
  },

  // ========== Status indicators ==========
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  available: {
    color: colors.success,
  },
  unavailable: {
    color: colors.error,
  },

  // ========== Progress ==========
  progressBar: {
    height: spacing.sm,
    backgroundColor: colors.border,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },

  // ========== Buttons ==========
  button: {
    backgroundColor: colors.primary,
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: colors.primaryDisabled,
  },

  // ========== Inputs ==========
  inputGroup: {
    marginBottom: spacing.lg,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: fontSizes.md,
    backgroundColor: colors.white,
  },

  // ========== Loading ==========
  loadingContainer: {
    alignItems: 'center',
    padding: spacing.xl,
  },

  // ========== Tabs ==========
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    padding: spacing.lg,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.primary,
  },

  // ========== Lists ==========
  list: {
    flex: 1,
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.lg,
    backgroundColor: colors.white,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: borderRadius.md,
    ...cardShadowSmall,
  },
  eventRow: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: borderRadius.md,
    ...cardShadowSmall,
  },

  // ========== History ==========
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
  },
});

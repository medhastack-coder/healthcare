/** Status → label and dot colour, shared by every status badge in the app. */
export const STATUS_STYLES = {
  confirmed: { label: 'Confirmed', dot: 'bg-success' },
  active: { label: 'Active', dot: 'bg-success' },
  succeeded: { label: 'Succeeded', dot: 'bg-success' },
  paid: { label: 'Paid', dot: 'bg-success' },
  pending: { label: 'Pending', dot: 'bg-warning' },
  trial: { label: 'Trial', dot: 'bg-warning' },
  unpaid: { label: 'Unpaid', dot: 'bg-warning' },
  degraded: { label: 'Degraded', dot: 'bg-warning' },
  completed: { label: 'Completed', dot: 'bg-info' },
  free: { label: 'Free', dot: 'bg-info' },
  group: { label: 'Group', dot: 'bg-info' },
  cancelled: { label: 'Cancelled', dot: 'bg-destructive' },
  rejected: { label: 'Rejected', dot: 'bg-destructive' },
  failed: { label: 'Failed', dot: 'bg-destructive' },
  suspended: { label: 'Suspended', dot: 'bg-destructive' },
  noshow: { label: 'No-show', dot: 'bg-noshow' },
  refunded: { label: 'Refunded', dot: 'bg-muted-foreground' },
  connected: { label: 'Connected', dot: 'bg-success' },
  verified: { label: 'Verified', dot: 'bg-success' },
  // Lab orders
  booked: { label: 'Booked', dot: 'bg-warning' },
  assigned: { label: 'Assigned', dot: 'bg-chart-3' },
  on_the_way: { label: 'On the way', dot: 'bg-chart-3' },
  collected: { label: 'Collected', dot: 'bg-info' },
  at_lab: { label: 'At lab', dot: 'bg-info' },
  processing: { label: 'Testing', dot: 'bg-info' },
  report_ready: { label: 'Report ready', dot: 'bg-success' },
  delivered: { label: 'Sent', dot: 'bg-success' },
  // Pharmacy orders
  placed: { label: 'New', dot: 'bg-warning' },
  rx_review: { label: 'Checking prescription', dot: 'bg-warning' },
  packed: { label: 'Packed', dot: 'bg-info' },
  out_for_delivery: { label: 'Out for delivery', dot: 'bg-info' },
  fulfilled: { label: 'Delivered', dot: 'bg-success' },
  // Appointment API log
  imported: { label: 'Imported', dot: 'bg-success' },
  duplicate: { label: 'Duplicate', dot: 'bg-muted-foreground' },
  operational: { label: 'Operational', dot: 'bg-success' },
} as const;

export type StatusKey = keyof typeof STATUS_STYLES;

/** Colours for chart series that represent booking statuses */
export const STATUS_CHART_COLORS: Record<string, string> = {
  confirmed: 'var(--success)',
  pending: 'var(--warning)',
  completed: 'var(--info)',
  cancelled: 'var(--destructive)',
  noshow: 'var(--noshow)',
  rejected: 'var(--muted-foreground)',
};

/** Swatches offered when picking a service's calendar colour */
export const SERVICE_COLORS = ['#7c4dff', '#14b8a6', '#22c55e', '#f59e0b', '#f43f5e', '#84cc16', '#3b82f6'];

/** Accent colours offered for public booking pages */
export const BRAND_COLORS = ['#171717', '#2563eb', '#16a34a', '#e11d48', '#ea580c', '#7c3aed'];

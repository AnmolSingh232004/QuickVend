const STYLES = {
  PENDING: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  CONFIRMED: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  SHIPPED: 'bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300',
  DELIVERED: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  CANCELLED: 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300',
};

export default function OrderStatusBadge({ status }) {
  const label = status ? status.charAt(0) + status.slice(1).toLowerCase() : '';
  return <span className={`badge ${STYLES[status] || STYLES.PENDING}`}>{label}</span>;
}

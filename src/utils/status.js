export const STATUS_CLASS = {
  PLACED: 'status-placed',
  ASSIGNED: 'status-assigned',
  OUT_FOR_DELIVERY: 'status-delivering',
  DELIVERED: 'status-delivered',
  CANCELLED: 'status-placed',
};

export function getStatusClass(status) {
  return STATUS_CLASS[status] || 'status-placed';
}

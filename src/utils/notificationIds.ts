/**
 * Stable Android notification IDs derived from the alarm ID.
 * Random IDs (the previous approach) could collide and silently overwrite another reminder, and they
 * could never be cancelled later because they were not stored. A hash of the alarm ID is repeatable,
 * so a reminder can always be cancelled. Slot 0 = first dose, slot 1 = second dose.
 */
export function stableNotificationId(alarmId: string, slot: 0 | 1 = 0): number {
  let hash = 2166136261; // FNV-1a
  for (let i = 0; i < alarmId.length; i++) {
    hash ^= alarmId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  // Keep within the signed 32-bit range Android requires: (< 1e9) * 2 + slot < 2.15e9.
  return ((hash >>> 0) % 1_000_000_000) * 2 + slot;
}

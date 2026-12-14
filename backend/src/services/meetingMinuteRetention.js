// Reactivation is server-owned metadata; the original creation date is preserved.
const expirationDate = (minute, retentionMs) => {
  const renewed = Date.parse(minute.content?._reactivation?.expires_at);
  return new Date(Number.isFinite(renewed) ? renewed : new Date(minute.created_at).getTime() + retentionMs);
};
const retentionCondition = (sequelize, retentionMs, active, alias = 'DigitalMeetingMinute') => sequelize.literal(
  `COALESCE(("${alias}"."content"->'_reactivation'->>'expires_at')::timestamptz, "${alias}"."created_at" + INTERVAL '${Number(retentionMs)} milliseconds') ${active ? '>' : '<='} NOW()`
);
module.exports = { expirationDate, retentionCondition };

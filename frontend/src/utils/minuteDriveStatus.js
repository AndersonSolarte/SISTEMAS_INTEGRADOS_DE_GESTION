export function minuteDriveSynchronized(minute) {
  const content = minute?.content || {};
  return Boolean(minute?.drive_file_id && !content.storage_quota_limited
    && !['pending', 'error'].includes(content.drive_sync_status)
    && (!content.drive_synced_hash || content.drive_synced_hash === minute.content_hash));
}

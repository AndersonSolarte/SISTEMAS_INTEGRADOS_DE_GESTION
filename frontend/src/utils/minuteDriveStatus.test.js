import { minuteDriveSynchronized } from './minuteDriveStatus';

test('only confirms the uploaded current version and keeps legacy links compatible', () => {
  expect(minuteDriveSynchronized({ drive_file_id: 'pdf', content_hash: 'new', content: { drive_synced_hash: 'old' } })).toBe(false);
  expect(minuteDriveSynchronized({ drive_file_id: 'pdf', content_hash: 'same', content: { drive_synced_hash: 'same' } })).toBe(true);
  expect(minuteDriveSynchronized({ drive_file_id: 'pdf', content: {} })).toBe(true);
  expect(minuteDriveSynchronized({ drive_file_id: 'pdf', content: { drive_sync_status: 'pending' } })).toBe(false);
  expect(minuteDriveSynchronized({ drive_file_id: 'pdf', content: { drive_sync_status: 'error' } })).toBe(false);
  expect(minuteDriveSynchronized({ content: { drive_folder_id: 'folder' } })).toBe(false);
});

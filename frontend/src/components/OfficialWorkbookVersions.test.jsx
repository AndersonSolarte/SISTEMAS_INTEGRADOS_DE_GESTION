import React from 'react';
import { render, screen } from '@testing-library/react';
import OfficialWorkbookVersions from './OfficialWorkbookVersions';

test('latest full workbook is current while older files remain accessible', () => {
  render(<OfficialWorkbookVersions versions={[{ id: 'old', version: 1, file_name: 'Original.xlsx', drive_file_id: 'old-id' }, { id: 'new', version: 2, file_name: 'Plan_V2.xlsx', drive_file_id: 'new-id' }]} />);
  expect(screen.getByText('Versión vigente')).toBeTruthy();
  expect(screen.getByText('Versión anterior')).toBeTruthy();
  expect(screen.getAllByRole('link', { name: 'Abrir en Drive' }).map(link => link.getAttribute('href'))).toEqual(['https://drive.google.com/file/d/new-id/view', 'https://drive.google.com/file/d/old-id/view']);
});

test('pending sync does not pretend the newest version is already on Drive', () => {
  render(<OfficialWorkbookVersions versions={[{ id: 'pending', version: 3, file_name: 'Plan_V3.xlsx' }, { id: 'old', version: 2, file_name: 'Plan_V2.xlsx', drive_file_id: 'previous-id' }]} />);
  expect(screen.getByText('Pendiente de sincronizar')).toBeTruthy();
  expect(screen.getByRole('alert').textContent).toContain('versión 3');
  expect(screen.getAllByRole('link', { name: 'Abrir en Drive' })).toHaveLength(1);
});

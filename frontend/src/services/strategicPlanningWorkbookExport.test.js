import service from './strategicPlanningService';
import api from './api';
jest.mock('./api', () => ({ __esModule: true, default: { get: jest.fn() } }));

test('official download retains the versioned filename returned by the server', async () => {
  const blob = new Blob(['official workbook']);
  api.get.mockResolvedValueOnce({ data: blob, headers: { 'content-disposition': 'attachment; filename="DIR-PE-FR-003_2026-R74_2026_V3.xlsx"' } });
  const result = await service.exportActionPlan('plan');
  expect(result).toBe(blob);
  expect(result.downloadName).toBe('DIR-PE-FR-003_2026-R74_2026_V3.xlsx');
});

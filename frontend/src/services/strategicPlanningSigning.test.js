import api from './api';
import service from './strategicPlanningService';
jest.mock('./api', () => ({ __esModule: true, default: { post: jest.fn() } }));

test('the account signing action opens the path returned inside the API envelope', async () => {
  api.post.mockResolvedValueOnce({ data: { success: true, data: { signing_path: '/firmar-acta/personal-token' } } });
  expect(await service.accountMinuteSigning('minute')).toEqual({ signing_path: '/firmar-acta/personal-token' });
  expect(api.post).toHaveBeenCalledWith('/strategic-planning/minutes/minute/account-signing');
});

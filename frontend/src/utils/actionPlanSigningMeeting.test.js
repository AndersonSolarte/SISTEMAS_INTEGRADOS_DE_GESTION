import { actionPlanSigningMeeting } from './actionPlanSigningMeeting';

test('new or edited minutes use the saved meeting and refreshed versions rather than stale React state', async () => {
  const stale = { id: 'old', minuteVersions: [{ id: 'old-version' }] };
  const fresh = { id: 'saved', minuteVersions: [{ id: 'saved-version' }] };
  const save = jest.fn().mockResolvedValue({ success: true, meeting_id: 'saved' });
  const reload = jest.fn().mockResolvedValue({ data: { meetings: [stale, fresh] } });
  expect(await actionPlanSigningMeeting({ currentMeeting: stale, needsSave: true, save, reload })).toBe(fresh);
  expect(await actionPlanSigningMeeting({ currentMeeting: null, needsSave: true, save, reload })).toBe(fresh);
});
test('a failed save stops signing and does not reload or substitute another document', async () => {
  const reload = jest.fn();
  expect(await actionPlanSigningMeeting({ currentMeeting: { id: 'old' }, needsSave: true, save: async () => false, reload })).toBeNull();
  expect(reload).not.toHaveBeenCalled();
});
test('a missing refreshed document stops signing; an unchanged document needs no save', async () => {
  await expect(actionPlanSigningMeeting({ needsSave: true, save: async () => ({ success: true, meeting_id: 'saved' }), reload: async () => ({ data: { meetings: [{ id: 'other' }] } }) })).rejects.toThrow('versión reciente');
  const meeting = { id: 'unchanged' }, save = jest.fn(), reload = jest.fn();
  expect(await actionPlanSigningMeeting({ currentMeeting: meeting, needsSave: false, save, reload })).toBe(meeting);
  expect(save).not.toHaveBeenCalled();
  expect(reload).not.toHaveBeenCalled();
});

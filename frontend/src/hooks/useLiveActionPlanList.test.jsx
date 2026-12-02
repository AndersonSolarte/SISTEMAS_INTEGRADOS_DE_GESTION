import React from 'react';
import { act, render, screen } from '@testing-library/react';
import useLiveActionPlanList from './useLiveActionPlanList';
import PendingActivityChangesBadge from '../components/PendingActivityChangesBadge';
import api from '../services/strategicPlanningService';
jest.mock('../services/strategicPlanningService', () => ({ __esModule: true, default: { listActionPlans: jest.fn() } }));

function List({ enabled = true }) {
  const [plans, setPlans] = React.useState([]);
  useLiveActionPlanList({ enabled, onPlans: setPlans });
  return plans.map(plan => <PendingActivityChangesBadge key={plan.id} count={plan.pending_activity_changes} />);
}

beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); });
afterEach(() => { jest.useRealTimers(); });

test('a proposal sent from another session appears on focus and disappears after approval', async () => {
  api.listActionPlans.mockResolvedValueOnce({ data: [{ id: 'plan', pending_activity_changes: 0 }] })
    .mockResolvedValueOnce({ data: [{ id: 'plan', pending_activity_changes: 2 }] })
    .mockResolvedValue({ data: [{ id: 'plan', pending_activity_changes: 0 }] });
  await act(async () => { render(<List />); });
  expect(screen.queryByText(/Retroalimentación pendiente/)).toBeNull();
  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(screen.getByText('Retroalimentación pendiente (2)')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(30000); });
  expect(screen.queryByText(/Retroalimentación pendiente/)).toBeNull();
});

test('returning from the editor refreshes the list without exposing drafts when disabled', async () => {
  api.listActionPlans.mockResolvedValue({ data: [{ id: 'plan', pending_activity_changes: 1 }] });
  let view;
  await act(async () => { view = render(<List enabled={false} />); });
  expect(api.listActionPlans).not.toHaveBeenCalled();
  await act(async () => { view.rerender(<List enabled />); });
  expect(screen.getByText('Retroalimentación pendiente (1)')).toBeTruthy();
  view.unmount();
  await act(async () => { window.dispatchEvent(new Event('focus')); jest.advanceTimersByTime(30000); });
  expect(api.listActionPlans).toHaveBeenCalledTimes(1);
});

test('a failed refresh keeps the last known badge and retries on the next interval', async () => {
  api.listActionPlans.mockResolvedValueOnce({ data: [{ id: 'plan', pending_activity_changes: 1 }] })
    .mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ data: [] });
  await act(async () => { render(<List />); });
  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(screen.getByText('Retroalimentación pendiente (1)')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(30000); });
  expect(screen.queryByText(/Retroalimentación pendiente/)).toBeNull();
});

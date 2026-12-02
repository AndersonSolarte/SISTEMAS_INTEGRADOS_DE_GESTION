import { useEffect } from 'react';
import strategicPlanningService from '../services/strategicPlanningService';

// Refresh only the list; do not reload the PED or reset an open activity form.
export default function useLiveActionPlanList({ enabled, onPlans }) {
  useEffect(() => {
    if (!enabled) return undefined;
    let current = true;
    let busy = false;
    const refresh = async () => {
      if (busy || document.visibilityState === 'hidden') return;
      busy = true;
      try {
        const response = await strategicPlanningService.listActionPlans();
        if (current && Array.isArray(response.data)) onPlans(response.data);
      } catch (_) {
        // Keep the last successful list during a temporary connection failure.
      } finally { busy = false; }
    };
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      current = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [enabled, onPlans]);
}

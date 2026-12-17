function createAnnualRealtimeDispatcher({ synchronize, schedule = setTimeout, cancel = clearTimeout, onError = console.warn }) {
  const pending = new Map();
  const running = new Set();
  const again = new Set();
  function request(planId) {
    if (!planId || String(process.env.SIAC_ANNUAL_CARRY_FORWARD_ENABLED || 'true').toLowerCase() === 'false') return;
    if (running.has(planId)) { again.add(planId); return; }
    if (pending.has(planId)) cancel(pending.get(planId));
    const timer = schedule(async () => {
      pending.delete(planId);
      running.add(planId);
      try { await synchronize(planId); }
      catch (error) { onError('[Annual action plans] Copia inmediata pendiente; se reintentará automáticamente:', error.message); }
      finally {
        running.delete(planId);
        if (again.delete(planId)) request(planId);
      }
    }, 250);
    timer?.unref?.();
    pending.set(planId, timer);
  }
  return { request };
}

let dispatcher;
function requestAnnualProjection(planId) {
  dispatcher ||= createAnnualRealtimeDispatcher({ synchronize: id => require('./annualActionPlanService').synchronizeAnnualPlan(id) });
  dispatcher.request(planId);
}

function afterAnnualCommit(planId, options = {}, request = requestAnnualProjection) {
  if (options.annualCarryForward || !planId) return;
  let transaction = options.transaction;
  // Savepoint release is not a real commit: wait for the outer transaction.
  while (transaction?.parent) transaction = transaction.parent;
  if (transaction) transaction.afterCommit(() => request(planId));
  else request(planId);
}
module.exports = { afterAnnualCommit, requestAnnualProjection, createAnnualRealtimeDispatcher };

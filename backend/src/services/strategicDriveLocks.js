const pending = new Map();

// Serialize operations sharing a Drive identity; unrelated plans remain parallel.
async function withStrategicDriveLock(key, operation) {
  const previous = pending.get(key) || Promise.resolve();
  const current = previous.catch(() => {}).then(operation);
  pending.set(key, current);
  try { return await current; }
  finally { if (pending.get(key) === current) pending.delete(key); }
}

module.exports = { withStrategicDriveLock };

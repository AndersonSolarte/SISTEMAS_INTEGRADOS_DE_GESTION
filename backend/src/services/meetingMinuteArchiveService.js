// Dependencies are injected so tests never send mail or connect to a database.
const createArchiveNotifier = ({ sequelize, Minute, includes, Op, retentionMs, notify, expiredWhere, logger = console }) => {
  let running = false;
  return async () => {
    if (running) return;
    running = true;
    try {
      const where = {
        ...(expiredWhere ? { [Op.and]: expiredWhere() } : { created_at: { [Op.lte]: new Date(Date.now() - retentionMs) } }),
        deleted_at: null,
        archive_notified_at: null
      };
      const candidates = await Minute.findAll({ where, attributes: ['id'], order: [['created_at', 'ASC']] });
      for (const candidate of candidates) {
        try {
          await sequelize.transaction(async (transaction) => {
            // Row locks also prevent concurrent workers on other server processes.
            const minute = await Minute.findOne({
              where: { ...where, id: candidate.id }, transaction,
              lock: transaction.LOCK.UPDATE, skipLocked: true
            });
            if (!minute) return;
            await minute.reload({ include: includes, transaction });
            await notify(minute);
            await minute.update({ archive_notified_at: new Date() }, { transaction });
          });
        } catch (error) {
          logger.warn(`[meeting-minute] Archivo ${candidate.id}: ${error.message}`);
        }
      }
    } finally {
      running = false;
    }
  };
};

module.exports = { createArchiveNotifier };

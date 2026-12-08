// Se ejecuta una vez al iniciar el servidor Next.js, antes de atender pedidos.
// - Prepara la base de datos (migraciones y, en desarrollo, datos de demostración si está vacía).
// - Corre los recordatorios de actividades cada 5 minutos (reemplaza a @Interval de @nestjs/schedule).
//   En plataformas serverless, usar POST /api/v1/cron/reminders con CRON_SECRET.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NODE_ENV === 'test') return;

  const { ensureDatabase } = await import('./server/bootstrap');
  try {
    await ensureDatabase();
  } catch (error) {
    console.error('[ttl] No se pudo preparar la base de datos:', error);
  }

  if (process.env.REMINDERS_ENABLED === 'false') return;
  const { runReminders } = await import('./server/reminders');
  const tick = async () => {
    try {
      const result = await runReminders(new Date());
      if (result.sent > 0) console.log(`Recordatorios enviados: ${result.sent}`);
    } catch (error) {
      console.error(`Falló el job de recordatorios: ${(error as Error).name}`);
    }
  };
  setInterval(tick, 5 * 60 * 1000).unref();
}

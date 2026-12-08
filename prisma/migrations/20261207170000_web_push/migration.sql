-- Web Push: claves de la suscripción del navegador (null para tokens de Expo).
ALTER TABLE "PushToken" ADD COLUMN "p256dh" TEXT;
ALTER TABLE "PushToken" ADD COLUMN "auth" TEXT;

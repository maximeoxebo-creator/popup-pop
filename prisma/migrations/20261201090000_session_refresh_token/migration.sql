-- Jetons hors ligne expirants (SDK v4) : le jeton de rafraîchissement et son
-- échéance sont stockés sur la session. IF NOT EXISTS : rejouable sans risque.
ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "refreshToken" TEXT;
ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "refreshTokenExpires" TIMESTAMP(3);

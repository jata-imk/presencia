import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AnaliticasModule } from "./analiticas/analiticas.module.js";
import { AuthGuard } from "./auth/auth.guard.js";
import { BrandVoiceModule } from "./brand-voice/brand-voice.module.js";
import { ChannelsModule } from "./channels/channels.module.js";
import { ChatSharesModule } from "./chat-shares/chat-shares.module.js";
import { ChatModule } from "./chat/chat.module.js";
import { CreditsModule } from "./credits/credits.module.js";
import { DbModule } from "./db/db.module.js";
import { env } from "./env.js";
import { ExternalAppsModule } from "./external-apps/external-apps.module.js";
import { FoldersModule } from "./folders/folders.module.js";
import { HealthController } from "./health.controller.js";
import { ImagesModule } from "./images/images.module.js";
import { LibraryModule } from "./library/library.module.js";
import { ScheduledJobsModule } from "./jobs/scheduled-jobs.module.js";
import { ProfileModule } from "./profile/profile.module.js";
import { RealtimeModule } from "./realtime/realtime.module.js";
import { TelegramModule } from "./telegram/telegram.module.js";
import { RitmoModule } from "./ritmo/ritmo.module.js";
import { SearchModule } from "./search/search.module.js";

@Module({
  imports: [
    DbModule,
    ChatModule,
    // F12.9 PR7 (ADR-034): el enlace público de un chat.
    ChatSharesModule,
    // F12.9 PR8 (ADR-035): las apps que conecta el creator.
    ExternalAppsModule,
    BrandVoiceModule,
    ProfileModule,
    CreditsModule,
    ChannelsModule,
    FoldersModule,
    SearchModule,
    RitmoModule,
    AnaliticasModule,
    LibraryModule,
    RealtimeModule,
    // F11: el canal Telegram. Solo aquí, nunca en el worker: el bot atiende en el
    // proceso que serializa los turnos del chat (ADR-030).
    TelegramModule,
    // F10: la generación de imágenes. Tiene que estar acá y no solo en
    // ScheduledJobsModule: con WORKER_INLINE=false (prod) esa lista no se
    // carga en la API, y sin esto los endpoints de imágenes no existirían.
    ImagesModule,
    // WORKER_INLINE: en dev la cola vive en este mismo proceso (ADR-008
    // addendum F8). Con el flag apagado, quien la consume es worker.ts.
    ...(env.WORKER_INLINE ? [ScheduledJobsModule] : []),
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}

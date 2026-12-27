import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module.js";
import { DEFAULT_TRANSCRIPTION_CHAIN, transcriptionOn } from "../ai/provider-registry.js";
import { CreditsModule } from "../credits/credits.module.js";
import { env } from "../env.js";
import { buildTranscriptionChain, type TranscriptionChain } from "./transcription-chain.js";
import { TRANSCRIPTION_CHAIN, TranscriptionService } from "./transcription.service.js";
import { VoiceController } from "./voice.controller.js";

// F11 (ADR-030): las notas de voz, de Telegram (TelegramModule) y de la web
// (VoiceController).
@Module({
  imports: [AiModule, CreditsModule],
  controllers: [VoiceController],
  providers: [
    TranscriptionService,
    {
      // La misma condición con la que env.ts valida la cadena y sus keys.
      provide: TRANSCRIPTION_CHAIN,
      useFactory: (): TranscriptionChain | null =>
        transcriptionOn(env)
          ? buildTranscriptionChain(
              env.AI_MODEL_TRANSCRIBE ?? DEFAULT_TRANSCRIPTION_CHAIN,
              process.env,
              env.AI_FALLBACK_SIMULATE,
            )
          : null,
    },
  ],
  exports: [TranscriptionService],
})
export class TranscriptionModule {}

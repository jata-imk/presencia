import { Module } from "@nestjs/common";
import { AiUsageRepository } from "./ai-usage.repository.js";
import { AiUsageService } from "./ai-usage.service.js";
import { AiService } from "./ai.service.js";

@Module({
  providers: [AiService, AiUsageRepository, AiUsageService],
  // El repositorio, para contar usos dentro de una tx ajena (F12.7 PR7).
  exports: [AiService, AiUsageRepository, AiUsageService],
})
export class AiModule {}

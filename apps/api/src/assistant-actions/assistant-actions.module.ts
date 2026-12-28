import { Module } from "@nestjs/common";
import { ActionRegistry } from "./action-registry.js";
import { AssistantActionsController } from "./assistant-actions.controller.js";
import { AssistantActionsRepository } from "./assistant-actions.repository.js";
import { AssistantActionsService } from "./assistant-actions.service.js";

// Módulo hoja: no importa a ninguno de los que registran acciones (ActionRegistry).
@Module({
  controllers: [AssistantActionsController],
  providers: [ActionRegistry, AssistantActionsRepository, AssistantActionsService],
  exports: [ActionRegistry, AssistantActionsService],
})
export class AssistantActionsModule {}

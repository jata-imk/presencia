import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module.js";
import { AssistantActionsModule } from "../assistant-actions/assistant-actions.module.js";
import { AssetsModule } from "../assets/assets.module.js";
import { AttachmentsModule } from "../attachments/attachments.module.js";
import { BrandVoiceModule } from "../brand-voice/brand-voice.module.js";
import { CardsModule } from "../cards/cards.module.js";
import { CreditsModule } from "../credits/credits.module.js";
import { JobsModule } from "../jobs/jobs.module.js";
import { ProfileModule } from "../profile/profile.module.js";
import { createImageModelResolver } from "../ai/provider-registry.js";
import { env } from "../env.js";
import { AiSdkImageProvider } from "./ai-sdk-image.provider.js";
import { FakeImageProvider } from "./fake-image.provider.js";
import { DraftImagesAction } from "./draft-images-action.js";
import { FallbackImageProvider } from "./fallback-image.provider.js";
import { describeGenerators, imageGeneratorIds } from "./image-models.js";
import { parseSimulateDown } from "../ai/fallback.js";
import { ImageGenerationService } from "./image-generation.service.js";
import { ImageGenerationsRepository } from "./image-generations.repository.js";
import { IMAGE_PROVIDERS, type ImageProviders } from "./image-provider.js";
import { ImagesController } from "./images.controller.js";

// Factory por env (ADR-025), mismo patrón que PublishingModule. env.ts ya
// validó al boot formato y key de cada modelo, así que resolverlos acá no
// puede fallar por configuración.
//
// F10.7: AI_MODEL_IMAGE es la lista de generadores, en orden. El primero es
// el principal, salvo que el creator haya elegido otro. Cada uno es una cadena
// de respaldo que arranca en él y sigue con los otros en orden: elegir uno es
// "empieza por ese", no "solo ese", y si está caído igual responde alguno. Un
// bloqueo de contenido nunca cae al siguiente.
/**
 * Los ids con el fake: los de la lista, armada igual que en prod (con el ALT
 * viejo, si quedó puesto) para que dev enseñe los mismos nombres. Al menos
 * dos, para poder elegir sin gastar. Sin tumbar el arranque: con el fake,
 * env.ts no valida AI_MODEL_IMAGE, y una lista mal escrita que nadie va a usar
 * no debe impedir levantar el stack.
 */
function fakeGeneratorIds(): string[] {
  let ids: string[] = [];
  try {
    ids = imageGeneratorIds(env.AI_MODEL_IMAGE, env.AI_MODEL_IMAGE_ALT);
  } catch {
    // Se queda con los de relleno.
  }
  return [...ids, "fake:generador-1", "fake:generador-2"].slice(0, Math.max(ids.length, 2));
}

export function buildImageProviders(): ImageProviders {
  if (env.IMAGE_PROVIDER === "fake") {
    const ids = fakeGeneratorIds();
    return {
      generators: describeGenerators(ids).map((generator, index) => ({
        ...generator,
        // Con "[respaldo]" responde el siguiente de la lista (siempre hay dos).
        provider: new FakeImageProvider(env.IMAGE_FAKE_DELAY_MS, {
          asked: generator.id,
          drew: ids[(index + 1) % ids.length]!,
        }),
      })),
    };
  }
  const resolve = createImageModelResolver(process.env);
  const ids = imageGeneratorIds(env.AI_MODEL_IMAGE, env.AI_MODEL_IMAGE_ALT);
  // Cada eslabón sin reintentos propios: reintenta la cadena.
  const links = ids.map((id) => new AiSdkImageProvider(resolve(id), id, { maxRetries: 0 }));
  const simulateDown = parseSimulateDown(env.AI_FALLBACK_SIMULATE);
  return {
    generators: describeGenerators(ids).map((generator, index) => ({
      ...generator,
      provider: new FallbackImageProvider([links[index]!, ...links.filter((_, i) => i !== index)], {
        simulateDown,
      }),
    })),
  };
}

// La generación necesita la card, el storage, los adjuntos (una imagen puede
// partir de una foto del chat), el cobro, la telemetría, la voz de marca (el
// nicho entra al prompt), el perfil (el generador predeterminado) y la cola.
// Ninguno de esos módulos importa este, así que no hay ciclo. ImagesJobs no se declara acá sino en
// ScheduledJobsModule, donde vive la lista completa de lo que se agenda.
@Module({
  imports: [
    AiModule,
    AssistantActionsModule,
    AssetsModule,
    AttachmentsModule,
    BrandVoiceModule,
    CardsModule,
    CreditsModule,
    JobsModule,
    ProfileModule,
  ],
  controllers: [ImagesController],
  providers: [
    { provide: IMAGE_PROVIDERS, useFactory: buildImageProviders },
    ImageGenerationsRepository,
    ImageGenerationService,
    DraftImagesAction,
  ],
  exports: [IMAGE_PROVIDERS, ImageGenerationService],
})
export class ImagesModule {}

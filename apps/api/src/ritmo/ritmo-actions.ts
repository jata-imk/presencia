import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import {
  NETWORK_LABELS,
  updateCadenceTargetBodySchema,
  type SocialNetwork,
} from "@presencia/shared";
import { ActionRegistry } from "../assistant-actions/action-registry.js";
import { RitmoService } from "./ritmo.service.js";

// La meta semanal de una red, pedida en el chat (F12.9 PR5, ADR-033). Guarda lo
// mismo que los botones − y + de Ritmo.

const perWeek = (meta: number) =>
  `${String(meta)} ${meta === 1 ? "publicación" : "publicaciones"} por semana`;

@Injectable()
export class RitmoActions implements OnModuleInit {
  constructor(
    @Inject(ActionRegistry) private readonly registry: ActionRegistry,
    @Inject(RitmoService) private readonly ritmo: RitmoService,
  ) {}

  onModuleInit(): void {
    this.registry.register<{ network: SocialNetwork; meta: number }>("cambiar_meta", {
      prepare: async ({ userId }, { red, meta }) => {
        if (!red) return { kind: "invalid", reason: "falta la red. Pregúntale cuál." };
        if (meta === undefined) {
          return {
            kind: "invalid",
            reason: "falta cuántas publicaciones por semana. Pregúntaselo.",
          };
        }
        const { success } = updateCadenceTargetBodySchema.shape.meta.safeParse(meta);
        if (!success) {
          return { kind: "invalid", reason: "la meta va de 0 a 50 publicaciones por semana." };
        }
        const name = NETWORK_LABELS[red];
        const today = (await this.ritmo.metas(userId)).find(({ network }) => network === red);
        if (!today) {
          return {
            kind: "invalid",
            reason:
              `no tiene ${name} conectada, y las metas son de sus redes conectadas. La conecta ` +
              "en [Canales conectados](/configuracion/canales).",
          };
        }
        if (today.meta === meta && !today.sugerido) {
          return { kind: "unchanged", reason: `su meta en ${name} ya es ${perWeek(meta)}.` };
        }
        return {
          kind: "ready",
          data: { network: red, meta },
          title:
            today.meta === meta
              ? `Dejar fija tu meta en ${name}: ${perWeek(meta)}`
              : `Cambiar tu meta en ${name} de ${String(today.meta)} a ${perWeek(meta)}`,
        };
      },
      run: async ({ userId }, { network, meta }) => {
        await this.ritmo.guardarMeta(userId, network, meta);
        return {
          result: `Tu meta en ${NETWORK_LABELS[network]} ahora es de ${perWeek(meta)}.`,
          chatIds: [],
        };
      },
    });
  }
}

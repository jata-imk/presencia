import { NotFoundException } from "@nestjs/common";
import type { Tx } from "../db/db.service.js";
import type { BrandVoiceRepository, BrandVoiceRow } from "./brand-voice.repository.js";

/**
 * F12.7: la voz que pidió la ruta: la de ese id, o la default con `null`.
 *
 * Un id que ya no existe (o de otro tenant: el RLS lo filtra) es un 404 y
 * NUNCA cae a la default: un autoguardado que llega después de «Usar mi Voz de
 * marca» escribiría los rasgos del cliente en la voz del creator.
 */
export async function resolveVoice(
  repo: Pick<BrandVoiceRepository, "findById" | "findDefault">,
  tx: Tx,
  voiceId: string | null,
): Promise<BrandVoiceRow> {
  if (voiceId === null) {
    const row = await repo.findDefault(tx);
    if (!row) throw new NotFoundException("Aún no configuras tu voz de marca.");
    return row;
  }
  const row = await repo.findById(tx, voiceId);
  if (!row) throw new NotFoundException("Esa voz ya no existe.");
  return row;
}

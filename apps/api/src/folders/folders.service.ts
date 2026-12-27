import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { sql } from "drizzle-orm";
import type { FolderDeleteMemory, FolderDto, UpdateFolderBody } from "@presencia/shared";
import { BrandVoiceService } from "../brand-voice/brand-voice.service.js";
import { forgetFolderMemory } from "../chat/forget-folder-memory.js";
import { DbService, type Tx } from "../db/db.service.js";
import { FolderFilesService } from "../folder-files/folder-files.service.js";
import { exactlyNamed } from "./folder-name.js";
import {
  FoldersRepository,
  type FolderPatch,
  type FolderRow,
  type FolderWithCount,
} from "./folders.repository.js";

@Injectable()
export class FoldersService {
  constructor(
    @Inject(DbService) private readonly dbService: DbService,
    @Inject(FoldersRepository) private readonly repo: FoldersRepository,
    @Inject(BrandVoiceService) private readonly voices: BrandVoiceService,
    @Inject(FolderFilesService) private readonly files: FolderFilesService,
  ) {}

  listFolders(userId: string): Promise<FolderDto[]> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const rows = await this.repo.list(tx);
      return rows.map(toDto);
    });
  }

  createFolder(userId: string, name: string, icon?: string): Promise<FolderDto> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const row = await this.repo.create(tx, { userId, name, icon: icon ?? null });
      // Recién creada: 0 por construcción, no hace falta ir a contar.
      return toDto({ ...row, chatCount: 0, fileCount: 0 });
    });
  }

  /**
   * La carpeta con ese nombre, o una nueva (F12.9: la que crea una tarjeta del
   * asistente). Con candado: dos tarjetas confirmadas a la vez dejan una sola. A
   * mano sí se pueden tener dos con el mismo nombre, y entonces es la primera.
   */
  async findOrCreate(tx: Tx, userId: string, name: string): Promise<string> {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`folders:${userId}`}))`);
    const [existing] = exactlyNamed(await this.repo.list(tx), name);
    return (existing ?? (await this.repo.create(tx, { userId, name, icon: null }))).id;
  }

  /**
   * PATCH parcial (F12.7): lo que no viene no se toca, también el ícono al
   * renombrar (como antes). Vaciar las instrucciones es borrarlas.
   */
  updateFolder(userId: string, id: string, body: UpdateFolderBody): Promise<FolderDto> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const existing = await this.repo.findById(tx, id);
      if (!existing) throw new NotFoundException("Esa carpeta no existe.");
      const patch: FolderPatch = {};
      if (body.name !== undefined) patch.name = body.name;
      if (body.icon !== undefined) patch.icon = body.icon;
      if (body.instructions !== undefined) patch.instructions = body.instructions || null;
      if (body.memoryScope !== undefined) patch.memoryScope = body.memoryScope;
      await this.repo.update(tx, id, patch);
      return this.reread(tx, id);
    });
  }

  /**
   * F12.7 «Voz propia de esta carpeta»: crea su voz con el estilo de la del
   * creator (BrandVoiceService.createFromDefault dice qué pasa y qué no) y la
   * enlaza. Idempotente: con doble clic, el segundo espera el candado y
   * encuentra la voz ya creada.
   */
  createVoice(userId: string, id: string): Promise<FolderDto> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const folder = await this.repo.lockById(tx, id);
      if (!folder) throw new NotFoundException("Esa carpeta no existe.");
      if (!folder.brandVoiceId) {
        const brandVoiceId = await this.voices.createFromDefault(tx, userId, folder.name);
        await this.repo.update(tx, id, { brandVoiceId });
      }
      return this.reread(tx, id);
    });
  }

  /**
   * F12.7 «Usar mi Voz de marca»: la carpeta vuelve a la default y su voz se
   * borra (la pantalla lo confirma antes). Sin voz propia no hace nada.
   */
  removeVoice(userId: string, id: string): Promise<FolderDto> {
    return this.dbService.runWithTenant(userId, async (tx) => {
      const folder = await this.repo.lockById(tx, id);
      if (!folder) throw new NotFoundException("Esa carpeta no existe.");
      if (folder.brandVoiceId) {
        await this.repo.update(tx, id, { brandVoiceId: null });
        await this.voices.deleteOwn(tx, folder.brandVoiceId);
      }
      return this.reread(tx, id);
    });
  }

  /**
   * Se relee con el conteo en vez de devolver la fila del UPDATE:
   * folders-store.ts reemplaza la fila entera con esta respuesta, así que sin
   * los conteos el badge desaparecería al renombrar.
   */
  private async reread(tx: Tx, id: string): Promise<FolderDto> {
    const row = await this.repo.findByIdWithCount(tx, id);
    if (!row) throw new NotFoundException("Esa carpeta no existe.");
    return toDto(row);
  }

  /**
   * `memory` (F12.7 PR4): `forget` se cumple siempre, también si otra pestaña
   * la volvió compartida mientras tanto, porque el creator lo confirmó. Si no
   * dijo qué hacer, una aislada se olvida (ver `deleteFolderQuerySchema`), y si
   * lo está se lee aquí, con la fila bloqueada.
   *
   * Sus documentos se van con ella (decisión de Jose, F12.7): las filas por el
   * cascade y sus bytes después del commit. Las imágenes que citaba se quedan
   * en Biblioteca.
   */
  async deleteFolder(userId: string, id: string, memory?: FolderDeleteMemory): Promise<void> {
    const documents = await this.dbService.runWithTenant(userId, async (tx) => {
      const existing = await this.repo.lockById(tx, id);
      if (!existing) throw new NotFoundException("Esa carpeta no existe.");
      // Antes de borrarla: después sus chats ya no dicen de qué carpeta eran.
      const isolated = existing.memoryScope === "folder";
      if (memory === "forget" || (isolated && memory !== "share")) {
        await forgetFolderMemory(tx, id);
      }
      // Con la carpeta bloqueada: una subida a medias espera, ya no la
      // encuentra y borra sus propios bytes.
      const keys = await this.files.documentKeys(tx, id);
      // Los chats de la carpeta no se borran — chats.folder_id es
      // onDelete:"set null" (schema.ts), quedan sin carpeta.
      await this.repo.delete(tx, id);
      // F12.7: su voz propia se va con ella. El FK va de la carpeta a la voz,
      // así que sin esto quedaría suelta, sin nadie que la use ni la borre.
      if (existing.brandVoiceId) await this.voices.deleteOwn(tx, existing.brandVoiceId);
      return keys;
    });
    await this.files.deleteObjects(documents);
  }

  /**
   * Confirma que `folderId` es una carpeta real del tenant actual — sin
   * esto, ChatService.moveToFolder podría aceptar el id de la carpeta de
   * OTRO usuario: el FK de Postgres valida que la fila exista a nivel
   * físico, no que sea visible bajo RLS para este tenant (ADR-003). Se usa
   * dentro de la MISMA transacción con tenant que hace el UPDATE de chats,
   * así el RLS de esa tx es el filtro real.
   */
  async assertOwnsFolder(tx: Tx, id: string): Promise<void> {
    const row = await this.repo.findById(tx, id);
    if (!row) throw new NotFoundException("Esa carpeta no existe.");
  }

  /**
   * F12.7: la carpeta del chat para armar su turno (voz, instrucciones,
   * alcance de la memoria); undefined si no está en una. Dentro de la tx con
   * tenant de quien la llama, como assertOwnsFolder.
   */
  findForChat(tx: Tx, chatId: string): Promise<FolderRow | undefined> {
    return this.repo.findForChat(tx, chatId);
  }

  /** F12.7 PR7: la carpeta por su id, para su Resumen de memoria. Igual, dentro de la tx. */
  find(tx: Tx, id: string): Promise<FolderRow | undefined> {
    return this.repo.findById(tx, id);
  }
}

function toDto(row: FolderWithCount): FolderDto {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    instructions: row.instructions,
    memoryScope: row.memoryScope,
    brandVoiceId: row.brandVoiceId,
    chatCount: row.chatCount,
    fileCount: row.fileCount,
    createdAt: row.createdAt.toISOString(),
  };
}

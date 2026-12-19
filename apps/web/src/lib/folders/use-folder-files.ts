import { attachmentKindFor, type FolderFileDto, type LibraryAssetDto } from "@presencia/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { showToast } from "../../stores/toast-store.js";
import { useFoldersStore } from "../../stores/folders-store.js";
import { ApiError } from "../api.js";
import { UploadError } from "../attachments/upload.js";
import { uploadToLibrary } from "../library/library-api.js";
import { libraryFileProblem } from "../library/library.js";
import { uuid } from "../uuid.js";
import {
  addFolderFileFromLibrary,
  fetchFolderFiles,
  removeFolderFile,
  uploadFolderFile,
} from "./folder-files-api.js";
import {
  RETRYABLE_ERROR,
  documentProblem,
  folderRoom,
  savedDocument,
  type FolderUpload,
} from "./folder-files.js";

// Los archivos de una carpeta en su pantalla (F12.7 PR5b): la lista que da la
// API y, encima, lo que va subiendo. Suben de uno en uno: el tope de la
// carpeta lo cuenta la API con la carpeta bloqueada, así que en paralelo no
// terminarían antes.

/** Cada cuánto se pregunta si ya llegó una descripción que viene en camino. */
const DESCRIBING_POLL_MS = 5000;

interface Task {
  file: File;
  /** Una imagen va a Biblioteca y de ahí a la carpeta; un documento, directo. */
  image: boolean;
  /** Ya está en Biblioteca: al reintentar solo falta agregarla. */
  assetId?: string;
  /** Ids que la carpeta tenía al mandar el documento por primera vez. */
  known?: ReadonlySet<string>;
}

interface Run {
  key: string;
  abort: (() => void) | null;
  /** El archivo ya viajó completo: la API lo guarda aunque nadie espere. */
  sent: boolean;
}

/** Se canceló mientras se revisaba la lista: no hay petición que abortar. */
class Cancelled extends Error {}

export interface FolderFilesController {
  /** null: todavía no llega la lista. */
  files: FolderFileDto[] | null;
  /** La lista no cargó (y no hay una anterior que mostrar). */
  failed: boolean;
  uploads: FolderUpload[];
  /** Cuántos caben todavía, contando lo que va subiendo. */
  room: number;
  reload: () => Promise<void>;
  addDocuments: (files: File[]) => void;
  /** «Subir desde tu equipo» en el selector: a Biblioteca y a la carpeta. */
  addImages: (files: File[]) => void;
  /**
   * Agrega imágenes de Biblioteca, en orden. Resuelve con el motivo si alguna no
   * entró. Con `signal` abortada deja de agregar; las que ya entraron se quedan.
   */
  addFromLibrary: (
    assets: readonly LibraryAssetDto[],
    signal: AbortSignal,
  ) => Promise<string | null>;
  remove: (fileId: string) => Promise<void>;
  /** Cancela una subida o descarta una que falló. */
  dismiss: (key: string) => void;
  retry: (key: string) => void;
}

export function useFolderFiles(folderId: string): FolderFilesController {
  const [files, setFiles] = useState<FolderFileDto[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [uploads, setUploads] = useState<FolderUpload[]>([]);
  const setFileCount = useFoldersStore((s) => s.setFileCount);

  const tasks = useRef(new Map<string, Task>());
  const queue = useRef<string[]>([]);
  const current = useRef<Run | null>(null);
  const gone = useRef(false);

  // La lista también en un ref, al día antes del siguiente render. El sidebar y
  // el banner del chat leen el conteo de la lista de carpetas: se actualiza
  // aquí y no en un efecto, porque una subida puede terminar con la pantalla ya
  // cerrada.
  const latest = useRef<FolderFileDto[] | null>(null);
  const commit = useCallback(
    (rows: FolderFileDto[]) => {
      latest.current = rows;
      setFiles(rows);
      setFileCount(folderId, rows.length);
    },
    [folderId, setFileCount],
  );

  // Guarda de carrera: una lista que se pidió antes de agregar o quitar algo no
  // lo sabe, y al llegar lo desharía en pantalla. Cada cambio la invalida.
  const version = useRef(0);
  const loading = useRef(0);

  const reload = useCallback(async () => {
    const token = ++version.current;
    loading.current += 1;
    try {
      const rows = await fetchFolderFiles(folderId);
      if (token !== version.current) return;
      commit(rows);
      setFailed(false);
    } catch {
      if (token === version.current) setFailed(true);
    } finally {
      loading.current -= 1;
    }
  }, [commit, folderId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  // La descripción se prepara después de subir. La API deja de decir
  // `describing` a los 10 minutos, así que esto siempre termina.
  const describing = files?.some((file) => file.describing) ?? false;
  useEffect(() => {
    if (!describing) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible" && loading.current === 0) void reload();
    }, DESCRIBING_POLL_MS);
    return () => clearInterval(timer);
  }, [describing, reload]);

  const landed = useCallback(
    (file: FolderFileDto) => {
      version.current += 1;
      const list = latest.current ?? [];
      commit(
        list.some((f) => f.id === file.id)
          ? list.map((f) => (f.id === file.id ? file : f))
          : [...list, file],
      );
    },
    [commit],
  );

  const patch = useCallback((key: string, change: Partial<FolderUpload>) => {
    setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...change } : u)));
  }, []);

  const pump = useCallback(() => {
    if (current.current) return;
    const key = queue.current.shift();
    const task = key ? tasks.current.get(key) : undefined;
    if (!key || !task) return;
    const run: Run = { key, abort: null, sent: false };
    current.current = run;

    const onProgress = (percent: number) => {
      run.sent = percent >= 100;
      patch(key, { percent, status: run.sent ? "reading" : "uploading" });
    };

    /** Subir un documento no es idempotente: antes de repetir, ¿ya quedó? */
    async function alreadySaved({ file, known }: Task): Promise<FolderFileDto | undefined> {
      return known && savedDocument(await fetchFolderFiles(folderId), known, file);
    }

    async function send(sent: Task): Promise<FolderFileDto> {
      if (!sent.image) {
        const saved = await alreadySaved(sent);
        if (saved) return saved;
        if (tasks.current.get(run.key) !== sent) throw new Cancelled();
        sent.known ??= new Set(latest.current?.map((file) => file.id));
        const upload = uploadFolderFile(folderId, sent.file, onProgress);
        run.abort = upload.abort;
        return upload.promise;
      }
      if (!sent.assetId) {
        const upload = uploadToLibrary(sent.file, onProgress);
        run.abort = upload.abort;
        sent.assetId = (await upload.promise).id;
        run.abort = null;
      }
      return addFolderFileFromLibrary(folderId, sent.assetId);
    }

    patch(key, { status: task.assetId ? "reading" : "uploading", percent: 0 });
    send(task)
      .catch(async (error: unknown) => {
        // La red se cortó, pero el documento pudo guardarse. Si la lista tampoco
        // contesta, vale el primer error.
        if (!task.image && failureOf(error).retryable) {
          const saved = await alreadySaved(task).catch(() => undefined);
          if (saved) return saved;
        }
        throw error;
      })
      .then((file) => {
        tasks.current.delete(key);
        setUploads((list) => list.filter((u) => u.key !== key));
        landed(file);
      })
      .catch((error: unknown) => {
        const { message, retryable } = failureOf(error);
        // Nadie ve la fila, y se fue creyendo que ya había subido.
        if (gone.current && run.sent) {
          showToast({ title: `No se guardó ${task.file.name}`, description: message });
        }
        // Cancelada: su fila ya no existe.
        if (!tasks.current.has(key)) return;
        patch(key, { status: "error", error: message, retryable });
        if (!retryable) {
          tasks.current.delete(key);
          // Otra pestaña pudo llenar la carpeta: que la lista lo diga.
          void reload();
        }
      })
      .finally(() => {
        current.current = null;
        pump();
      });
  }, [folderId, landed, patch, reload]);

  /** Lo que ocupa lugar: lo que ya está y lo que viene en camino. */
  const taken = useCallback(
    () => (latest.current?.length ?? 0) + queue.current.length + (current.current ? 1 : 0),
    [],
  );

  const enqueue = useCallback(
    (incoming: File[], image: boolean) => {
      let room = folderRoom(taken());
      let left = 0;
      const rows: FolderUpload[] = [];
      for (const file of incoming) {
        const problem = image ? libraryFileProblem(file) : documentProblem(file);
        if (!problem && room === 0) {
          left += 1;
          continue;
        }
        const key = uuid();
        if (!problem) {
          room -= 1;
          tasks.current.set(key, { file, image });
          queue.current.push(key);
        }
        rows.push({
          key,
          name: file.name,
          size: file.size,
          kind: image ? "image" : attachmentKindFor(file),
          status: problem ? "error" : "queued",
          percent: 0,
          error: problem,
          retryable: false,
        });
      }
      if (left > 0) {
        showToast({
          title: "La carpeta ya no tiene lugar para todos",
          description:
            left === 1
              ? "Uno no se agregó. Quita alguno para hacerle lugar."
              : `${String(left)} no se agregaron. Quita algunos para hacerles lugar.`,
        });
      }
      if (rows.length === 0) return;
      setUploads((list) => [...list, ...rows]);
      pump();
    },
    [pump, taken],
  );

  const addDocuments = useCallback((incoming: File[]) => enqueue(incoming, false), [enqueue]);
  const addImages = useCallback((incoming: File[]) => enqueue(incoming, true), [enqueue]);

  const addFromLibrary = useCallback(
    async (assets: readonly LibraryAssetDto[], signal: AbortSignal) => {
      for (const asset of assets) {
        if (signal.aborted) return null;
        try {
          landed(await addFolderFileFromLibrary(folderId, asset.id));
        } catch (error) {
          void reload();
          return error instanceof ApiError && isRejection(error)
            ? error.message
            : "No pudimos agregar todas las imágenes. Revisa tu conexión e inténtalo de nuevo.";
        }
      }
      return null;
    },
    [folderId, landed, reload],
  );

  const remove = useCallback(
    async (fileId: string) => {
      await removeFolderFile(folderId, fileId);
      version.current += 1;
      commit((latest.current ?? []).filter((f) => f.id !== fileId));
    },
    [commit, folderId],
  );

  const dismiss = useCallback((key: string) => {
    tasks.current.delete(key);
    queue.current = queue.current.filter((k) => k !== key);
    if (current.current?.key === key) current.current.abort?.();
    setUploads((list) => list.filter((u) => u.key !== key));
  }, []);

  const retry = useCallback(
    (key: string) => {
      if (!tasks.current.has(key) || queue.current.includes(key)) return;
      queue.current.push(key);
      patch(key, { status: "queued", percent: 0, error: null, retryable: false });
      pump();
    },
    [patch, pump],
  );

  // Al salir de la pantalla se cancela lo que no terminó de subir, como en el
  // composer. Lo que ya viajó completo sigue: la API lo guarda de todos modos, y
  // al contestar se actualiza el conteo de la carpeta.
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      queue.current = [];
      tasks.current.clear();
      if (!current.current?.sent) current.current?.abort?.();
    };
  }, []);

  const pending = uploads.filter((u) => u.status !== "error").length;
  return {
    files,
    failed: failed && files === null,
    uploads,
    room: folderRoom((files?.length ?? 0) + pending),
    reload,
    addDocuments,
    addImages,
    addFromLibrary,
    remove,
    dismiss,
    retry,
  };
}

/** La API dijo que no y por qué; reintentar lo mismo no cambia nada. */
function isRejection(error: ApiError): boolean {
  return error.status >= 400 && error.status < 500;
}

function failureOf(error: unknown): { message: string; retryable: boolean } {
  if (error instanceof UploadError && !error.retryable) {
    return { message: error.message, retryable: false };
  }
  if (error instanceof ApiError && isRejection(error)) {
    return { message: error.message, retryable: false };
  }
  return { message: RETRYABLE_ERROR, retryable: true };
}

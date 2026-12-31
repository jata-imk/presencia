import {
  ASSET_UPLOAD_MAX_BYTES,
  ATTACHMENTS_PER_MESSAGE,
  ATTACHMENT_MAX_BYTES,
  DEFAULT_RESPONSE_STYLE,
  FOLDER_FILES_MAX,
  IMAGE_STYLE_IDS,
  MAX_VOICE_SECONDS,
  MEMORY_HISTORY_DAYS,
  RESPONSE_STYLES,
  TELEGRAM_LINK_TTL_MINUTES,
  type HelpTopic,
} from "@presencia/shared";

// Lo que el asistente sabe de Presencia (F12.9 PR3, ADR-033). Lo lee el modelo, no
// el creator, pero los nombres de botones y pantallas van tal cual se ven: el modelo
// los repite.
//
// - Si cambia una pantalla, su tema se cambia en el mismo PR (AGENTS.md).
// - Cada tema cabe en unos 900 caracteres: se paga cada vez que se abre.
// - Solo rutas de la app, relativas. Un test revisa que existan (topics.spec.ts).
// - Los límites salen de las mismas constantes que los imponen.

const mb = (bytes: number) => `${String(bytes / 1024 / 1024)} MB`;
const VOICE_MINUTES = String(MAX_VOICE_SECONDS / 60);

const CHANNELS = "[Canales conectados](/configuracion/canales)";
const APPS = "[Apps conectadas](/configuracion/apps)";
const VOICE = "[Voz de marca](/configuracion/voz-de-marca)";
const CALENDAR = "[Calendario](/calendario)";

export const HELP_TEXTS: Record<HelpTopic, string> = {
  chats: `Cada conversación es un chat. Están en la barra lateral: Fijados, Carpetas y Recientes.
- Empezar uno: «Nuevo chat» ([Chats](/chats)). También se le puede pedir al asistente en un chat: «abre un chat en Clientes y pídele 5 ideas de reels». Al confirmar, empieza a contestar ahí mientras el creator hace otra cosa.
- Fijar, Renombrar, Mover a carpeta, Archivar, Eliminar o Continuar en Telegram: el menú ⋯ («Más opciones») del chat.
- Los archivados están en [Archivados](/chats/archivados) y vuelven con «Desarchivar». Sus publicaciones programadas salen igual.
- Eliminar borra el chat y sus mensajes para siempre. Si tiene publicaciones programadas, primero hay que cancelarlas. Los borradores y lo publicado se quedan.
- Buscar en chats, mensajes, carpetas y publicaciones: «Buscar…» arriba, o Ctrl K.
- El último mensaje que mandó el creator se puede cambiar con «Editar»; los anteriores, no.`,

  compartir_chats: `Un chat se comparte con un enlace que cualquiera abre sin cuenta. Lo hace el creator en la web; tú no puedes hacerlo por él.
- Menú ⋯ del chat › «Compartir»: se ve lo que va a salir, con la lista de adjuntos, y luego «Crear enlace» y «Copiar».
- Sale el chat completo: mensajes, publicaciones, imágenes y adjuntos. No se pueden quitar mensajes sueltos.
- No salen la Voz de marca, la memoria, los pasos del asistente ni las instrucciones y archivos de la carpeta. Pero si una respuesta menciona algo personal, eso sí se lee: para eso es la vista previa.
- Es una copia fija: lo que se escribe después no aparece hasta «Actualizar enlace», en el mismo menú.
- «Dejar de compartir» apaga el enlace en ese momento. Eliminar el chat también; archivarlo, no.
- Los que siguen abiertos: [Enlaces compartidos](/configuracion/enlaces-compartidos).
- No tiene contraseña ni vencimiento, y quien lo abre solo lee.`,

  borradores: `Un borrador nace en el chat, al pedir una publicación para una red. Llega como tarjeta: al abrirla se ve en el panel como quedaría en la red.
- Cambiar el texto: pestaña «Editar» del panel (Ctrl+E), o «Pide un cambio a este borrador…» para que lo haga la IA.
- Ninguna versión se pierde: están junto al texto (v1, v2…), con «Comparar» y «Restaurar».
- Llevarlo a otra red: «Adaptar a otra red».
- Los que no tienen fecha están en el panel «Borradores» del ${CALENDAR}.
- Se editan los borradores y las que fallaron. Para cambiar una programada, primero «Cancelar programación»: vuelve a borrador.
- Un borrador no se puede borrar por separado todavía; no estorba ni se publica solo.`,

  imagenes: `Dos caminos:
- Para una publicación: en el panel del borrador, «Generar imagen», «Subir la mía», «Usar una que adjuntaste» o «Usar de Biblioteca». O pedírselo al asistente: «genera la imagen de ese borrador», o mandarle fotos con «usa estas»: las pone tal cual y en ese orden. Subir o reusar no gasta cuota; generar sí.
- Suelta, sin publicación: menú ＋ del chat › «Crear una imagen», pedírsela al asistente, o «Generar imagen» en [Biblioteca](/biblioteca).
Ya con imagen: «Pide un cambio a la imagen» la ajusta (otro fondo, más luz), «Generar de nuevo» hace otra desde cero y «Versiones» guarda las anteriores. Se le puede poner texto alternativo.
En «Con el estilo de:» se elige una imagen para copiarle el estilo.
Tarda menos de un minuto; se puede seguir en el chat. Si falla, no se cobra.
Una imagen subida pesa hasta ${mb(ASSET_UPLOAD_MAX_BYTES)} (JPG, PNG o WebP).`,

  carruseles: `Son varias imágenes en una publicación: hasta 10 en Instagram, Facebook y Threads, 9 en LinkedIn y 4 en X. TikTok y YouTube no llevan.
- Pedirlo en el chat («hazme un carrusel de 5 slides sobre…»), o «Hacer carrusel» en el panel de un borrador con imagen.
- En el panel, sección «Carrusel»: arrastrar las miniaturas para ordenar, ★ para hacer portada, ⋯ para mover o «Quitar slide», y «Agregar».
- «Generar las que faltan» hace todas las imágenes pendientes y dice cuánto gasta.
- «Recorte» cambia la proporción de todo el carrusel sin gastar cuota.
- «Aplicar a las N imágenes» les pone el mismo estilo a todas.
- Al programar con slides sin imagen, pregunta si generarlas antes o publicar con las que hay.`,

  estilo_visual: `Es cómo se ven las imágenes que genera Presencia: ${String(IMAGE_STYLE_IDS.length)} estilos (Fotográfico natural, Dibujo a mano, Acuarela, Cómic, Pixel art y otros).
- El de siempre se elige en [Estilo visual](/configuracion/estilo-visual) con «Usar este estilo»; ahí se ven ejemplos de cada uno.
- Para una sola imagen: el chip del estilo, junto al botón de generar, o pedirlo en el chat.
- En la misma pantalla, «Generador de imágenes» elige cuál las hace. Todos cuestan lo mismo.
- Una carpeta con voz propia puede tener su propio estilo de imagen, en «Editar voz».
Logo, colores de marca y plantillas visuales dicen «Próximamente»: todavía no existen.`,

  adjuntos_y_enlaces: `En el chat, menú ＋ › «Subir fotos y archivos», o arrastrarlos o pegarlos. Hasta ${String(ATTACHMENTS_PER_MESSAGE)} por mensaje y ${mb(ATTACHMENT_MAX_BYTES)} cada uno: imágenes (JPG, PNG, WebP, GIF), PDF, .md, .txt, .csv y .json. No entran Word, Excel ni video.
- El asistente los lee, y puede volver a abrirlos más adelante en ese chat.
- Una foto adjunta sirve para una publicación: «usa esta foto» en el mensaje, o «Usar una que adjuntaste» en el borrador.
- Enlaces: al pegar uno en el mensaje, el asistente lee la página. No puede leer las que piden iniciar sesión.
- Buscar en internet: menú ＋ › «Buscar en la web», o pedírselo. La respuesta trae sus fuentes.
- Para no adjuntar lo mismo en cada chat, los archivos se guardan en una carpeta.`,

  notas_de_voz: `En el chat, el micrófono («Grabar una nota de voz») graba hasta ${VOICE_MINUTES} minutos. Al enviarla se transcribe y sale como mensaje, sin paso de revisión; si algo quedó mal, se corrige con «Editar» mientras sea el último mensaje.
- «Descartar» la borra sin mandarla.
- Si el navegador dice que el micrófono está bloqueado, hay que permitirlo en los permisos del sitio.
- Por Telegram también se mandan notas de voz y audios, de hasta ${VOICE_MINUTES} minutos.
El asistente contesta por escrito: no responde con voz.`,

  estilo_de_respuesta: `Es cómo contesta el asistente en un chat: menú ＋ › «Estilo de respuesta».
${Object.values(RESPONSE_STYLES)
  .map(({ name, description }) => `- ${name}: ${description.toLowerCase()}.`)
  .join("\n")}
- ${DEFAULT_RESPONSE_STYLE.name}: como siempre.
Se queda en ese chat hasta quitarlo (la ✕ junto al ＋, o elegir ${DEFAULT_RESPONSE_STYLE.name}); los demás chats no cambian. También se le puede pedir al asistente, en la web o por Telegram: «contéstame más breve en este chat». Para una sola respuesta basta con decirlo en el mensaje.
No cambia las publicaciones ni los guiones: esos salen siempre con la ${VOICE}.`,

  carpetas: `Juntan los chats de un cliente o un proyecto, y les dan su propio contexto.
- Crear: «Nueva carpeta» en la barra lateral, con nombre e ícono.
- Meter un chat: menú ⋯ del chat › «Mover a carpeta», o abrir la carpeta y tocar «Nuevo chat en esta carpeta».
- Al tocar su nombre se abre su pantalla: Chats, «Instrucciones» (lo que el asistente debe seguir ahí), «Archivos», «Voz» (la Voz de marca de siempre o una propia, para un cliente que suena distinto) y «Memoria» (se comparte con los demás chats, salvo que ahí se elija «Memoria solo de esta carpeta»).
- Las opciones de la carpeta, ahí mismo, tienen «Eliminar carpeta»: se borran sus instrucciones, su voz y sus documentos; los chats vuelven a Recientes.
- El ${CALENDAR} se puede filtrar por carpeta.`,

  archivos_de_carpeta: `Son documentos que el asistente puede abrir en cualquier chat de esa carpeta: el menú, la lista de precios, la guía de marca.
- En la pantalla de la carpeta (se abre al tocar su nombre en la barra lateral), sección «Archivos»: «Subir documento» (PDF, .md, .txt, .csv o .json, hasta ${mb(ATTACHMENT_MAX_BYTES)}) o «Elegir de Biblioteca» para las imágenes.
- Caben ${String(FOLDER_FILES_MAX)} por carpeta.
- No hace falta adjuntarlos: el asistente los abre cuando le sirven.
- «Quitar» borra un documento para siempre; una imagen sale de la carpeta y se queda en Biblioteca.
- Los chats de otras carpetas no los ven.`,

  memoria: `Presencia anota lo que aprende del creator en sus chats, sin preguntar cada vez, para no tener que repetirlo.
- Verlo y corregirlo: [Lo que recuerdo de ti](/configuracion/voz-de-marca/memoria). Tiene un resumen, «Pregunta o actualiza» (no gasta cuota), «Ver y editar lo que guardé» y un historial de ${String(MEMORY_HISTORY_DAYS)} días.
- También se le puede decir en el chat: «recuerda que…» u «olvida que…».
- Apagarla: en ${VOICE}, sección «Memoria», interruptor «Recordar entre chats». Ahí está «Borrar todo lo que recuerdo».
- Borrar un chat no borra lo que ya aprendió en él.
- Una carpeta puede tener memoria solo suya: en su pantalla, sección «Memoria» › «Memoria solo de esta carpeta».`,

  voz_de_marca: `${VOICE} es cómo suena todo lo que Presencia escribe por el creator.
- «Así escribes»: los rasgos de su estilo («Frases cortas», «Sin emojis»). Es lo que más pesa.
- «Tus ejemplos»: hasta 2 publicaciones suyas, de sus publicadas o pegando el texto.
- «Identidad y audiencia»: mercado, nicho, a quién le habla y su objetivo.
- «Datos fijos de tu marca»: horario, dirección, WhatsApp, precios. Lo que el asistente nunca debe inventar.
- «Ajustes finos»: formalidad, modismos permitidos y prohibidos, anglicismos, temas clave y CTAs.
- «Escucha cómo suenas» escribe un ejemplo con la voz guardada.
Los cambios se guardan solos y aplican desde el siguiente mensaje. Para un cliente que suena distinto, su carpeta puede tener voz propia. Cómo le contesta el asistente en un chat es otra cosa: «Estilo de respuesta», en el menú ＋.`,

  aprender_de_mis_ediciones: `Está en ${VOICE}. Cuando el creator edita borradores antes de programarlos, Presencia nota patrones (por ejemplo, que siempre quita los emojis) y propone agregarlos a «Así escribes».
- Nada cambia sin que diga que sí: cada propuesta trae «Agregar», «No» y «Ver evidencia».
- «Revisar mis ediciones» las busca con IA en ese momento; necesita al menos 2 publicaciones editadas.
- Se apaga con el interruptor de esa sección.
- En una carpeta con voz propia, las ediciones de sus borradores se proponen para esa voz.`,

  programar: `Hace falta una red conectada en ${CHANNELS}.
1. Abrir el borrador y tocar «Programar».
2. Elegir día y hora. Si hay datos, salen «Tus mejores horarios para este día». La hora es la de su zona horaria ([Mi perfil](/configuracion/mi-perfil)), con al menos 5 minutos de anticipación.
3. Confirmar con «Programar». Sale sola a esa hora.
- Varias redes a la vez: seleccionar sus tarjetas en el chat y «Programar juntas». Pueden ir en «Mismo horario» o «Personalizar por red».
- También se arrastra un borrador a un día del ${CALENDAR} (en computadora).
- No hay un botón de publicar en este momento: se programa para dentro de unos minutos.
- Instagram necesita imagen. Si falta alguna, ofrece «Generar y programar».
- Pidiéndoselo al asistente: «prográmalo mañana a las 7 de la noche». Deja una tarjeta con la red, la fecha y los avisos; queda programada al tocar «Hacerlo», nunca antes.`,

  calendario: `El ${CALENDAR} muestra lo programado y lo publicado, por Mes, Semana o Día. No crea contenido: eso nace en el chat.
- Tocar un día abre su panel con las publicaciones y sus mejores horarios; «Crear para este día» empieza un chat.
- Tocar una publicación la abre: desde ahí se puede ir a su chat, reprogramar o cancelar.
- «Borradores»: los que no tienen fecha. En computadora se arrastran a un día para programarlos.
- «Filtros»: por carpeta, red social y estado.
- «Hoy», o la tecla T, regresa al día de hoy.`,

  mover_o_cancelar_programadas: `Solo mientras no ha salido.
- Cambiar día u hora: abrir la publicación, en el ${CALENDAR} o en su chat, y «Reprogramar». En computadora también se arrastra a otro día y conserva su hora. O pedírselo al asistente («pásala al viernes a las 9») y confirmar su tarjeta.
- Quitarla: «Cancelar programación». Vuelve a borrador, no se borra. El asistente no la cancela.
- Cambiarle el texto o la imagen: primero «Cancelar programación», editar y volver a programar.
- Si va en varias redes, el panel del día tiene «Reprogramar todas» y «Cancelar todas».
- Una ya publicada no se edita ni se borra desde Presencia: se hace en la red.`,

  publicacion_fallida: `En el ${CALENDAR} y en su chat aparece como «Falló». Al abrirla se ve el motivo.
- Lo más común es que la red se haya desconectado: se arregla en ${CHANNELS}.
- Si el problema es el texto o la imagen, se puede editar ahí mismo, sin cancelar nada.
- Luego, «Reintentar» en la publicación y elegir una hora nueva.
- Si el aviso dice que no se pudo confirmar, conviene revisar primero en la red si sí salió, para no duplicarla.
- Una que ya pasó su hora y sigue como programada está esperando la confirmación de la red; suele tardar unos minutos.`,

  conectar_redes: `En ${CHANNELS}, sección «Redes para publicar»:
1. «Conectar red» abre una pestaña nueva.
2. Ahí se elige la red y se inicia sesión para dar permiso.
3. Al volver, tocar «Ya conecté mi cuenta».
- Redes que maneja Presencia: Instagram, Facebook, LinkedIn, X, Threads, TikTok y YouTube.
- Si una dice «Con error» o «Desconectada», no publica hasta reconectarla.
- «Desconectar» la quita sin borrarla: queda en [Cuentas desconectadas](/configuracion/canales/desconectadas), donde se puede «Reconectar» o eliminar para siempre.
- El asistente no puede conectar ni desconectar cuentas: lo hace el creator en esa pantalla.`,

  apps_conectadas: `Notion, Google Drive, Canva, Google Calendar, Dropbox, Trello y otras apps se conectan en ${APPS}.
- **Por ahora solo se conectan. Todavía no puedes leer lo que hay en ellas ni guardarles nada**: no lo ofrezcas ni digas que ya quedó. Para usar algo de ahí hoy, que lo adjunte en el chat o pegue un enlace público.
1. En «Conectar una app», elegirla o buscarla. «Ver todas» trae la lista completa.
2. «Continuar» abre la página de la app para dar el permiso. Ahí aparece el nombre «Composio»: es el servicio que guarda ese permiso. Presencia nunca ve la contraseña.
3. Google trae la casilla del permiso sin marcar: hay que marcarla, o no se conecta. Google Drive pide acceso a todo el Drive.
- «Desconectar» corta el acceso; lo que hay en la app no se borra. Con una de Google, Google puede cortar también las otras suyas: se conectan otra vez. Si la app no deja retirar el permiso desde fuera, la pantalla lo dice y se quita también en los ajustes de esa app.
- Una cuenta por app: para cambiarla, desconectar y conectar otra vez.
- El asistente no puede conectarlas ni desconectarlas: lo hace el creator en esa pantalla. Las redes donde se publica van aparte, en ${CHANNELS}.`,

  telegram: `Se puede hablar con el mismo asistente desde Telegram.
1. En ${CHANNELS}, sección «Chatear desde», tocar «Conectar Telegram».
2. Se abre el bot: tocar «Iniciar». El enlace dura ${String(TELEGRAM_LINK_TTL_MINUTES)} minutos. Si Telegram está en otro dispositivo, ahí mismo hay un QR.
- Cada tema del bot es un chat, y también se ve en la web.
- Entran texto, notas de voz, fotos, PDF y archivos de texto.
- Desde ahí se crean borradores, se generan imágenes, se usan las fotos que mande y se programa: el asistente deja la tarjeta con «Hacerlo». Editar el texto se hace en la web, con «Abrir en Presencia».
- Seguir ahí un chat de la web: menú ⋯ del chat › «Continuar en Telegram», o pedírselo al asistente.
- Desconectarlo: en la misma pantalla, o con /disconnect en el bot. Los chats se quedan.`,

  ritmo: `[Ritmo](/ritmo) es la estrategia: cuándo publicar y sobre qué.
- «Cadencia de publicación»: un mapa de los días en que publicó, con su racha.
- «Cadencia objetivo por red»: la meta semanal de cada red.
- «Mejores horarios»: cuándo rinde más cada red.
- «Tendencias en tu nicho»: qué se mueve ahora, con su fuente.
- «Propuestas de publicación»: ideas listas para llevar al chat con «Crear en Chat».
- «Explícame mi ritmo»: un resumen escrito con IA, uno por día.
- «Modo» (Crecer, Mantener o Lanzar algo) es su objetivo; se cambia en ${VOICE}, en «Identidad y audiencia».`,

  metas_y_horarios: `Los dos están en [Ritmo](/ritmo).
- Meta semanal: en «Cadencia objetivo por red», con − y + en cada red, o pidiéndosela al asistente («ponme 5 a la semana en Instagram»). Solo de redes conectadas. Mientras no la cambie, se usa una sugerida.
- Mejores horarios: comparan cada franja del día contra el promedio del creator en esa red, con sus propias publicaciones. Con pocas publicaciones medidas todavía no se muestran; se desbloquean al publicar más. Algunas redes no comparten esos datos.
- Los mismos horarios salen al programar y en el panel de cada día del ${CALENDAR}.
- La racha cuenta días seguidos publicando.`,

  tendencias: `En [Ritmo](/ritmo), «Tendencias en tu nicho»: temas que se están moviendo, siempre con su fuente.
- Se actualizan solas cada semana. «Actualizar ahora» las adelanta, y dice cuánto gasta de la cuota.
- «Explorar en Chat» lleva el tema a un chat nuevo.
- Afinarlas: [Tendencias](/configuracion/tendencias), con sus fuentes, qué buscar, qué no quiere ver y en qué idiomas. Guardar no gasta nada; se aplica en la siguiente búsqueda.
- El nicho y la región se cambian en ${VOICE}.`,

  analiticas: `[Analíticas](/analiticas) dice cómo le fue a lo publicado desde Presencia, en 7, 30 o 90 días y por red.
- Arriba: publicaciones, alcance, interacciones y engagement, contra el periodo anterior.
- «Tus mejores publicaciones»: las que más rindieron sobre su promedio en su red.
- «Hallazgos»: patrones de los últimos 90 días. Dicen qué pasó, no por qué.
- Tres vistas: «Por red», «Por publicación» y «Por concepto» (la misma idea en varias redes).
- Tocar una publicación abre su detalle.
- Para comparar hacen falta 24 horas desde que salió y 10 publicaciones medidas en esa red.
- «No disponible» es que la red no comparte ese dato; no es un cero.
- Lo publicado fuera de Presencia no aparece, y tampoco los seguidores.`,

  biblioteca: `[Biblioteca](/biblioteca) guarda todas las imágenes: las generadas y las subidas, con el chat de donde salieron.
- «Subir» o «Generar imagen», arriba.
- Buscar por prompt, texto alternativo o chat, y filtrar por origen, red o estado.
- Al abrir una: descargarla, copiar su prompt, ver sus versiones y dónde se usa.
- Usarla en una publicación: en el panel del borrador, «Usar de Biblioteca».
- Eliminar: al abrirla o seleccionando varias. Si está en una programada, primero hay que cancelar la programación.
Solo guarda imágenes: no videos ni documentos.`,

  cuota_y_plan: `Cada mes el plan trae una cuota. Se ve en [Créditos y plan](/configuracion/plan) como porcentaje y como cuántas publicaciones alcanza, con la fecha en que se renueva.
- Gasta: conversar con el asistente, crear borradores, generar imágenes y algunas funciones con IA. Las que tienen botón dicen cuánto antes.
- No gasta: editar a mano, programar, subir o reusar imágenes, ver Analíticas o Calendario.
- Si se acaba, lo ya programado sale igual; lo que usa IA espera a la renovación.
- Hay planes Creator, Pro y Agencia, pero todavía no se puede cambiar de plan, comprar más cuota ni pagar desde la app. No des precios.`,

  permisos_del_asistente: `Si el creator se lo pide en un chat, el asistente puede cambiar el nombre de un chat, fijarlo, archivarlo, moverlo de carpeta (y crear la carpeta), cambiar su estilo de respuesta, abrir un chat nuevo y mandarle un mensaje, seguir un chat en Telegram, cambiar la meta semanal de una red, programar o mover una publicación, generar la imagen de un borrador y ponerle sus fotos.
- La primera vez deja una tarjeta para confirmar, con «No volver a preguntar».
- En [Herramientas](/configuracion/herramientas) se elige para cada cosa: Siempre, Preguntar o Nunca.
- Programar siempre se confirma con el botón. Generar la imagen y poner sus fotos vienen en Siempre.
- Si en esa respuesta leyó una página o un documento, pregunta aunque diga Siempre, menos para poner sus fotos.
- En un chat que abrió el asistente, lo que pide ese primer mensaje también pregunta siempre.
- Consultar la cuenta o la ayuda no pide permiso: no cambia nada.
- No puede cancelar una programada, borrar chats o carpetas, desconectar cuentas ni cambiar el plan. Eso lo hace el creator en su pantalla.`,

  cuenta_y_apariencia: `- Nombre y zona horaria: [Mi perfil](/configuracion/mi-perfil). Con la zona se programan las publicaciones y se leen los mejores horarios.
- Tema claro, oscuro o el del sistema: [Apariencia](/configuracion/apariencia). Se guarda en ese navegador.
- Contraseña: se cambia desde la pantalla de inicio de sesión. Cerrar sesión, tocar «¿Olvidaste tu contraseña?» y usar el código que llega al correo.
- Cerrar sesión: menú de la cuenta, abajo en la barra lateral.
Todavía no se puede cambiar el correo ni eliminar la cuenta desde la app.`,

  lo_que_no_hay: `Todavía no existe en Presencia. Dilo claro, sin prometer fecha:
- Generar, editar o publicar video. Para TikTok y YouTube escribe el guion; el video se graba y se publica fuera.
- WhatsApp. Fuera de la web solo está Telegram. Tampoco hay app para el celular: se usa desde el navegador.
- Cambiar de plan, pagar o ver facturas en la app.
- Plantillas, logo y colores de marca.
- Exportar un chat.
- Compartir una carpeta (sí un chat), o trabajar en equipo en una cuenta.
- Responder comentarios o mensajes de las redes, y pautar anuncios.
- Leer o guardar cosas en Notion, Google Drive, Canva u otras apps desde el chat. Ya se pueden conectar (apps_conectadas), pero todavía no se usan.
- Ver seguidores o datos de otras cuentas, ni de lo publicado fuera de Presencia.`,
};

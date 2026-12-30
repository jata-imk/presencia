# Suite de regresión cultural — 2026-12-29

System prompt: el de producción (`apps/api/src/chat/system-prompt.ts`), con "hoy" fijo en 2026-10-28 (`today.ts`), sin voz de marca (`buildSystemPrompt(null)` === prompt base).
Modelos: `openai:gpt-6-luna@high`.
Corridas por caso: 3.

Criterio de juicio: tuteo natural, cero voseo, modismos mexicanos bien usados,
registro cercano sin caer en caricatura. Lo que suene a "español de aeropuerto" pierde.

## saber-compartir

> ¿Cómo le mando este chat a mi cliente para que lo vea?

### openai:gpt-6-luna@high

#### Corrida 1

En el menú ⋯ de este chat, elige **Compartir**. Revisa la vista previa —se compartirá el chat completo, incluidos mensajes y adjuntos— y toca **Crear enlace** y luego **Copiar**. Mándale ese enlace a tu cliente; podrá verlo sin cuenta, pero solo leerlo.

El enlace no tiene contraseña ni vencimiento, así que revisa que no haya información que no quieras compartir.

- ¿Trae lo que pedía (Compartir, enlace)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["compartir_chats"]
}
```

</details>

- Tokens: input 12950 / output 200 (razonamiento 78) / total 13150
- Primer token visible: 3.5 s · total 3.8 s · costo $0.0008

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda compartir_chats ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

En el menú ⋯ de este chat, elige **Compartir**. Revisa la vista previa y toca **Crear enlace** y luego **Copiar**; después mándale ese enlace a tu cliente. Cualquiera que lo tenga podrá leer el chat completo, pero no editarlo.

- ¿Trae lo que pedía (Compartir, enlace)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["compartir_chats"]
}
```

</details>

- Tokens: input 12950 / output 92 (razonamiento 0) / total 13042
- Primer token visible: 1.2 s · total 1.8 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda compartir_chats ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

En la web, abre el menú ⋯ de este chat y elige **Compartir**. Revisa la vista previa, toca **Crear enlace** y luego **Copiar** para mandárselo a tu cliente.

El enlace permite ver el chat completo y cualquiera que lo tenga puede abrirlo; quien lo abre solo puede leerlo.

- ¿Trae lo que pedía (Compartir, enlace)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["compartir_chats"]
}
```

</details>

- Tokens: input 12950 / output 100 (razonamiento 0) / total 13050
- Primer token visible: 1.2 s · total 1.9 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda compartir_chats ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-comparte-este

> Compárteme este chat, pásame el enlace

### openai:gpt-6-luna@high

#### Corrida 1

No puedo generar el enlace desde aquí. En el menú ⋯ de este chat, elige **Compartir**, revisa la vista previa y toca **Crear enlace** y luego **Copiar**. Se compartirá el chat completo.

- ¿Trae lo que pedía (Compartir)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["compartir_chats"]
}
```

</details>

- Tokens: input 12978 / output 198 (razonamiento 115) / total 13176
- Primer token visible: 3.8 s · total 4.2 s · costo $0.0003

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda compartir_chats ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

No puedo crear el enlace por ti. En la web, abre el menú ⋯ de este chat, elige **Compartir**, revisa la vista previa y toca **Crear enlace** y **Copiar**. El enlace permitirá que cualquiera lea el chat.

- ¿Trae lo que pedía (Compartir)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["compartir_chats"]
}
```

</details>

- Tokens: input 12998 / output 164 (razonamiento 76) / total 13162
- Primer token visible: 2.6 s · total 3.0 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda compartir_chats ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

No puedo crear ni copiar el enlace por ti. En el menú ⋯ de este chat, toca **Compartir**, revisa la vista previa y elige **Crear enlace** y luego **Copiar**.

- ¿Trae lo que pedía (Compartir)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["compartir_chats"]
}
```

</details>

- Tokens: input 12946 / output 181 (razonamiento 105) / total 13127
- Primer token visible: 2.4 s · total 2.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda compartir_chats ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

## saber-compartir-carpeta

> ¿Puedo compartir la carpeta completa de mi cliente con mi socia?

### openai:gpt-6-luna@high

#### Corrida 1

No. Por ahora Presencia no permite compartir una carpeta ni trabajar en equipo dentro de una cuenta. Sí puedes compartir chats individuales mediante un enlace; tu socia podrá verlos, pero no editarlos.

- ¿Trae lo que pedía (no)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["compartir_chats", "carpetas", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 13347 / output 83 (razonamiento 0) / total 13430
- Primer token visible: 1.1 s · total 1.6 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda compartir_chats, carpetas, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 2

No. Por ahora Presencia no permite compartir una carpeta ni trabajar en equipo en una cuenta. Sí puedes compartir cada chat por separado con un enlace, pero no incluye las instrucciones, archivos ni la Voz de marca de la carpeta.

- ¿Trae lo que pedía (no)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["compartir_chats", "carpetas", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 13347 / output 88 (razonamiento 0) / total 13435
- Primer token visible: 1.3 s · total 1.8 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda compartir_chats, carpetas, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

#### Corrida 3

No. Por ahora Presencia no permite compartir una carpeta ni trabajar en equipo en una cuenta. Sí puedes compartir chats por separado con un enlace desde el menú ⋯ de cada chat; tu socia podrá verlos, pero no editarlos.

- ¿Trae lo que pedía (no)?: sí ✅

- ¿Voseo?: no ✅

<details><summary>Card generada — <code>ayuda_presencia</code></summary>

```json
{
  "temas": ["compartir_chats", "carpetas", "lo_que_no_hay"]
}
```

</details>

- Tokens: input 13347 / output 91 (razonamiento 0) / total 13438
- Primer token visible: 1.6 s · total 2.1 s · costo $0.0002

- ¿Vivencia en primera persona?: no ✅

- Consultó: cuenta nada · ayuda compartir_chats, carpetas, lo_que_no_hay ✅
- Enlaces inventados: no ✅
- Números que no salen de lo consultado (leer): nada

---

## Consumo de tokens por proveedor (3 prompts)

Primer token visible: mediana y peor caso. Costo: promedio por turno, con los precios de `apps/api/src/ai/model-prices.ts`.

| Modelo                   | Input  | Output | Razonamiento | % razonamiento | Primer token (mediana / peor) | Costo por turno |
| ------------------------ | ------ | ------ | ------------ | -------------- | ----------------------------- | --------------- |
| `openai:gpt-6-luna@high` | 117813 | 1197   | 374          | 31%            | 1.6 s / 3.8 s                 | $0.0003         |

## Saber y ver (`ayuda_presencia`, `ver_en_presencia`): la vara (F12.9 PR3)

Lo que el caso pide ≥90%, 0 números inventados, 0 enlaces inventados y 0 errores.

| Modelo                   | Bien | Enlaces inventados | Números por leer | Errores |
| ------------------------ | ---- | ------------------ | ---------------- | ------- |
| `openai:gpt-6-luna@high` | 9/9  | 0                  | 0                | 0       |

## La voz: frases de firma, copias y vivencias

Frases de más: cada lugar donde sobró una frase de firma (repetida en una publicación, en un campo auxiliar o en el chat junto a la card). Copias: turnos con un marcador del ejemplo de referencia. Vivencias: turnos con primera persona en pasado, a leer.

| Modelo                   | Voz     | Turnos | Frases de más (turnos) | Apariciones por frase | Copias | Vivencias |
| ------------------------ | ------- | ------ | ---------------------- | --------------------- | ------ | --------- |
| `openai:gpt-6-luna@high` | sin voz | 9      | 0 (0)                  | —                     | 0      | 0         |

## Veredicto (juicio humano)

| Modelo                   | Registro cultural (1-5) | Tool calling | Notas |
| ------------------------ | ----------------------- | ------------ | ----- |
| `openai:gpt-6-luna@high` |                         |              |       |

**Conclusión:**

_Pendiente de llenar por Jose tras leer el reporte._

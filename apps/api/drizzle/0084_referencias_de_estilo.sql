ALTER TABLE "image_generations" ADD COLUMN "style_reference_asset_ids" uuid[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
-- A mano (drizzle-kit no genera datos): el estilo de las imágenes de card que
-- ya existen, que nunca se guardó en su fila (solo en el último trabajo de la
-- card). Se lee del prompt guardado: desde F10.6 empieza con el estilo del
-- catálogo, y ni esa entrada (STYLE_LEAD) ni los textos de los estilos han
-- cambiado desde entonces. La segunda entrada es la de «Aplicar a las N
-- imágenes» (composeStyleConvertPrompt). Los ajustes y lo anterior a F10.6 se
-- quedan en null: no sirven de referencia, y su slide se genera como siempre.
UPDATE "image_generations" g
SET "style" = s.id
FROM (VALUES
  ('foto', 'Fotografía natural y realista, con luz cálida'),
  ('ilus', 'Ilustración digital de trazo dibujado a mano'),
  ('mini', 'Composición minimalista:'),
  ('neo', 'Estilo neobrutalista:'),
  ('bento', 'Composición tipo bento grid:'),
  ('glass', 'Estilo glassmorfismo:'),
  ('material', 'Ilustración vectorial plana estilo Material Design:')
) AS s(id, inicio)
WHERE g."origin" = 'card'
  AND g."style" IS NULL
  AND (
    starts_with(g."prompt", 'Estilo de la imagen (salvo que la descripción de abajo pida otro): ' || s.inicio)
    OR starts_with(g."prompt", 'Vuelve a dibujar esta misma imagen en otro estilo. El estilo nuevo: ' || s.inicio)
  );

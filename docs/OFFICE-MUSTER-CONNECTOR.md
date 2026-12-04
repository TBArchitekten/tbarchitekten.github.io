# Conector «TBA Office · Muster» (solo lectura, para un asistente fuera del Office)

Decisión de Gari del 02.12.2026: un asistente personal fuera del Office (primero Dot, en ChatGPT) puede leer lo que la oficina usa como Muster, y nada más. Así ayuda con la biblioteca y las plantillas sin ver proyectos ni personas.

- **Servidor:** `supabase/functions/office-muster-mcp`, MCP con Streamable HTTP y sin estado. El filtro está en `office-muster.mjs`.
- **URL para pegar en ChatGPT:** `https://ynzsbemisjvfgbqcqliq.supabase.co/functions/v1/office-muster-mcp`
- **Inicio de sesión:** el mismo OAuth que el conector de Claude (`docs/OFFICE-CONNECTOR.md`): servidor OAuth de Supabase Auth, página `oauth-consent.html`, registro dinámico de clientes. Solo entran miembros activos que ya cambiaron el Startpasswort.

## Qué entrega

| Herramienta | Qué devuelve |
| - | - |
| `overview` | Productos por categoría, número de firmas, Muster-Terminpläne activos, páginas públicas y lo que nunca entrega |
| `search_products`, `read_product` | Productbibliothek: nombre, fabricante, serie, familia, descripción, características de la ficha con su página, datos que faltan en la ficha, URL de origen y precios de lista |
| `read_document` | Texto (PDF) de fichas técnicas, instrucciones de colocación y de cuidado, declaraciones de prestaciones, EPD, certificados y fichas de seguridad, por partes |
| `search_manufacturers`, `read_manufacturer` | Herstellerkatalog: firma, tipo, categorías, qué ofrece, web y sus productos en la biblioteca |
| `schedule_templates` | Muster-Terminpläne activos; con fase, sus grupos y Vorgänge con duración, dependencias y el rol responsable |
| `cost_template` | Muster-Kostenberechnung (desde el 04.12.2026): las Kostengruppen de la DIN 276 con lo que la oficina predefine (entfällt, forma de entrada, unidad, aviso), IVA y la serie del Baupreisindex. Sin importes; con `kg` («300», «331») solo esa parte |
| `task_library` | Aufgabenbibliothek LPH 3 (desde el 04.12.2026; borrador): sin argumentos, versión y Abgaben; con `abgabe` («L3.A1») sus tareas; con `aufgabe` («L3.PSV.1») una tarea con resultado, Prüfpunkte, roles, base, HOAI y «erledigt wenn»; con `query`, búsqueda. Sin horas |
| `project_start_templates` | Bürovorlagen del Projektstart (desde el 04.12.2026): las listas (Fragenliste, Fachplanerbedarf, Schnittstellen, Planliste…) con sus filas predefinidas, y el Projektstartvermerk y el Kick-off con su estructura y sus puntos predefinidos |

Todas son de lectura (`readOnlyHint`), así que el asistente puede usarlas también cuando investiga por su cuenta. No hay ninguna de escritura.

La Aufgabenbibliothek y las Bürovorlagen del Projektstart son copias, en la carpeta de la función, de los mismos archivos que usan el Planner y Projektdokumente (`app/data/muster-planner-lph3-v*.json`, `projektdokumente-vorlagen.js`, `projektdokumente-texte.js`); un test comprueba que sean idénticas. Al cambiar la biblioteca o las plantillas hay que copiarlas y volver a desplegar la función.

Las Anleitungen y las Bürovorlagen ya son páginas públicas (`planner-lph3-hilfe.html`, `terminplan-hilfe.html`, `kostenberechnung-hilfe.html`, `projektstart.html`); `overview` las nombra.

## Qué no entrega nunca

- **Proyectos:** en qué proyecto se usa un producto (Verwendungen), precios con proyecto, el nombre de un proyecto.
- **Personas:** quién creó o revisó algo, Ansprechpartner, dirección, teléfono, correo, notas de las firmas y el registro de contactos (quién de la oficina habló con quién).
- **Precios internos:** ofertas, Ansätze de la Kostenberechnung y liquidaciones; solo los precios de lista sin proyecto.
- **Documentos internos:** ofertas, listas de precios internas y «sonstiges».
- **Lo que un proyecto escribe en la Kostenberechnung:** posiciones, importes, Bezugsgrößen, importaciones y Kostenvorgabe. De la plantilla sale solo lo predefinido (revisado el 04.12.2026: la plantilla no tiene importes).

Cada consulta nombra sus columnas, y cada respuesta se arma con una lista fija de campos. En los textos libres de la oficina (descripción, características, datos que faltan, origen de un precio, qué ofrece una firma, nombres de archivo) los números y nombres de los proyectos salen como «[Projekt]»; en el texto de un documento solo los nombres, porque ahí los números de cuatro cifras suelen ser medidas. Las palabras de un nombre que también son de uso común (p. ej. un color) no se tocan. Las pruebas (`tests/office-muster-mcp.test.mjs`) dan al conector filas inventadas que llevan todo lo prohibido y comprueban que nada de eso sale.

## Conectarlo en ChatGPT (una vez, en la web)

1. Desplegar la función: GitHub → Actions → **Deploy Supabase Edge Functions** con `office-muster-mcp`.
2. En ChatGPT (web): **chatgpt.com/plugins → Add → Create custom MCP server**. Nombre `TBA Office Muster`, la URL de arriba y autenticación OAuth.
3. Se abre la página de inicio de sesión del Office: correo y contraseña de la oficina → **Erlauben**.
4. Al Dot se le pide usar ese plugin; los plugins que se conectan en ChatGPT los puede usar también el Dot.

## Límites que hay que saber

- El inicio de sesión es el de la persona en el Office, igual que con el conector de Claude; este conector solo entrega lo de arriba.
- Para quitarlo: desconectar el plugin en ChatGPT, o cerrar sus sesiones en Supabase (Authentication → Users → sessions).
- Lo que Dot ya leyó se queda en su memoria aunque se desconecte; solo se borra reiniciando el Dot.

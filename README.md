# Posada Navideña · Reacciones en pantalla

Reacciones al estilo de las alertas de Twitch para **La Posada Navideña en Temple Hill** (5 de diciembre de 2026). El público manda frases, emojis y banderas desde su celular. En OBS salen como globitos que suben por encima de los videos.

| Ruta | Para qué |
|---|---|
| `/` | Página del público (celulares): 3 secciones (**Emojis · Banderas · Frases**) que se cambian **deslizando de lado** o tocando las pestañas; 8 idiomas |
| `/overlay` | Fuente de navegador para OBS (fondo transparente) |
| `/qr` | QR de la página del público con el diseño del evento; botón **Descargar PNG** (1080×1350). Con `?url=https://…` usa otra dirección |

## Cómo aguanta a 1,500 personas

- **Nadie se queda conectado.** Cada envío es un `POST /api/enviar` corto que se cierra en cuanto se guarda. No se usa Supabase Realtime, así que no cuenta contra el límite de 200 conexiones simultáneas del plan gratis.
- **Los toques se agrupan en el celular.** Si alguien toca ❤️ 8 veces seguidas, sale **un solo** request con `n: 8`.
- **Máximo un envío cada 3 segundos por celular** (anti-spam). Los toques de mientras se juntan y salen en el siguiente envío. Las frases se bloquean 3 s después de mandar una. Se cambia en `ENTRE_ENVIOS_MS` y `BLOQUEO_FRASE_S` (`src/app/Enviar.tsx`).
- **Solo hay un lector: el overlay de OBS.** Pregunta cada segundo `GET /api/feed?after=<id>`, que son unas 7,200 consultas en 2 horas.
- **Solo muestra lo nuevo.** Si la fuente se oculta en OBS (otra escena u otra fuente), el overlay no acumula nada y al volver empieza en limpio; además ignora reacciones con más de 8 s de antigüedad.
- **El overlay reparte las ráfagas.** Pone en cola lo que llega y lo suelta poco a poco. Tiene un máximo de 90 globos y 6 frases en pantalla a la vez, y descarta el exceso para no atrasarse.
- **El servidor solo acepta los ids del catálogo** (`src/lib/catalogo.ts`). No hay texto libre, así que nadie puede escribir cosas en la pantalla.

## Configuración

### 1. Supabase
1. Crea un proyecto (el plan gratis alcanza).
2. Ve a **SQL Editor** y pega y ejecuta `supabase/schema.sql`.
3. En **Project Settings → API**, copia la *Project URL* y la llave **secreta** (`sb_secret_…` o `service_role`).

> En el plan gratis, Supabase pausa los proyectos tras una semana sin uso. Ábrelo y haz una prueba un día antes del evento.

### 2. Vercel
1. Importa este repo en Vercel (detecta Next.js solo).
2. En **Settings → Environment Variables**, agrega `SUPABASE_URL` y `SUPABASE_SECRET_KEY` (ve `.env.example`).
3. Haz el deploy.

### 3. OBS
1. Agrega una fuente **Browser** (Navegador):
   - URL: `https://TU-APP.vercel.app/overlay?modo=lados`
   - Ancho `1920`, alto `1080`
   - Desmarca **"Shutdown source when not visible"** y **"Refresh browser when scene becomes active"**.
2. En las demás escenas, usa **+ → Browser → Add Existing** y elige la misma fuente. Así es una sola instancia que no se recarga al cambiar de escena.
3. Déjala **arriba** del video en la lista de *Sources*.

Si quieres los dos estilos, crea dos fuentes (una `completo` y otra `lados`) y en cada escena muestra la que convenga.

### Parámetros del overlay

| Parámetro | Valores | Qué hace |
|---|---|---|
| `modo` | `completo` (predeterminado), `lados` | Globos por toda la pantalla, o solo en las orillas para no tapar el centro |
| `ancho` | `8`–`40` (predeterminado `18`) | En modo `lados`, ancho de cada franja en % |
| `escala` | `0.5`–`2.5` (predeterminado `1`) | Tamaño de los globos |
| `demo` | `1` | Globos de prueba sin servidor, para acomodar la escena |

Ejemplos:
- `/overlay?modo=lados&ancho=15&demo=1`: prueba solo en las orillas
- `/overlay?modo=completo&escala=1.3`: pantalla completa con globos más grandes

## Desarrollo local

```bash
npm install
npm run dev
```

Sin variables de Supabase, la app usa **memoria local**, que sirve para probar en tu compu. Abre `http://localhost:3000` en una pestaña y `http://localhost:3000/overlay` en otra. En Vercel sí exige Supabase.

## Idiomas

La página del público está en **español, inglés, portugués, francés, tagalo, chino, vietnamita y coreano**. Arriba hay un selector; la primera vez se elige solo según el idioma del teléfono, y la elección se guarda en el celular.

Las frases **salen en la pantalla en el idioma de quien las manda** (cada frase tiene un id por idioma: `f1-es`, `f1-en`, …). Los nombres de los países los traduce el propio navegador.

- Textos de la página: `src/lib/idiomas.ts`
- Frases en cada idioma: `FRASES_TEXTO` en `src/lib/catalogo.ts`
- Emojis y banderas: `src/lib/catalogo.ts`

Para vaciar la tabla después de un ensayo, ejecuta en Supabase:

```sql
truncate public.reacciones restart identity;
```

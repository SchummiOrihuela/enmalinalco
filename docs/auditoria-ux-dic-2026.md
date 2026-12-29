# Auditoría UX — turista y dueño de negocio (1 dic 2026)

Recorrido real en enmalinalco.com con un iPhone 13 emulado, más lectura del código del panel.
Complementa el feedback de los dos amigos (PR #87). Severidad: 🔴 frena ventas · 🟠 confunde · 🟡 pulido.

---

## 1. Camino del turista

**Pregunta: ¿es fácil encontrar cosas e intuir que "aquí está todo"?**
Hoy la promesa ("Todo lo que vale la pena, en un solo lugar") es más grande que el contenido
(3 negocios). Eso no es malo en sí mismo. Lo malo es cuando el sitio **lo hace evidente** o deja al visitante en un callejón.

| # | Hallazgo | Sev. | Estado |
|---|---|---|---|
| T1 | 10 de 12 categorías están vacías y mostraban "0 negocios · Vuelve pronto". Callejón sin salida. | 🔴 | ✅ Ahora muestran las guías del tema + "sé el primero" para dueños |
| T2 | Contadores de la portada **escritos a mano** (3 · 12 · 54 · 4.8). Ya divergen de la realidad: la BD tiene 3 reseñas con promedio **5.0** y 304 vistas acumuladas. "3 negocios registrados" además grita "sitio vacío". | 🟠 | Pendiente: decidir (ver §4) |
| T3 | El badge del plan (**"Ocēlōtl"**) se muestra en la ficha pública y en el directorio. Al turista no le dice nada y expone lo que paga el negocio. | 🟠 | Pendiente: decidir (ver §4) |
| T4 | Ficha: la caja de reseñas vacía le hablaba al dueño ("En cuanto **tus clientes** te califiquen…"). | 🟠 | ✅ Texto propio para el visitante |
| T5 | Ficha: formulario "Deja tu reseña" sin estilos (select crudo, inputs sin borde) y, si fallaba, no avisaba nada. Es lo que hace ver "sin terminar" a la ficha. | 🟠 | ✅ Estrellas tocables, campos con estilo, aviso de error |
| T6 | Ficha de la papelería: la 1.ª foto trae **marca de agua de Shutterstock**. Riesgo legal y de confianza, y es justo la ficha que usamos como ejemplo de Ojo de Jaguar. | 🔴 | Pendiente: subir fotos reales del local |
| T7 | Hospedaje con "Horarios: Domingo cerrado, Lunes 1–5 pm" parece que no puedes dormir el domingo. Para hospedaje debería ser *Check-in / Check-out*. | 🟠 | Pendiente (cambio de producto) |
| T8 | "Destacados" de la portada: 5 de 7 tarjetas (Mercado Artesanal, Parroquia, Los Bichos, Truchas, Museo) **no son clicables**. El turista toca y no pasa nada. | 🟠 | Pendiente: enlazar a historias o fichas |
| T9 | El buscador y las 12 "pills" están justo encima del mosaico con las mismas 12 categorías: se repite dos veces lo mismo. | 🟡 | Pendiente |
| T10 | Menú de páginas internas (Historias · Directorio · Mapa) no tiene "Para negocios" ni "Ingresar". Un dueño que llega a una ficha desde Instagram no ve cómo registrarse. | 🟠 | Pendiente |
| T11 | Footer: iconos de Instagram, Facebook y WhatsApp con `href="#"` (no llevan a nada). "Historia" y "Eventos" llevan al mismo lugar. | 🟡 | Pendiente: faltan las URLs reales (y llenar `SAME_AS`) |
| T12 | Datos en MAYÚSCULAS ("CONSULTORIO MÉDICO DR GALLARDO", su descripción). Se ve como un grito al lado de las demás. | 🟡 | Pendiente: corregir dato + sugerir formato en el panel |
| T13 | Marquee: parejas que no casan ("Spa & Bienestar · Naturaleza Viva"). | 🟡 | Pendiente |

**Lo que sí funciona muy bien:** el directorio con filtro "Abierto ahora", el mapa con filtros, la
ficha (WhatsApp + Cómo llegar + horario de hoy resaltado) y las historias (27 guías). Las historias
son la mejor carta: hoy traen al turista; el directorio todavía no.

---

## 2. Camino del dueño de negocio

**Pregunta: ¿hay claridad? ¿sabe cómo usar la herramienta?**
El *pitch* es claro y potente. El problema está **después de decir "sí"**: el panel no guía al dueño.

| # | Hallazgo | Sev. | Estado |
|---|---|---|---|
| D1 | **Contradicción de credibilidad:** la sección de negocios dice "cada fin de semana, **miles** de turistas buscan…" y el hero, 3 pantallas arriba, dice "**54** visitas al mes". Un dueño desconfiado lo nota. | 🔴 | Pendiente: decidir (§4) |
| D2 | Las tarjetas de plan mandan a `/login` y **olvidan qué plan elegiste**. Tampoco tienen un botón con texto ("Elegir Cuāuhtli"); solo una flecha. | 🔴 | Pendiente |
| D3 | Al entrar por primera vez, el panel muestra "Tu negocio" y un formulario "Crear negocio". No hay "paso 1 de 4", ni explicación de qué sigue. | 🔴 | Pendiente: checklist de arranque |
| D4 | El campo **"Slug (dirección de tu ficha)"**: jerga técnica, y el dueño tiene que inventarlo a mano (`cantera-y-calma`). Debe generarse solo desde el nombre. | 🟠 | Pendiente |
| D5 | Los errores se muestran crudos de la base de datos ("Error: duplicate key value violates unique constraint…"), en inglés. | 🟠 | Pendiente |
| D6 | **Nada le dice al dueño que su ficha NO es pública hasta que paga.** El plan está hasta el final del panel, después de fotos y reseñas. Puede llenar todo y creer que ya está publicado. | 🔴 | Pendiente: aviso arriba "Tu ficha aún no es visible → Activa tu plan" |
| D7 | El landing pide al dueño elegir entre 3 planes con nombres en náhuatl (Malinalli, Cuāuhtli, Ocēlōtl), hermosos pero no autoexplicativos. Falta un subtítulo tipo "Básico / Recomendado / Premium". | 🟡 | Pendiente |
| D8 | Checkout de Stripe con el -30% Fundadores: no verificado de punta a punta. | 🟠 | Pendiente: compra de prueba |

**Orden sugerido del arranque (D3 + D6):**
1. Nombre, categoría y descripción (el slug se genera solo).
2. WhatsApp y ubicación.
3. 3 fotos reales.
4. Horario.
5. **Activa tu plan → tu ficha sale al público.** Mostrar una barra de progreso de 5 pasos y el aviso "aún no visible" arriba hasta que se active.

---

## 3. ¿Qué negocios nos faltan y cómo categorizarlos?

### Principio: categorías pocas, giros muchos
Hoy hay 12 categorías y 10 están vacías. **Agregar una categoría por giro multiplica las páginas
vacías.** La propuesta: mantener ~14 categorías amplias y agregar un campo **`giro`** (texto
corto: "Carnicería", "Barbería", "Mezcalería") que se muestra en la ficha ("Barbería · Belleza y Bienestar")
y alimenta el buscador. Así el turista busca "barbería" y la encuentra, sin crear una página casi vacía.

### Tu lista, ya ubicada
| Giro | Categoría | Nota |
|---|---|---|
| Zapatería | Ropa y Accesorios → renombrar **"Ropa y Calzado"** | El buscador ya entiende "zapatería" |
| Mercería | **Tiendas** | Junto a papelería, regalos, abarrotes |
| Carnicería | **Mercado y alimentos** (nueva) | Ver abajo |
| Barbería | **Belleza y Bienestar** | Ya existe y ya la encuentra el buscador |
| Salón de belleza | **Belleza y Bienestar** | Ídem |

### Lo que falta y vale más (ordenado por dinero que puede pagar)
1. **Bodas y eventos** (nueva) — Malinalco es destino de bodas: jardines y salones, banquetes,
   fotógrafos, música/DJ, decoración, wedding planners, renta de mobiliario. **Tickets altos → candidatos naturales a Ocēlōtl.**
2. **Bares y mezcal** (nueva) — mezcalerías, bares, coctelería, pulquerías. El turista busca "dónde tomar algo de noche"
   y hoy eso cae en Restaurantes. Las historias ya hablan del mezcal.
3. **Experiencias y tours** (renombrar Ecoturismo) — guías de la zona arqueológica, temazcal,
   senderismo, ciclismo, cuatrimotos, clases de cocina/barro. "Ecoturismo" se queda corto.
4. **Mercado y alimentos** (nueva, sale de Tiendas) — carnicería, pollería, tortillería, panadería,
   frutas y verduras, cremería, dulces típicos. Sirve a quien renta casa/Airbnb y cocina (tus propios huéspedes).
5. **Mascotas** (renombrar Veterinarias) — veterinaria, estética canina, alimento, hotel para perros.
   Conecta con nutriperros.com.
6. **Transporte** (nueva, después) — taxis, transporte desde CDMX/Toluca, renta de cuatrimotos, estacionamientos.

### Estructura propuesta (15)
Restaurantes · Bares y mezcal · Hospedaje · Bodas y eventos · Experiencias y tours · Cultura ·
Albercas y Palapas · Belleza y Bienestar · Salud · Mercado y alimentos · Tiendas · Ropa y Calzado ·
Mascotas · Servicios · Construcción  *(+ Transporte cuando haya demanda)*

Y en la portada, el mosaico debe **ordenar primero las categorías con negocios** y mostrar las vacías
al final como "Disponible: sé el primero".

### Prospectos que ya tienes sin saberlo
Las historias ya recomiendan por nombre a varios negocios que **no están en el directorio**
(Maíz Criollo, Casa Valentina, Casa Colibrí, Las Palomas, Pancho Villa, Casa Diablitos, Terraza Xolo,
El Pochote, Los Placeres, Caudillos…). Es la lista de venta perfecta: "ya te recomendamos en una guía
que lee la gente; ¿quieres que tu nombre lleve a tu ficha con WhatsApp?".

---

## 4. Decisiones que necesito de Schummi
1. **Contadores del hero (T2/D1):** (a) quitarlos hasta tener ~25 negocios, (b) cambiarlos por métricas
   que no dependen de escala (12 categorías · 27 guías · hecho por locales), o (c) hacerlos dinámicos desde la BD.
   *Recomendación: (b) ahora y (c) cuando haya más de 25 negocios.*
2. **Badge público del plan (T3):** mostrar "Recomendado" / "Destacado" en vez del nombre del plan.
   *Recomendación: sí; el nombre del plan es privado, igual que en el badge compartible.*
3. **Nuevas categorías + campo `giro` (§3):** cambio de BD y código.
4. **Checklist de arranque en el panel (D3/D4/D5/D6)** y conservar el plan elegido (D2).
   *Es lo que más convierte.*

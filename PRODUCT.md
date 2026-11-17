# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Estudiantes universitarios bolivianos (empezando por UPSA, Santa Cruz; abierto a todas las universidades del país). Los usan sobre todo en celular o laptop, antes de parciales y finales, buscando apuntes de su materia; también suben los suyos. Roles internos: estudiante, moderador, administrador (el dueño del sistema).

## Product Purpose
Plataforma de apuntes universitarios: los estudiantes suben y encuentran apuntes (PDF, imágenes, Word, Excel, PowerPoint, TXT) clasificados por universidad → facultad → carrera → materia. Éxito = que un estudiante encuentre rápido el apunte de su materia y que otros suban contenido. Al inicio todo es gratis para ganar usuarios; las ventas se activan después con un interruptor del admin.

## Positioning
Hecho para Bolivia: catálogo académico local y comunidad por universidad, gratis al inicio, pago por QR bancario boliviano (sin tarjeta internacional) y, más adelante, IA sobre los apuntes. Referencias de producto citadas por el dueño: Studocu y GoConqr.

## Operating Context
Los apuntes los sube cualquier usuario registrado y quedan en revisión hasta que un moderador los aprueba. La vista previa pública es la primera página del archivo principal. Los pagos (cuando se activen) se verifican a mano contra el extracto bancario. Idioma: español de Bolivia; moneda: Bs.

## Capabilities and Constraints
Existentes: registro/login, subida multiarchivo con orden y archivo principal, catálogo con sugerencias aprobadas por el admin, búsqueda con filtros en cascada, favoritos, reportes, perfil público, moderación, panel admin, miniaturas, ventas con QR + billetera + retiros (desactivables). Stack: Next.js 16, Tailwind v4, Prisma/SQLite. Pendiente: IA con créditos (Fase 3), planes.

## Brand Commitments
Nombre: ApuntesYA. Debe soportar modo claro y oscuro (pedido explícito del dueño). Preferencia permanente elegida por el dueño: estándar profesional de categoría, con Studocu y GoConqr como vara de calidad; ejecutarlo con fidelidad, sin ironía ni giros decorativos.

## Evidence on Hand
No hay testimonios, métricas ni logos reales: no inventarlos. Contenido real de la plataforma: apuntes y usuarios subidos por la comunidad.

## Product Principles
1. Encontrar un apunte debe tomar segundos: la búsqueda y los filtros por materia son lo primero.
2. Gratis y sin fricción al inicio; el dinero nunca bloquea el descubrimiento.
3. Confianza: moderación visible, autor visible, vista previa real antes de descargar.
4. Pensado primero para celular y conexiones medias en Bolivia.
5. Comunidad por universidad, no un catálogo anónimo.

## Accessibility & Inclusion
Contraste suficiente en claro y oscuro, objetivos táctiles cómodos, navegación por teclado, respeto a `prefers-reduced-motion`.

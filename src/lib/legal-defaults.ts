// Plantillas por defecto. Formato sencillo: "# Título" = sección, "- " = viñeta, línea en blanco = párrafo.
// Marcadores: {{nombre}} (titular), {{correo}} (contacto), {{fecha}} (última actualización).
// IMPORTANTE: son plantillas orientativas, no asesoría legal. Revísalas con un abogado antes de lanzar.

export const DEFAULT_TERMS = `# 1. Aceptación
Al crear una cuenta o usar {{nombre}} aceptas estos Términos y Condiciones y la Política de Privacidad. Si no estás de acuerdo, no uses el servicio.

{{nombre}} es una plataforma donde estudiantes de universidades de Bolivia comparten y consultan apuntes de estudio.

# 2. Tu cuenta
- Debes tener al menos 16 años. Si eres menor de edad, usa el servicio con conocimiento de tu madre, padre o tutor.
- Da datos verdaderos y mantenlos al día. Una persona, una cuenta.
- Cuida tu contraseña: eres responsable de lo que ocurra desde tu cuenta. Avísanos si sospechas que alguien más entró.
- Puedes pedir que eliminemos tu cuenta escribiendo a {{correo}}.

# 3. Lo que subes
Tú conservas la propiedad de tus apuntes. Al subirlos nos das una licencia gratuita, no exclusiva y limitada para almacenarlos, mostrarlos en la plataforma, generar vistas previas y miniaturas, permitir su descarga según las reglas del apunte y procesarlos con herramientas de inteligencia artificial para otros usuarios.

Al subir un apunte declaras que:
- Es tuyo, o tienes derecho a compartirlo.
- No infringe derechos de autor ni de otras personas.
- Los archivos corresponden al título y la descripción que escribiste.

Está prohibido subir:
- Libros, solucionarios, diapositivas o exámenes de docentes u otras personas sin permiso de quien tiene los derechos.
- Material para cometer fraude académico, como exámenes en curso o trabajos para entregar como propios.
- Contenido ilegal, ofensivo, discriminatorio, sexual, violento o que revele datos personales de terceros.
- Archivos con virus, macros maliciosas o cualquier código dañino.
- Publicidad, spam o enlaces engañosos.

# 4. Revisión y moderación
Los apuntes pasan por revisión antes de publicarse. Podemos rechazar, ocultar o eliminar contenido que incumpla estos términos, y suspender cuentas que reincidan o abusen del servicio, con o sin aviso previo cuando haya riesgo para otros usuarios.

Puedes reportar cualquier apunte con el botón "Reportar". Si crees que cometimos un error con tu contenido o tu cuenta, escríbenos a {{correo}} y lo revisaremos.

# 5. Derechos de autor y retiro de contenido
Respetamos los derechos de autor. Si eres titular de una obra y crees que está publicada sin tu permiso, escribe a {{correo}} con:
- Tu nombre y datos de contacto.
- La dirección (URL) del apunte en la plataforma.
- Una descripción de la obra protegida y por qué te pertenece.
- Una declaración de que no autorizaste ese uso.

Retiraremos el contenido en un plazo razonable mientras se verifica el reclamo. Las cuentas con infracciones repetidas serán suspendidas.

# 6. Venta de apuntes y pagos
Esta sección aplica solo cuando la venta de apuntes esté activada en la plataforma.
- Los autores fijan el precio de sus apuntes en bolivianos. Una parte de cada venta corresponde al autor y otra a {{nombre}}; el porcentaje vigente se informa al subir el apunte.
- El pago se hace por QR bancario y un administrador lo verifica a mano contra el movimiento de la cuenta. El acceso se da cuando el pago se confirma.
- Un pago puede ser rechazado si el comprobante no coincide con el monto o la transferencia no existe.
- Los apuntes digitales ya entregados no se reembolsan, salvo que no correspondan a lo descrito o hayan sido retirados por infringir derechos de autor.
- Los autores pueden solicitar el retiro de su saldo cuando alcance el mínimo vigente; el pago se hace por el medio que indiquen. Podemos retener un pago mientras se investiga un fraude o una infracción.
- Cada autor es responsable de los impuestos que correspondan a sus ingresos.

# 7. Inteligencia artificial
La función "Estudia con IA" genera resúmenes, cuestionarios, tarjetas y respuestas a partir del texto de un apunte.
- Puedes elegir el motor de IA entre los disponibles (por ejemplo Gemini, de Google; Groq, de EE. UU.; o DeepSeek). Para generar la respuesta, el texto del apunte se envía al proveedor que elijas, que puede estar en otro país.
- La IA puede equivocarse o inventar datos. Verifica siempre con tus clases y bibliografía. {{nombre}} no garantiza la exactitud de sus resultados.
- Hay un límite diario gratuito de consultas por usuario. Cuando esté habilitado, puedes comprar créditos sueltos (no vencen) o un plan que sube tu límite diario durante los días indicados. Se pagan por adelantado por QR, un administrador confirma el pago, no se renuevan solos y no son reembolsables. Podemos cambiar los límites y precios para compras futuras.
- No uses la IA para cometer fraude académico ni para generar contenido prohibido.

# 8. Comunidad
Las reseñas, los pedidos de apuntes y el calendario de exámenes los aportan los usuarios. Sé respetuoso y honesto: no insultes, no amenaces y no publiques información falsa. Las fechas del calendario son referenciales: confírmalas siempre con tu docente o tu universidad.

# 9. Disponibilidad y responsabilidad
El servicio se ofrece "tal cual" y puede tener interrupciones o errores. {{nombre}} no es una institución educativa ni asegura la calidad, veracidad o actualidad de los apuntes, que son responsabilidad de quien los sube. En la medida que permita la ley, {{nombre}} no responde por pérdidas o daños derivados del uso del servicio o de la confianza en el contenido de los usuarios.

# 10. Cambios en estos términos
Podemos actualizar estos términos. Publicaremos la versión nueva en esta página con su fecha. Si sigues usando el servicio después del cambio, entendemos que lo aceptas.

# 11. Ley aplicable y contacto
Estos términos se rigen por las leyes del Estado Plurinacional de Bolivia. Para consultas, reclamos o solicitudes escribe a {{correo}}.

Última actualización: {{fecha}}.`;

export const DEFAULT_PRIVACY = `# 1. Quiénes somos
{{nombre}} es responsable del tratamiento de tus datos en esta plataforma. Puedes contactarnos en {{correo}}.

# 2. Qué datos recogemos
- Datos de cuenta: nombre de usuario, correo electrónico y contraseña (guardada cifrada, nunca en texto legible).
- Datos de perfil que tú decides agregar: foto, teléfono, universidad y número de registro universitario (opcionales).
- Contenido que subes: apuntes, descripciones, reseñas, pedidos y fechas de exámenes.
- Actividad: apuntes vistos y descargados, favoritos, colecciones, a quién sigues y tus consultas de IA.
- Datos de pagos, si la venta está activada: comprobantes que subes, montos, ventas y retiros.
- Datos técnicos mínimos: tu dirección IP, usada temporalmente para limitar abusos y proteger el sitio.

# 3. Para qué los usamos
- Crear tu cuenta, mantener tu sesión y mostrar tu perfil público (usuario, foto, universidad y tus apuntes publicados).
- Publicar y mostrar tus apuntes, moderarlos y atender reportes.
- Enviarte correos solo cuando hace falta: confirmar tu correo y, si lo pides, recuperar tu contraseña. Las notificaciones las ves dentro de la plataforma.
- Procesar pagos y retiros cuando la venta esté activada.
- Generar resultados de IA sobre los apuntes.
- Prevenir fraudes, abusos y proteger la seguridad del servicio.

Tu correo, teléfono y número de registro universitario no son públicos.

# 4. Con quién los compartimos
No vendemos tus datos. Usamos proveedores que los procesan solo para prestar el servicio:
- Proveedor de correo electrónico, para enviarte los mensajes de verificación y recuperación de contraseña.
- Proveedor de inteligencia artificial: recibe el texto del apunte (no tu nombre ni tus datos de cuenta) cuando usas "Estudia con IA". Ese proveedor puede estar en otro país y aplica sus propias políticas.
- Proveedor de alojamiento del sitio y de la base de datos.

También podemos entregar información si una autoridad competente lo exige conforme a la ley.

# 5. Cookies y almacenamiento
Usamos solo lo necesario: una cookie de sesión para mantenerte conectado y una preferencia del navegador para recordar tu tema claro u oscuro. No usamos cookies de publicidad ni de rastreo.

# 6. Cuánto tiempo los guardamos
Conservamos tus datos mientras tu cuenta esté activa. Si pides eliminarla, borramos tus datos personales y tus apuntes, salvo lo que debamos conservar por obligación legal o para resolver disputas y fraudes.

# 7. Tus derechos
Puedes pedirnos acceder a tus datos, corregirlos, actualizarlos o eliminarlos, y oponerte a ciertos usos, escribiendo a {{correo}}. Muchos datos los editas tú mismo en tu perfil. Puedes desactivar los avisos por correo en cualquier momento.

# 8. Seguridad
Protegemos tus datos con contraseñas cifradas, sesiones seguras, límites contra abusos y revisión de los archivos que se suben. Ningún sistema es infalible: si detectamos un incidente que te afecte, te avisaremos.

# 9. Menores de edad
El servicio es para personas de 16 años o más. Si eres menor, úsalo con conocimiento de tu madre, padre o tutor. Si crees que un menor se registró sin permiso, escríbenos y eliminaremos la cuenta.

# 10. Cambios
Podemos actualizar esta política. Publicaremos la nueva versión aquí con su fecha.

Última actualización: {{fecha}}.`;

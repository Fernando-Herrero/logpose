# Avisos con su historial y suspensión al tercero

El admin avisa a una cuenta, o al autor de un post (en un retweet, al del original), con un motivo obligatorio. Cada aviso es un documento de `warnings` con su motivo, su fecha y, si vino de un post, una copia de su texto, que se sigue viendo aunque el post se borre (`moderation.service.ts`). Con `WARNINGS_TO_SUSPEND` (tres) avisos sin retirar, la cuenta pasa a `isActive: false`: su sesión se revoca en la siguiente petición ([ADR 0016](0016-sesiones-opacas-en-mongo.md)) y al entrar recibe `ACCOUNT_SUSPENDED` con el motivo del último aviso sin retirar. Los avisos no caducan. Retirar uno pide motivo y lo marca como retirado sin borrarlo; si quedan menos de tres, la cuenta se reactiva. Reactivar sin retirar conserva los avisos, así que el siguiente la vuelve a suspender. Al admin no se le avisa, ni a una cuenta ya suspendida.

Cada cambio deja una novedad para el afectado en `account_notices` (aviso, retirada o reactivación), que ve al entrar hasta que pulsa «Entendido». «Entendido» la marca con `seenAt` en vez de borrarla, porque la reactivación solo queda guardada ahí y su historial se quiere enseñar más adelante.

Avisar, retirar y reactivar van en una transacción que empieza bloqueando la cuenta (`UsersPersistence.lockActive`): dos avisos a la vez no pueden contar los dos «dos» y dejar sin suspender una cuenta con tres, y el aviso, su novedad y la suspensión se guardan juntos o no se guarda nada. Borrar la cuenta borra sus avisos y sus novedades ([ADR 0017](0017-borrar-una-cuenta-es-fisico-y-transaccional.md)). El coste: contar los avisos activos es una consulta más en cada aviso y en la lista de usuarios del panel.

Los likes, guardados y retweets de una cuenta suspendida dejan de contar en los posts de otros y vuelven al reactivarla (`PostInteractionsPersistence.shiftInteractionCounts`), en la misma transacción que la suspende o la reactiva. Solo cambia el contador: los arrays conservan a la cuenta, que es lo que permite volver. Por eso borrar una cuenta ya suspendida quita su rastro sin volver a restar. Los comentarios siguen la misma regla, pero `commentsCount` no se suma ni se resta: se recuenta sin los de cuentas suspendidas (`CommentCountsService`) al comentar, borrar un comentario, suspender, reactivar o borrar una cuenta. Los likes de un comentario no tienen contador guardado: se cuentan al leer la página, sin las suspendidas. Un comentario suyo con respuestas de otros deja su hueco, sin texto ni autor, para que esas respuestas se sigan leyendo; uno borrado hace lo mismo. El contador es uno para todos, también para el admin. Los seguidores y seguidos no tienen contador guardado: se cuentan al leer el perfil (`getStats`), sin las suspendidas salvo para el admin, igual que sus listas.

## Alternativas rechazadas

**Un contador de avisos en el usuario**: no guarda el motivo ni el post de cada uno, ni permite retirar uno concreto.

**Borrar las novedades al verlas**: se pierde el historial, y de las reactivaciones no queda rastro en ningún otro sitio.

**Restar las suspendidas al leer cada post**: no habría nada que ajustar al suspender, pero cada página del feed pagaría otra consulta para saber de quién es cada retweet, y suspender es raro.

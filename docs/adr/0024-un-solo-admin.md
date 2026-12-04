# Un solo admin, y no puede borrar su cuenta

El registro crea siempre cuentas `user` (`auth.service.ts`); el admin se nombra a mano en la base y solo puede haber uno. Lo garantiza Mongo con un índice único parcial sobre `role` que solo cuenta los documentos con `role: 'admin'` (`users.persistence.ts`): un segundo admin falla al escribirse, venga de donde venga, sin que ningún servicio tenga que acordarse de comprobarlo. El admin tampoco puede borrar su propia cuenta: `users.delete` da `FORBIDDEN` si la cuenta es la del admin (`users.service.ts`), porque sin él nadie podría entrar al panel, y la web no le enseña ese botón ni en su fila de la lista ni en Ajustes. Con un solo admin no hace falta decidir si uno puede borrar o moderar a otro. El coste: si un día hacen falta moderadores, hay que quitar el índice, definir qué puede hacer cada uno y repasar las pantallas que dan por hecho que el admin es uno. Afina el [ADR 0004](0004-auth-propia-rol-simple.md).

## Alternativas rechazadas

**Comprobarlo en el servicio que cambia el rol**: hoy no hay ninguno, y el día que lo hubiera, una consulta antes de escribir deja pasar dos admins si llegan a la vez y cualquier otra escritura que no pase por ese servicio.

# Instrucciones para Claude

Las instrucciones de ingeniería del proyecto están en [`AGENTS.md`](AGENTS.md) y se aplican también a Claude:

@AGENTS.md

## Ramas, commits y pull requests

- El trabajo se integra con commits directos en la rama `develop`. No se crean pull requests.
- Solo el responsable del proyecto hace los commits. Claude no ejecuta `git commit`, `git push`, merges ni crea pull requests o ramas remotas.
- Claude deja los cambios en el árbol de trabajo, sin preparar ni confirmar.
- Al terminar cada tarea, Claude entrega el mensaje del commit propuesto, en español y listo para copiar:
  - **Título:** una línea en formato Conventional Commits (`tipo(ámbito): descripción`), acorde al contenido real del cambio.
  - **Detalle:** qué cambió y por qué, los archivos principales y las comprobaciones ejecutadas con su resultado real.

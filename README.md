# R&D Rodrigo Centro Digital

Catálogo web estático para explorar prendas, personalizar configuraciones y enviar cotizaciones por WhatsApp.

## GitHub Pages

El proyecto está preparado para desplegarse directamente desde este repositorio.

1. Abre **Settings > Pages** en el repositorio de GitHub.
2. En **Build and deployment**, selecciona **Deploy from a branch**.
3. Selecciona la rama principal y la carpeta `/ (root)`.
4. Guarda los cambios y espera el despliegue.

No se requiere Node.js, Python, npm ni un proceso de compilación. GitHub Pages entrega el HTML y los módulos ES directamente.

Después del despliegue, las rutas relativas del proyecto deben funcionar desde la raíz del sitio. Si el sitio se publica debajo de una subruta, conserva [index.html](/workspaces/rydcentrodigital.github.io/index.html), [src/](/workspaces/rydcentrodigital.github.io/src) y [assets/](/workspaces/rydcentrodigital.github.io/assets) en la misma estructura.

## Arquitectura

- `src/domain`: modelos y reglas de cálculo.
- `src/application`: casos de uso y puertos.
- `src/infrastructure`: repositorio de productos, adaptador de WhatsApp y UI.
- `assets/styles.css`: estilos complementarios.
- `assets/catalog/`: fotos de prendas del catálogo, servidas como imágenes estáticas.
- `index.html`: estructura principal.

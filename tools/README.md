# Herramientas del sitio

## build-bundles.js — paquetes de scripts

Las páginas que cargaban varios scripts diferidos sueltos ahora cargan un
solo paquete (`assets/js/bundle-*.js`) con esos mismos scripts en el mismo
orden, para que la primera carga sea solo el HTML, el CSS, el paquete y el
manifest.

- Generar o regenerar: `node tools/build-bundles.js`
- Verificar que están al día: `node tools/build-bundles.js --check`
- Hay que regenerar siempre que cambie un archivo fuente de `assets/js/`
  que forme parte de un paquete (la lista de paquetes y fuentes vive en el
  propio script). La prueba `tests/empaquetado.spec.js` corre el `--check`
  y falla si un paquete quedó desactualizado.
- Los archivos fuente no se borran ni se reemplazan: las páginas con
  dependencias delicadas (prayer-share clásico, adoración principal), la
  sección privada y los juegos los siguen cargando sueltos.

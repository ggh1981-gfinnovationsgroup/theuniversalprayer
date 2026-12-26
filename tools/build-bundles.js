#!/usr/bin/env node
/**
 * build-bundles.js — Genera los paquetes (bundles) de scripts del sitio.
 *
 * Por qué existe: la primera carga de una página paga un viaje de red por
 * cada archivo. Las páginas que cargaban varios scripts diferidos sueltos
 * ahora cargan UN solo paquete que contiene esos mismos scripts, en el
 * mismo orden de ejecución, así que la primera carga pasa a ser el HTML,
 * el CSS, el paquete y el manifest.
 *
 * Los archivos fuente de assets/js/ NO se tocan ni se borran: quedan en el
 * repo como el origen de cada paquete, y las páginas que no se empaquetan
 * (dependencias delicadas de parseo, la sección privada, los juegos) los
 * siguen cargando sueltos como siempre.
 *
 * Cada paquete incluye también share.js y font-size.js justo después de
 * menu.js, porque es menu.js quien los carga en tiempo de ejecución en las
 * páginas sueltas; dentro de un paquete, menu.js detecta que ya viajan con
 * él (ver loadShareScript en menu.js) y no los vuelve a pedir.
 *
 * Uso:
 *   node tools/build-bundles.js           regenera los paquetes en assets/js/
 *   node tools/build-bundles.js --check   no escribe; falla si algún paquete
 *                                         está desactualizado contra sus fuentes
 *
 * Cuándo correrlo: siempre que cambie cualquiera de los archivos fuente
 * listados abajo. La prueba tests/empaquetado.spec.js corre el modo --check
 * y falla si un paquete quedó viejo.
 */
const fs = require('fs');
const path = require('path');

const JS_DIR = path.join(__dirname, '..', 'assets', 'js');

// Paquete -> fuentes en el orden exacto en que las páginas los ejecutaban.
const BUNDLES = {
  // Portada: menu, main y el acceso/buscador privado.
  'bundle-home.js': [
    'menu.js', 'share.js', 'font-size.js', 'main.js',
    'private-access.js', 'private-search-data.js', 'private-search.js',
  ],
  // Historias e Intercesor: menu y main.
  'bundle-main.js': ['menu.js', 'share.js', 'font-size.js', 'main.js'],
  // Niños: el orden de la página es tts-wake-lock, ninos, menu.
  'bundle-ninos.js': ['tts-wake-lock.js', 'ninos.js', 'menu.js', 'share.js', 'font-size.js'],
  // Páginas con lectura en voz alta: menu y tts-wake-lock.
  'bundle-menu-tts.js': ['menu.js', 'share.js', 'font-size.js', 'tts-wake-lock.js'],
  // Adoración 33 días: native-share, adoracion-share y menu, todos diferidos.
  'bundle-adoracion33.js': ['native-share.js', 'adoracion-share.js', 'menu.js', 'share.js', 'font-size.js'],
};

function buildBundle(name, sources) {
  const parts = [
    `/* =====================================================`,
    `   ${name} — PAQUETE GENERADO, NO EDITAR A MANO.`,
    `   Generado por tools/build-bundles.js desde: ${sources.join(', ')}.`,
    `   Los archivos fuente viven en assets/js/ y son el origen de este`,
    `   paquete; vuelve a correr la herramienta tras cambiarlos.`,
    `   ===================================================== */`,
  ];
  for (const source of sources) {
    const file = path.join(JS_DIR, source);
    const code = fs.readFileSync(file, 'utf8').replace(/\s+$/, '');
    parts.push(`\n/* ── ${source} ── */\n${code}\n;`);
  }
  return parts.join('\n') + '\n';
}

function main() {
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const [name, sources] of Object.entries(BUNDLES)) {
    const target = path.join(JS_DIR, name);
    const built = buildBundle(name, sources);
    const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
    if (current === built) {
      console.log(`ok      ${name}`);
    } else if (check) {
      stale += 1;
      console.log(`STALE   ${name} (fuentes: ${sources.join(', ')})`);
    } else {
      fs.writeFileSync(target, built);
      console.log(`written ${name} (${built.length} bytes, fuentes: ${sources.join(', ')})`);
    }
  }
  if (check && stale > 0) {
    console.error(`\n${stale} paquete(s) desactualizado(s). Corre: node tools/build-bundles.js`);
    process.exit(1);
  }
}

main();

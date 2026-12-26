/* =====================================================
   THE UNIVERSAL PRAYER — Service Worker
   Offline support for precached and previously cached resources
   ===================================================== */

const CACHE = 'tup-v375';
const CRITICAL_CORE_URLS = new Set([
  '/assets/js/bundle-home.js',
  '/assets/js/bundle-main.js',
  '/assets/js/bundle-ninos.js',
  '/assets/js/bundle-menu-tts.js',
  '/assets/js/bundle-adoracion33.js',
  '/assets/js/main.js',
  '/assets/js/menu.js',
  '/assets/js/adoracion-share.js',
  '/assets/js/native-share.js',
  '/assets/js/prayer-share.js',
  '/assets/js/share.js',
  '/assets/js/font-size.js',
  '/assets/js/private-access.js',
  '/assets/js/private-search-data.js',
  '/assets/js/private-search.js',
  '/assets/css/styles.css',
]);
const OFFLINE_ADORATION_DAYS = new Set(
  [
    ...Array.from({ length: 33 }, (_, index) =>
      `/adoracion/33dias/dia-${String(index + 1).padStart(2, '0')}.json`),
    ...['33dias-sangre', '33dias-familia', '33dias-misericordia', '33dias-salud', '33dias-conversion', '33dias-enemigos']
      .flatMap(folder => Array.from({ length: 33 }, (_, index) =>
        `/adoracion/${folder}/dia-${String(index + 1).padStart(2, '0')}.json`)),
  ]
);

// All files to pre-cache on install
// Essential pre-cache: the small set the install waits for, so an update
// lands fast and the app opens at once, with or without a connection.
const PRECACHE_ESSENTIAL_URLS = [
  '/',
  '/assets/js/bundle-home.js',
  '/assets/js/bundle-main.js',
  '/assets/js/bundle-ninos.js',
  '/assets/js/bundle-menu-tts.js',
  '/assets/js/bundle-adoracion33.js',
  '/assets/js/adoracion-share.js',
  '/assets/js/native-share.js',
  '/assets/js/prayer-share.js',
  '/assets/js/share.js',
  '/assets/js/font-size.js',
  '/assets/js/private-access.js',
  '/assets/js/private-search-data.js',
  '/assets/js/private-search.js',
  '/index.html',
  '/404.html',
  '/manifest.json',
  '/assets/css/styles.css',
  '/assets/js/main.js',
  '/assets/js/menu.js',
  '/assets/images/icon.svg',
];

// Secondary pre-cache: everything else the app keeps for offline use.
// It is filled in the background after activation and never blocks the
// install or the first page open.
const PRECACHE_SECONDARY_URLS = [
  '/juego/',
  '/juego/game.css',
  '/juego/renderer3d.js',
  '/juego/game.js',
  '/juegos/',
  '/juegos/games.css',
  '/juegos/felipe-neri/',
  '/juegos/felipe-neri/game.css',
  '/juegos/felipe-neri/game.js',
  '/juegos/quest.css',
  '/juegos/runner-engine.js',
  '/juegos/arena-engine.js',
  '/juegos/match3-engine.js',
  '/juegos/garden-engine.js',
  '/juegos/stack-engine.js',
  '/juegos/misericordia/',
  '/juegos/misericordia/game.css',
  '/juegos/misericordia/game.js',
  '/juegos/san-judas/',
  '/juegos/san-judas/game.css',
  '/juegos/san-judas/game.js',
  '/juegos/divino-nino/',
  '/juegos/divino-nino/game.css',
  '/juegos/divino-nino/game.js',
  '/juegos/inmaculado-corazon/',
  '/juegos/inmaculado-corazon/game.css',
  '/juegos/inmaculado-corazon/game.js',
  '/juegos/sagrado-corazon/',
  '/juegos/sagrado-corazon/game.css',
  '/juegos/sagrado-corazon/game.js',
  '/juegos/espiritu-santo/',
  '/juegos/espiritu-santo/game.css',
  '/juegos/espiritu-santo/game.js',
  '/juegos/espiritu-santo/rpg-engine.js',
  '/juegos/espiritu-santo/rpg-challenges.js',
  '/juegos/espiritu-santo/content-world.js',
  '/juegos/espiritu-santo/content-gifts.js',
  '/juegos/espiritu-santo/content-charisms.js',
  '/adoracion/',
  '/adoracion/index.html',
  '/adoracion/33dias/',
  '/adoracion/33dias/index.html',
  '/adoracion/hora-santa/',
  '/adoracion/hora-santa/index.html',
  '/adoracion/33dias/svgs/dia-01.svg',
  '/adoracion/33dias/svgs/dia-02.svg',
  '/adoracion/33dias/svgs/dia-03.svg',
  '/adoracion/33dias/svgs/dia-04.svg',
  '/adoracion/33dias/svgs/dia-05.svg',
  '/adoracion/33dias/svgs/dia-06.svg',
  '/adoracion/33dias/svgs/dia-07.svg',
  '/adoracion/33dias/svgs/dia-08.svg',
  '/adoracion/33dias/svgs/dia-09.svg',
  '/adoracion/33dias/svgs/dia-10.svg',
  '/adoracion/33dias/svgs/dia-11.svg',
  '/adoracion/33dias/svgs/dia-12.svg',
  '/adoracion/33dias/svgs/dia-13.svg',
  '/adoracion/33dias/svgs/dia-14.svg',
  '/adoracion/33dias/svgs/dia-15.svg',
  '/adoracion/33dias/svgs/dia-16.svg',
  '/adoracion/33dias/svgs/dia-17.svg',
  '/adoracion/33dias/svgs/dia-18.svg',
  '/adoracion/33dias/svgs/dia-19.svg',
  '/adoracion/33dias/svgs/dia-20.svg',
  '/adoracion/33dias/svgs/dia-21.svg',
  '/adoracion/33dias/svgs/dia-22.svg',
  '/adoracion/33dias/svgs/dia-23.svg',
  '/adoracion/33dias/svgs/dia-24.svg',
  '/adoracion/33dias/svgs/dia-25.svg',
  '/adoracion/33dias/svgs/dia-26.svg',
  '/adoracion/33dias/svgs/dia-27.svg',
  '/adoracion/33dias/svgs/dia-28.svg',
  '/adoracion/33dias/svgs/dia-29.svg',
  '/adoracion/33dias/svgs/dia-30.svg',
  '/adoracion/33dias/svgs/dia-31.svg',
  '/adoracion/33dias/svgs/dia-32.svg',
  '/adoracion/33dias/svgs/dia-33.svg',
  '/adoracion/33dias-sangre/svgs/dia-01.svg',
  '/adoracion/33dias-sangre/svgs/dia-02.svg',
  '/adoracion/33dias-sangre/svgs/dia-03.svg',
  '/adoracion/33dias-sangre/svgs/dia-04.svg',
  '/adoracion/33dias-sangre/svgs/dia-05.svg',
  '/adoracion/33dias-sangre/svgs/dia-06.svg',
  '/adoracion/33dias-sangre/svgs/dia-07.svg',
  '/adoracion/33dias-sangre/svgs/dia-08.svg',
  '/adoracion/33dias-sangre/svgs/dia-09.svg',
  '/adoracion/33dias-sangre/svgs/dia-10.svg',
  '/adoracion/33dias-sangre/svgs/dia-11.svg',
  '/adoracion/33dias-sangre/svgs/dia-12.svg',
  '/adoracion/33dias-sangre/svgs/dia-13.svg',
  '/adoracion/33dias-sangre/svgs/dia-14.svg',
  '/adoracion/33dias-sangre/svgs/dia-15.svg',
  '/adoracion/33dias-sangre/svgs/dia-16.svg',
  '/adoracion/33dias-sangre/svgs/dia-17.svg',
  '/adoracion/33dias-sangre/svgs/dia-18.svg',
  '/adoracion/33dias-sangre/svgs/dia-19.svg',
  '/adoracion/33dias-sangre/svgs/dia-20.svg',
  '/adoracion/33dias-sangre/svgs/dia-21.svg',
  '/adoracion/33dias-sangre/svgs/dia-22.svg',
  '/adoracion/33dias-sangre/svgs/dia-23.svg',
  '/adoracion/33dias-sangre/svgs/dia-24.svg',
  '/adoracion/33dias-sangre/svgs/dia-25.svg',
  '/adoracion/33dias-sangre/svgs/dia-26.svg',
  '/adoracion/33dias-sangre/svgs/dia-27.svg',
  '/adoracion/33dias-sangre/svgs/dia-28.svg',
  '/adoracion/33dias-sangre/svgs/dia-29.svg',
  '/adoracion/33dias-sangre/svgs/dia-30.svg',
  '/adoracion/33dias-sangre/svgs/dia-31.svg',
  '/adoracion/33dias-sangre/svgs/dia-32.svg',
  '/adoracion/33dias-sangre/svgs/dia-33.svg',
  '/adoracion/33dias-familia/svgs/dia-01.svg',
  '/adoracion/33dias-familia/svgs/dia-02.svg',
  '/adoracion/33dias-familia/svgs/dia-03.svg',
  '/adoracion/33dias-familia/svgs/dia-04.svg',
  '/adoracion/33dias-familia/svgs/dia-05.svg',
  '/adoracion/33dias-familia/svgs/dia-06.svg',
  '/adoracion/33dias-familia/svgs/dia-07.svg',
  '/adoracion/33dias-familia/svgs/dia-08.svg',
  '/adoracion/33dias-familia/svgs/dia-09.svg',
  '/adoracion/33dias-familia/svgs/dia-10.svg',
  '/adoracion/33dias-familia/svgs/dia-11.svg',
  '/adoracion/33dias-familia/svgs/dia-12.svg',
  '/adoracion/33dias-familia/svgs/dia-13.svg',
  '/adoracion/33dias-familia/svgs/dia-14.svg',
  '/adoracion/33dias-familia/svgs/dia-15.svg',
  '/adoracion/33dias-familia/svgs/dia-16.svg',
  '/adoracion/33dias-familia/svgs/dia-17.svg',
  '/adoracion/33dias-familia/svgs/dia-18.svg',
  '/adoracion/33dias-familia/svgs/dia-19.svg',
  '/adoracion/33dias-familia/svgs/dia-20.svg',
  '/adoracion/33dias-familia/svgs/dia-21.svg',
  '/adoracion/33dias-familia/svgs/dia-22.svg',
  '/adoracion/33dias-familia/svgs/dia-23.svg',
  '/adoracion/33dias-familia/svgs/dia-24.svg',
  '/adoracion/33dias-familia/svgs/dia-25.svg',
  '/adoracion/33dias-familia/svgs/dia-26.svg',
  '/adoracion/33dias-familia/svgs/dia-27.svg',
  '/adoracion/33dias-familia/svgs/dia-28.svg',
  '/adoracion/33dias-familia/svgs/dia-29.svg',
  '/adoracion/33dias-familia/svgs/dia-30.svg',
  '/adoracion/33dias-familia/svgs/dia-31.svg',
  '/adoracion/33dias-familia/svgs/dia-32.svg',
  '/adoracion/33dias-familia/svgs/dia-33.svg',
  '/adoracion/33dias-misericordia/svgs/dia-01.svg',
  '/adoracion/33dias-misericordia/svgs/dia-02.svg',
  '/adoracion/33dias-misericordia/svgs/dia-03.svg',
  '/adoracion/33dias-misericordia/svgs/dia-04.svg',
  '/adoracion/33dias-misericordia/svgs/dia-05.svg',
  '/adoracion/33dias-misericordia/svgs/dia-06.svg',
  '/adoracion/33dias-misericordia/svgs/dia-07.svg',
  '/adoracion/33dias-misericordia/svgs/dia-08.svg',
  '/adoracion/33dias-misericordia/svgs/dia-09.svg',
  '/adoracion/33dias-misericordia/svgs/dia-10.svg',
  '/adoracion/33dias-misericordia/svgs/dia-11.svg',
  '/adoracion/33dias-misericordia/svgs/dia-12.svg',
  '/adoracion/33dias-misericordia/svgs/dia-13.svg',
  '/adoracion/33dias-misericordia/svgs/dia-14.svg',
  '/adoracion/33dias-misericordia/svgs/dia-15.svg',
  '/adoracion/33dias-misericordia/svgs/dia-16.svg',
  '/adoracion/33dias-misericordia/svgs/dia-17.svg',
  '/adoracion/33dias-misericordia/svgs/dia-18.svg',
  '/adoracion/33dias-misericordia/svgs/dia-19.svg',
  '/adoracion/33dias-misericordia/svgs/dia-20.svg',
  '/adoracion/33dias-misericordia/svgs/dia-21.svg',
  '/adoracion/33dias-misericordia/svgs/dia-22.svg',
  '/adoracion/33dias-misericordia/svgs/dia-23.svg',
  '/adoracion/33dias-misericordia/svgs/dia-24.svg',
  '/adoracion/33dias-misericordia/svgs/dia-25.svg',
  '/adoracion/33dias-misericordia/svgs/dia-26.svg',
  '/adoracion/33dias-misericordia/svgs/dia-27.svg',
  '/adoracion/33dias-misericordia/svgs/dia-28.svg',
  '/adoracion/33dias-misericordia/svgs/dia-29.svg',
  '/adoracion/33dias-misericordia/svgs/dia-30.svg',
  '/adoracion/33dias-misericordia/svgs/dia-31.svg',
  '/adoracion/33dias-misericordia/svgs/dia-32.svg',
  '/adoracion/33dias-misericordia/svgs/dia-33.svg',
  '/adoracion/33dias-salud/svgs/dia-01.svg',
  '/adoracion/33dias-salud/svgs/dia-02.svg',
  '/adoracion/33dias-salud/svgs/dia-03.svg',
  '/adoracion/33dias-salud/svgs/dia-04.svg',
  '/adoracion/33dias-salud/svgs/dia-05.svg',
  '/adoracion/33dias-salud/svgs/dia-06.svg',
  '/adoracion/33dias-salud/svgs/dia-07.svg',
  '/adoracion/33dias-salud/svgs/dia-08.svg',
  '/adoracion/33dias-salud/svgs/dia-09.svg',
  '/adoracion/33dias-salud/svgs/dia-10.svg',
  '/adoracion/33dias-salud/svgs/dia-11.svg',
  '/adoracion/33dias-salud/svgs/dia-12.svg',
  '/adoracion/33dias-salud/svgs/dia-13.svg',
  '/adoracion/33dias-salud/svgs/dia-14.svg',
  '/adoracion/33dias-salud/svgs/dia-15.svg',
  '/adoracion/33dias-salud/svgs/dia-16.svg',
  '/adoracion/33dias-salud/svgs/dia-17.svg',
  '/adoracion/33dias-salud/svgs/dia-18.svg',
  '/adoracion/33dias-salud/svgs/dia-19.svg',
  '/adoracion/33dias-salud/svgs/dia-20.svg',
  '/adoracion/33dias-salud/svgs/dia-21.svg',
  '/adoracion/33dias-salud/svgs/dia-22.svg',
  '/adoracion/33dias-salud/svgs/dia-23.svg',
  '/adoracion/33dias-salud/svgs/dia-24.svg',
  '/adoracion/33dias-salud/svgs/dia-25.svg',
  '/adoracion/33dias-salud/svgs/dia-26.svg',
  '/adoracion/33dias-salud/svgs/dia-27.svg',
  '/adoracion/33dias-salud/svgs/dia-28.svg',
  '/adoracion/33dias-salud/svgs/dia-29.svg',
  '/adoracion/33dias-salud/svgs/dia-30.svg',
  '/adoracion/33dias-salud/svgs/dia-31.svg',
  '/adoracion/33dias-salud/svgs/dia-32.svg',
  '/adoracion/33dias-salud/svgs/dia-33.svg',
  '/adoracion/33dias-conversion/svgs/dia-01.svg',
  '/adoracion/33dias-conversion/svgs/dia-02.svg',
  '/adoracion/33dias-conversion/svgs/dia-03.svg',
  '/adoracion/33dias-conversion/svgs/dia-04.svg',
  '/adoracion/33dias-conversion/svgs/dia-05.svg',
  '/adoracion/33dias-conversion/svgs/dia-06.svg',
  '/adoracion/33dias-conversion/svgs/dia-07.svg',
  '/adoracion/33dias-conversion/svgs/dia-08.svg',
  '/adoracion/33dias-conversion/svgs/dia-09.svg',
  '/adoracion/33dias-conversion/svgs/dia-10.svg',
  '/adoracion/33dias-conversion/svgs/dia-11.svg',
  '/adoracion/33dias-conversion/svgs/dia-12.svg',
  '/adoracion/33dias-conversion/svgs/dia-13.svg',
  '/adoracion/33dias-conversion/svgs/dia-14.svg',
  '/adoracion/33dias-conversion/svgs/dia-15.svg',
  '/adoracion/33dias-conversion/svgs/dia-16.svg',
  '/adoracion/33dias-conversion/svgs/dia-17.svg',
  '/adoracion/33dias-conversion/svgs/dia-18.svg',
  '/adoracion/33dias-conversion/svgs/dia-19.svg',
  '/adoracion/33dias-conversion/svgs/dia-20.svg',
  '/adoracion/33dias-conversion/svgs/dia-21.svg',
  '/adoracion/33dias-conversion/svgs/dia-22.svg',
  '/adoracion/33dias-conversion/svgs/dia-23.svg',
  '/adoracion/33dias-conversion/svgs/dia-24.svg',
  '/adoracion/33dias-conversion/svgs/dia-25.svg',
  '/adoracion/33dias-conversion/svgs/dia-26.svg',
  '/adoracion/33dias-conversion/svgs/dia-27.svg',
  '/adoracion/33dias-conversion/svgs/dia-28.svg',
  '/adoracion/33dias-conversion/svgs/dia-29.svg',
  '/adoracion/33dias-conversion/svgs/dia-30.svg',
  '/adoracion/33dias-conversion/svgs/dia-31.svg',
  '/adoracion/33dias-conversion/svgs/dia-32.svg',
  '/adoracion/33dias-conversion/svgs/dia-33.svg',
  '/adoracion/33dias-enemigos/svgs/dia-01.svg',
  '/adoracion/33dias-enemigos/svgs/dia-02.svg',
  '/adoracion/33dias-enemigos/svgs/dia-03.svg',
  '/adoracion/33dias-enemigos/svgs/dia-04.svg',
  '/adoracion/33dias-enemigos/svgs/dia-05.svg',
  '/adoracion/33dias-enemigos/svgs/dia-06.svg',
  '/adoracion/33dias-enemigos/svgs/dia-07.svg',
  '/adoracion/33dias-enemigos/svgs/dia-08.svg',
  '/adoracion/33dias-enemigos/svgs/dia-09.svg',
  '/adoracion/33dias-enemigos/svgs/dia-10.svg',
  '/adoracion/33dias-enemigos/svgs/dia-11.svg',
  '/adoracion/33dias-enemigos/svgs/dia-12.svg',
  '/adoracion/33dias-enemigos/svgs/dia-13.svg',
  '/adoracion/33dias-enemigos/svgs/dia-14.svg',
  '/adoracion/33dias-enemigos/svgs/dia-15.svg',
  '/adoracion/33dias-enemigos/svgs/dia-16.svg',
  '/adoracion/33dias-enemigos/svgs/dia-17.svg',
  '/adoracion/33dias-enemigos/svgs/dia-18.svg',
  '/adoracion/33dias-enemigos/svgs/dia-19.svg',
  '/adoracion/33dias-enemigos/svgs/dia-20.svg',
  '/adoracion/33dias-enemigos/svgs/dia-21.svg',
  '/adoracion/33dias-enemigos/svgs/dia-22.svg',
  '/adoracion/33dias-enemigos/svgs/dia-23.svg',
  '/adoracion/33dias-enemigos/svgs/dia-24.svg',
  '/adoracion/33dias-enemigos/svgs/dia-25.svg',
  '/adoracion/33dias-enemigos/svgs/dia-26.svg',
  '/adoracion/33dias-enemigos/svgs/dia-27.svg',
  '/adoracion/33dias-enemigos/svgs/dia-28.svg',
  '/adoracion/33dias-enemigos/svgs/dia-29.svg',
  '/adoracion/33dias-enemigos/svgs/dia-30.svg',
  '/adoracion/33dias-enemigos/svgs/dia-31.svg',
  '/adoracion/33dias-enemigos/svgs/dia-32.svg',
  '/adoracion/33dias-enemigos/svgs/dia-33.svg',
  ...OFFLINE_ADORATION_DAYS,
  '/difuntos/',
  '/difuntos/index.html',
  '/historias/',
  '/historias/index.html',
  '/matrimonio/',
  '/matrimonio/index.html',
  '/maria/',
  '/maria/index.html',
  '/magnificat/',
  '/magnificat/index.html',
  '/pasion/',
  '/pasion/index.html',
  '/mil-avemarias/',
  '/mil-avemarias/index.html',
  '/medalla-milagrosa/',
  '/medalla-milagrosa/index.html',
  '/medalla-san-benito/',
  '/medalla-san-benito/index.html',
  '/oraciones-proteccion/',
  '/oraciones-proteccion/index.html',
  '/rosario-san-jose/',
  '/rosario-san-jose/index.html',
  '/cuaresma-san-miguel/',
  '/cuaresma-san-miguel/index.html',
  '/novena-sagrado-corazon/',
  '/novena-sagrado-corazon/index.html',
  '/novena-navidad/',
  '/novena-navidad/index.html',
  '/oraciones/',
  '/oraciones/index.html',
  '/rosario/',
  '/rosario/index.html',
  '/salmos-diarios/',
  '/salmos-diarios/index.html',
  '/salmo-51/',
  '/salmo-51/index.html',
  '/sabiduria/',
  '/sabiduria/index.html',
  '/talentos/',
  '/talentos/index.html',
  '/quien-soy/',
  '/quien-soy/index.html',
  '/ezequiel-16/',
  '/ezequiel-16/index.html',
  '/vuelvo-al-padre/',
  '/vuelvo-al-padre/index.html',
  '/data/saneduardo.json',
  '/data/sanfranciscodesales.json',
  '/data/sangustavo.json',
  '/intercesor/',
  '/intercesor/index.html',
  '/misericordia/',
  '/misericordia/index.html',
  '/salud/',
  '/salud/index.html',
  '/desierto/',
  '/desierto/index.html',
  '/ninos/',
  '/ninos/index.html',
  '/jovenes/',
  '/jovenes/index.html',
  '/jovenes/33dias/',
  '/jovenes/33dias/index.html',
  '/jovenes/33dias/recorrido.json',
  '/jovenes/33dias/soledad.json',
  '/jovenes/33dias/futuro.json',
  '/jovenes/33dias/volver.json',
  '/jovenes/33dias/servir.json',
  '/emergencias/',
  '/emergencias/index.html',
  '/insiste-y-liberate/',
  '/insiste-y-liberate/index.html',
  '/nomascastigo/',
  '/nomascastigo/index.html',
  '/tentaciones/',
  '/tentaciones/index.html',
  '/viacrucis/',
  '/viacrucis/index.html',
  '/assets/images/ninos.svg',
  '/assets/images/ninos-angel.svg',
  '/assets/images/sanmartin.svg',
  '/assets/js/tts-wake-lock.js',
  '/assets/js/ninos.js',
  '/data/ninos-cuentos.json',
  '/assets/images/sanjudas-simbolo.svg',
  '/assets/images/guadalupe-simbolo.svg',
  '/assets/images/schoenstatt-simbolo.svg',
  '/assets/images/lourdes-simbolo.svg',
  '/assets/images/social-home.png',
  '/assets/images/social-desierto.png',
  '/assets/images/social-enemigos.png',
  '/assets/images/social-espiritu.png',
  '/assets/images/gloria-suprema-hero.svg',
  '/espiritu/',
  '/espiritu/index.html',
  '/assets/images/espiritu.svg',
  '/data/espiritu.json',
  '/diospadre/',
  '/diospadre/index.html',
  '/diablo/',
  '/diablo/index.html',
  '/renacer-en-cristo/',
  '/renacer-en-cristo/index.html',
  '/dopamina/',
  '/dopamina/index.html',
  '/control-y-confianza/',
  '/control-y-confianza/index.html',
  '/gloria-suprema/',
  '/gloria-suprema/index.html',
  '/assets/images/diospadre.svg',
  '/data/diospadre.json',
  '/data/diospadre-deep.json',
  '/enemigos/',
  '/enemigos/index.html',
  '/meses/',
  '/meses/index.html',
  '/data/meses/enero.json',
  '/data/meses/febrero.json',
  '/data/meses/marzo.json',
  '/data/meses/abril.json',
  '/data/meses/mayo.json',
  '/data/meses/junio.json',
  '/data/meses/julio.json',
  '/data/meses/agosto.json',
  '/data/meses/septiembre.json',
  '/data/meses/octubre.json',
  '/data/meses/noviembre.json',
  '/data/meses/diciembre.json',
  '/musica/',
  '/musica/index.html',
  '/reconciliacion/',
  '/reconciliacion/index.html',
  '/assets/css/games-promo.css',
  '/assets/images/misericordia-hero.svg',
  '/assets/images/reconciliacion-hero.svg',
  '/assets/images/enemigos-misericordia.svg',
  '/assets/images/enemigos-perdon.svg',
  '/assets/images/enemigos-conversion.svg',
  '/assets/images/private-search/dreams.svg',
  '/assets/images/private-search/barbara.svg',
  '/assets/images/private-search/fabiola.svg',
  '/assets/images/private-search/brandon.svg',
  '/assets/images/private-search/katherine.svg',
  '/assets/images/private-search/clarissa.svg',
  '/assets/images/private-search/ian.svg',
  '/assets/images/misericordia.svg',
  '/assets/images/inmaculadocorazon.svg',
  '/assets/images/sagradocorazon.svg',
  '/assets/images/providencia.svg',
  '/assets/images/guadalupe.svg',
  '/assets/images/fatima.svg',
  '/assets/images/padrepio.svg',
  '/assets/images/sanjose.svg',
  '/assets/images/sanjudas.svg',
  '/assets/images/juanpablo.svg',
  '/assets/images/sanjuanbosco.svg',
  '/assets/images/sanantonio.svg',
  '/assets/images/teresacalcuta.svg',
  '/assets/images/sanmiguel.svg',
  '/assets/images/sangabriel.svg',
  '/assets/images/sanrafael.svg',
  '/assets/images/angelguarda.svg',
  '/assets/images/divinaprovidencia.svg',
  '/assets/images/santarita.svg',
  '/assets/images/sanfelipeneri.svg',
  '/assets/images/schoenstatt.svg',
  '/assets/images/santadymphna.svg',
  '/assets/images/santasofia.svg',
  '/assets/images/santateresita.svg',
  '/assets/images/sanvicente.svg',
  '/assets/images/santafabiola.svg',
  '/assets/images/sanjuanapostol.svg',
  '/assets/images/santacatalina.svg',
  '/assets/images/santaclara.svg',
  '/assets/images/santabarbara.svg',
  '/assets/images/sanbrendan.svg',
  '/assets/images/sanguillermo.svg',
  '/assets/images/sanguillermogellone.svg',
  '/assets/images/sanguillermoaquitania.svg',
  '/assets/images/sancarlos.svg',
  '/assets/images/santacelina.svg',
  '/assets/images/sanagustin.svg',
  '/assets/images/sancristobal.svg',
  '/assets/images/sanexpedito.svg',
  '/assets/images/sanfrancisco.svg',
  '/assets/images/sanlorenzo.svg',
  '/assets/images/sannicolas.svg',
  '/assets/images/santaines.svg',
  '/assets/images/santalucia.svg',
  '/assets/images/santamonica.svg',
  '/assets/images/perpetuosocorro.svg',
  '/assets/images/mariaauxiliadora.svg',
  '/assets/images/santarosa.svg',
  '/assets/images/santaalejandra.svg',
  '/assets/images/santaroxana.svg',
  '/assets/images/santagwendolina.svg',
  '/assets/images/sanmaximiliano.svg',
  '/assets/images/santaangeladefoligno.svg',
  '/assets/images/santacoleta.svg',
  '/assets/images/santanoemi.svg',
  '/assets/images/sanperegrino.svg',
  '/assets/images/sancamilo.svg',
  '/assets/images/sanblas.svg',
  '/assets/images/sancharbel.svg',
  '/assets/images/santaana.svg',
  '/assets/images/sanjuandedios.svg',
  '/assets/images/santaapolonia.svg',
  '/assets/images/santagema.svg',
  '/assets/images/sangerardo.svg',
  '/assets/images/santagianna.svg',
  '/assets/images/sandavidgales.svg',
  '/assets/images/reydavid.svg',
  '/assets/images/santaemma.svg',
  '/assets/images/sanismael.svg',
  '/assets/images/santadelia.svg',
  '/assets/images/sanjorge.svg',
  '/assets/images/santaisabel.svg',
  '/assets/images/sandaniel.svg',
  '/assets/images/santaelena.svg',
  '/assets/images/sanjuandiego.svg',
  '/assets/images/sanalejandro.svg',
  '/assets/images/sanoliverplunkett.svg',
  '/assets/images/santasilvia.svg',
  '/assets/images/santaleticia.svg',
  '/assets/images/sanpedro.svg',
  '/assets/images/sanfranciscojavier.svg',
  '/assets/images/sancarloslwanga.svg',
  '/assets/images/sanbonifacio.svg',
  '/assets/images/sanefren.svg',
  '/assets/images/sanbarnabes.svg',
  '/assets/images/sanluisgonzaga.svg',
  '/assets/images/santomamoro.svg',
  '/assets/images/sanjuanbautista.svg',
  '/assets/images/sanireneolyon.svg',
  '/assets/images/santomasapostol.svg',
  '/assets/images/santotomasdeaquino.svg',
  '/assets/images/sancarlosacutis.svg',
  '/assets/images/cristorey.svg',
  '/assets/images/sanbenito.svg',
  '/assets/images/nuestrasenoracarmen.svg',
  '/assets/images/divinonino.svg',
  '/assets/images/lourdes.svg',
  '/assets/images/santamariagoretti.svg',
  '/assets/images/preciosisimasangre.svg',
  '/assets/images/cabrini.svg',
  '/desierto/33dias/',
  '/desierto/33dias/index.html',
  '/assets/images/desierto-33-hero.svg',
  '/assets/images/bella-virtud-hero.svg',
  '/assets/images/control-y-confianza-hero.svg',
  '/assets/images/diablo-hero.svg',
  '/assets/images/dopamina-hero.svg',
  '/assets/images/talentos-hero.svg',
  '/assets/images/quien-soy-hero.svg',
  '/assets/images/ezequiel-16-hero.svg',
  '/assets/images/emergencias-hero.svg',
  '/assets/images/insiste-y-liberate-hero.svg',
  '/assets/images/maria-hero.svg',
  '/assets/images/magnificat-hero.svg',
  '/assets/images/pasion-hero.svg',
  '/assets/images/mil-avemarias-hero.svg',
  '/assets/images/medalla-milagrosa-hero.svg',
  '/assets/images/medalla-san-benito-hero.svg',
  '/assets/images/oraciones-proteccion-hero.svg',
  '/assets/images/rosario-san-jose-hero.svg',
  '/assets/images/meses-hero.svg',
  '/assets/images/musica-hero.svg',
  '/assets/images/nomascastigo-hero.svg',
  '/assets/images/novena-sagrado-corazon-hero.svg',
  '/assets/images/novena-navidad-hero.svg',
  '/assets/images/oraciones-hero.svg',
  '/assets/images/renacer-en-cristo-hero.svg',
  '/assets/images/rosario-hero.svg',
  '/assets/images/salmos-diarios-hero.svg',
  '/assets/images/salmo-51-hero.svg',
  '/assets/images/tentaciones-hero.svg',
  '/assets/images/viacrucis-hero.svg',
  '/assets/images/vuelvo-al-padre-hero.svg',
  '/desierto/33dias/svgs/silencio.svg',
  '/desierto/33dias/svgs/palabra.svg',
  '/desierto/33dias/svgs/oracion.svg',
  '/desierto/33dias/svgs/vida.svg',
  '/desierto/33dias/svgs/fruto.svg',
  '/data/misericordia.json',
  '/data/inmaculadocorazon.json',
  '/data/sagradocorazon.json',
  '/data/providencia.json',
  '/data/guadalupe.json',
  '/data/fatima.json',
  '/data/padrepio.json',
  '/data/sanjose.json',
  '/data/sanjudas.json',
  '/data/juanpablo.json',
  '/data/sanjuanbosco.json',
  '/data/sanantonio.json',
  '/data/teresacalcuta.json',
  '/data/sanmiguel.json',
  '/data/sangabriel.json',
  '/data/sanrafael.json',
  '/data/angelguarda.json',
  '/data/divinaprovidencia.json',
  '/data/santarita.json',
  '/data/sanfelipeneri.json',
  '/data/schoenstatt.json',
  '/data/santadymphna.json',
  '/data/santasofia.json',
  '/data/santateresita.json',
  '/data/sanvicente.json',
  '/data/santafabiola.json',
  '/data/sanjuanapostol.json',
  '/data/santacatalina.json',
  '/data/santaclara.json',
  '/data/santabarbara.json',
  '/data/sanbrendan.json',
  '/data/sanguillermo.json',
  '/data/sanguillermogellone.json',
  '/data/sanguillermoaquitania.json',
  '/data/sancarlos.json',
  '/data/santacelina.json',
  '/data/sanagustin.json',
  '/data/sancristobal.json',
  '/data/sanexpedito.json',
  '/data/sanfrancisco.json',
  '/data/sanlorenzo.json',
  '/data/sannicolas.json',
  '/data/santaines.json',
  '/data/santalucia.json',
  '/data/santamonica.json',
  '/data/perpetuosocorro.json',
  '/data/mariaauxiliadora.json',
  '/data/santarosa.json',
  '/data/santaalejandra.json',
  '/data/santaroxana.json',
  '/data/santagwendolina.json',
  '/data/sanmaximiliano.json',
  '/data/santaangeladefoligno.json',
  '/data/santacoleta.json',
  '/data/santanoemi.json',
  '/data/sanperegrino.json',
  '/data/sancamilo.json',
  '/data/sanblas.json',
  '/data/sancharbel.json',
  '/data/santaana.json',
  '/data/sanjuandedios.json',
  '/data/santaapolonia.json',
  '/data/santagema.json',
  '/data/sangerardo.json',
  '/data/santagianna.json',
  '/data/sandavidgales.json',
  '/data/reydavid.json',
  '/data/santaemma.json',
  '/data/sanismael.json',
  '/data/santadelia.json',
  '/data/sanjorge.json',
  '/data/santaisabel.json',
  '/data/sandaniel.json',
  '/data/santaelena.json',
  '/data/sanjuandiego.json',
  '/data/sanalejandro.json',
  '/data/sanoliverplunkett.json',
  '/data/santasilvia.json',
  '/data/santaleticia.json',
  '/data/sanpedro.json',
  '/data/sanfranciscojavier.json',
  '/data/sancarloslwanga.json',
  '/data/sanbonifacio.json',
  '/data/sanefren.json',
  '/data/sanbarnabes.json',
  '/data/sanluisgonzaga.json',
  '/data/santomamoro.json',
  '/data/sanjuanbautista.json',
  '/data/sanireneolyon.json',
  '/data/santomasapostol.json',
  '/data/santotomasdeaquino.json',
  '/data/sancarlosacutis.json',
  '/data/cristorey.json',
  '/data/sanmartindelporres.json',
  '/data/sanmartin.json',
  '/data/sanbenito.json',
  '/data/nuestrasenoracarmen.json',
  '/data/divinonino.json',
  '/data/lourdes.json',
  '/data/santamariagoretti.json',
  '/data/preciosisimasangre.json',
  '/data/cabrini.json',
];

// ── INSTALL: pre-cache only the essentials ─────────
// The install waits only for the small essential list, so an update lands
// fast and the app opens at once. Everything else arrives later, in the
// background (see ACTIVATE).
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(PRECACHE_ESSENTIAL_URLS.map(url => {
        const isDocument = url === '/' || url.endsWith('/') || url.endsWith('.html');
        const shouldRefresh = CRITICAL_CORE_URLS.has(url) || isDocument;
        return shouldRefresh ? new Request(url, { cache: 'reload' }) : url;
      })))
      .then(() => self.skipWaiting())
  );
});

// ── BACKGROUND FILL: cache the secondary list after activation ──
// The fill is deliberately polite with the visitor's connection, so it
// never competes with the pages being opened: it waits a while after
// activation before starting, advances in small batches with a pause
// between batches, and skips itself entirely on slow or data-saving
// connections. It never blocks the install, the activation or the first
// page open. If a batch fails on the network, the fill stops instead of
// insisting and retries on a future activation; whatever is already
// cached stays available offline in the meantime.
const SECONDARY_FILL_INITIAL_DELAY_MS = 30000;
const SECONDARY_FILL_BATCH_SIZE = 3;
const SECONDARY_FILL_BATCH_PAUSE_MS = 5000;

function connectionAllowsBackgroundFill() {
  const connection = (typeof navigator !== 'undefined' && navigator.connection) || null;
  if (!connection) return true;
  if (connection.saveData) return false;
  const slowTypes = ['slow-2g', '2g', '3g'];
  return !slowTypes.includes(connection.effectiveType);
}

let secondaryFillStarted = false;
function fillSecondaryCache() {
  if (secondaryFillStarted) return;
  if (!connectionAllowsBackgroundFill()) return;
  secondaryFillStarted = true;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  caches.open(CACHE).then(async cache => {
    await wait(SECONDARY_FILL_INITIAL_DELAY_MS);
    const urls = PRECACHE_SECONDARY_URLS;
    for (let i = 0; i < urls.length; i += SECONDARY_FILL_BATCH_SIZE) {
      const batch = urls.slice(i, i + SECONDARY_FILL_BATCH_SIZE);
      await Promise.all(batch.map(async url => {
        const existing = await cache.match(url);
        if (!existing) await cache.add(url);
      }));
      if (i + SECONDARY_FILL_BATCH_SIZE < urls.length) {
        await wait(SECONDARY_FILL_BATCH_PAUSE_MS);
      }
    }
  }).catch(() => { secondaryFillStarted = false; });
}

// ── ACTIVATE: remove old caches ───────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
  // Background fill of the secondary list: deliberately NOT part of the
  // waitUntil above, so activation and the first open never wait for it.
  fillSecondaryCache();
});

// ── FETCH: short network race for pages and core assets ─
// A fresh answer that arrives within the timeout is served and cached, so
// a publish still shows on the first open when the connection is good. If
// the network is slower than the timeout, or fails, the cached copy is
// served instead of making the visitor wait, and the network request
// keeps running in the background to update the cache for the next open.
// With no cached copy, the network answer is awaited however long it
// takes. Images and fonts stay cache-first; the rest is stale-while-
// revalidate or network-first as before.
const NETWORK_RACE_TIMEOUT_MS = 2500;

function networkFirstWithTimeout(request) {
  return caches.open(CACHE).then(cache => {
    const networkFetch = fetch(request, { cache: 'no-store' }).then(response => {
      if (response && response.status === 200) {
        cache.put(request, response.clone());
      }
      return response;
    });
    // The cached copy may answer first; keep a later background network
    // failure from surfacing as an unhandled rejection.
    networkFetch.catch(() => {});
    const timeout = new Promise((resolve, reject) => {
      setTimeout(() => reject(new Error('network slower than the race timeout')), NETWORK_RACE_TIMEOUT_MS);
    });
    return Promise.race([networkFetch, timeout]).catch(() =>
      cache.match(request, { ignoreSearch: true }).then(cached => cached || networkFetch)
    );
  });
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isCriticalCore = CRITICAL_CORE_URLS.has(url.pathname);
  const isCore = /\.(html|js|css)$/.test(url.pathname) || url.pathname === '/' || url.pathname.endsWith('/');
  const isJson = /\.json$/.test(url.pathname);
  const isStatic = /\.(svg|png|ico|webp|woff2?)$/.test(url.pathname);

  if (event.request.mode === 'navigate') {
    // Pages race the network against a short timeout: fresh on the first
    // open with a good connection, instant from the cached copy with a
    // slow one, and the cached copy is the offline fallback.
    event.respondWith(networkFirstWithTimeout(event.request));
    return;
  }

  if (isCriticalCore) {
    // The same short race for the critical UI assets. Deploys still
    // reflect quickly (the cache version forces renewal on every
    // publish) without blocking the page on a slow network.
    event.respondWith(networkFirstWithTimeout(event.request));
    return;
  }

  if (isCore || isJson) {
    // Stale-while-revalidate: return cache immediately, update in background
    event.respondWith(
      caches.open(CACHE).then(cache =>
        cache.match(event.request, { ignoreSearch: event.request.mode === 'navigate' }).then(cached => {
          const networkFetch = fetch(event.request).then(response => {
            if (response && response.status === 200) {
              cache.put(event.request, response.clone());
            }
            return response;
          }).catch(() => null);

          return cached || networkFetch;
        })
      )
    );
  } else if (isStatic) {
    // Cache-first for images/fonts: serve from cache, fetch if missing
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(response => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE).then(cache => cache.put(event.request, clone));
          }
          return response;
        }).catch(() => {
          if (event.request.mode === 'navigate') return caches.match('/');
        });
      })
    );
  } else {
    // Everything else: network-first
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
  }
});

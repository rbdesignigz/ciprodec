/* CIPRODEC – configuración del sitio.
   1) Pegá acá la configuración web de Firebase (Consola Firebase > Configuración del proyecto > Tus apps > Web).
      Mientras quede en null, la web funciona igual leyendo los archivos de la carpeta data/ (solo lectura).
   2) superadmin: el email del administrador principal. Tiene que ser el MISMO que figura en firestore.rules.
      Este usuario siempre puede entrar al panel y dar de alta a los demás. */
window.CIPRODEC_CONFIG = {
  firebase: {
    apiKey: "AIzaSyCKi2qRinJKDhMS2TbiMjhcJA9_81b10qc",
    authDomain: "ciprodec-c.firebaseapp.com",
    projectId: "ciprodec-c",
    storageBucket: "ciprodec-c.firebasestorage.app",
    messagingSenderId: "10308836558",
    appId: "1:10308836558:web:674564a753195c087b849f",
    measurementId: "G-L6ZDQG9LZC"
  },
  superadmin: ["gerenciaciprodec@gmail.com", "pablo.da.ber@gmail.com"],
  whatsapp: "595986573190",
  /* Correo donde llegan las observaciones de los clientes sobre el modelo 3D (además de quedar en la base). */
  avisosEmail: "ciprodecpy@gmail.com",
  /* CIPRODEC Radio: direcciones del stream (RadioBOSS emite a server.streamcasthd.com:8856, MP3 128k).
     Se prueban en orden hasta que una suene. Vacío = usa el reproductor oficial de streamcasthd. */
  radioStream: ["https://server.streamcasthd.com:8856/stream", "https://server.streamcasthd.com:8856/;"],
  radioPanel: 8856,
  /* Música regional en la página de la radio: pegar el link de una lista de reproducción de YouTube
     (https://www.youtube.com/playlist?list=...) o de un video. Vacío = no se muestra el recuadro. */
  youtubeLista: "https://www.youtube.com/playlist?list=PLOlgfcX6S8ks"
};
/* Barra de acceso "Si sos cliente / Si sos constructor, ingresá acá" en todas las páginas (src/accesos.js). */
(function () {
  var cs = document.currentScript; if (!cs || !cs.src) return;
  var s = document.createElement('script'); s.src = cs.src.replace(/config\.js(\?.*)?$/, 'accesos.js'); s.defer = true;
  document.head.appendChild(s);
})();

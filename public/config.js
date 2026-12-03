/*
 * Configuração do Elo Solidário.
 *
 * Publicando no Firebase Hosting (o caminho do README), você NÃO precisa
 * mexer em nada aqui: o app pega a configuração do seu projeto sozinho.
 *
 * Publicando em outro lugar (GitHub Pages, Netlify...), copie o objeto
 * firebaseConfig do console do Firebase (Configurações do projeto > Seus apps)
 * e cole os valores abaixo.
 */
window.ELO_CONFIG = {
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  },

  // Mostra os 8 itens de exemplo na vitrine (servem para testar a reserva e o código).
  // Troque para false quando o app tiver doações de verdade.
  mostrarExemplos: true,

  // Só para desenvolvimento: usa os emuladores locais do Firebase (firebase emulators:start).
  usarEmulador: false
};

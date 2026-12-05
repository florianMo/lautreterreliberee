// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  modules: ['@nuxtjs/tailwindcss'],
  css: ['~/assets/css/frankie.css', '~/assets/css/style.scss', '~/assets/css/contenu.scss'],

  // Valeurs surchargées en production par NUXT_STRAPI_URL et NUXT_STRAPI_TOKEN (jamais exposées au navigateur).
  runtimeConfig: {
    strapiUrl: 'http://127.0.0.1:1337',
    strapiToken: '',
    public: { siteUrl: 'https://lautreterreliberee.fr' },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      meta: [
        { name: 'msapplication-TileColor', content: '#da532c' },
        { name: 'theme-color', content: '#ffffff' },
      ],
      link: [
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/favicons/apple-touch-icon.png' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicons/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicons/favicon-16x16.png' },
        { rel: 'manifest', href: '/favicons/site.webmanifest' },
        { rel: 'mask-icon', href: '/favicons/safari-pinned-tab.svg', color: '#5bbad5' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@100;200;300;400;500;600;700;800;900&display=swap',
        },
      ],
      // Mesure d'audience, comme sur le site actuel
      script: [
        { src: 'https://www.googletagmanager.com/gtag/js?id=G-TE2G0SWJP7', async: true },
        {
          innerHTML:
            'window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag("js", new Date()); gtag("config", "G-TE2G0SWJP7");',
        },
        { src: 'https://plausible.io/js/script.js', defer: true, 'data-domain': 'lautreterreliberee.fr' },
      ],
    },
  },
})

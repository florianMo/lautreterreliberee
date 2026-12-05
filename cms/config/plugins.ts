import type { Core } from '@strapi/strapi';

const allowedMediaTypes = [
  'image/*',
  'video/*',
  'audio/*',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.*',
  'text/plain',
  'text/csv',
];

const deniedTypes = [
  'image/svg+xml',
  'application/vnd.microsoft.portable-executable',
  'application/x-msdownload',
  'application/x-msdos-program',
  'application/x-executable',
  'application/x-dosexec',
  'application/x-sh',
  'text/x-shellscript',
  'application/x-mach-binary',
];

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => ({
  'users-permissions': {
    config: {
      jwtManagement: 'refresh',
      sessions: {
        httpOnly: true,
      },
    },
  },
  // Envoi de courriels (mot de passe oublié, invitations des éditeurs) par un serveur SMTP.
  // Actif seulement si SMTP_HOST est défini dans .env ; sinon Strapi garde son fournisseur par défaut (qui ne peut pas envoyer).
  ...(env('SMTP_HOST')
    ? {
        email: {
          config: {
            provider: 'nodemailer',
            providerOptions: {
              host: env('SMTP_HOST'),
              port: env.int('SMTP_PORT', 587),
              // true pour le port 465 (SSL/TLS) ; false pour 587 (STARTTLS, négocié automatiquement)
              secure: env.bool('SMTP_SECURE', false),
              auth: { user: env('SMTP_USERNAME'), pass: env('SMTP_PASSWORD') },
            },
            settings: {
              defaultFrom: env('EMAIL_FROM', env('SMTP_USERNAME')),
              defaultReplyTo: env('EMAIL_REPLY_TO', env('EMAIL_FROM', env('SMTP_USERNAME'))),
            },
          },
        },
      }
    : {}),
  // Éditeur de texte riche (TipTap, licence MIT). Le préréglage « association » est celui utilisé par les schémas.
  'tiptap-editor': {
    config: {
      theme: {
        // Aperçu de la règle d'affichage du site : des images redimensionnées placées à la suite forment une grille de 2 colonnes.
        css: `
          .ProseMirror { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 1rem; }
          .ProseMirror > * { grid-column: 1 / -1; }
          .ProseMirror > .node-image:has(img[style*=" width: "]):has(+ .node-image),
          .ProseMirror > .node-image:has(img[style*=" width: "]) + .node-image:has(img[style*=" width: "]) { grid-column: auto; }
        `,
      },
      presets: {
        association: {
          bold: true,
          italic: true,
          heading: { levels: [2, 3] },
          bulletList: true,
          orderedList: true,
          hardBreak: true,
          blockquote: true,
          link: { HTMLAttributes: { rel: 'noopener noreferrer' } },
          mediaLibrary: { resize: { enabled: true } },
        },
      },
    },
  },
  upload: {
    config: {
      security: {
        allowedTypes: allowedMediaTypes,
        deniedTypes,
      },
    },
  },
});

export default config;

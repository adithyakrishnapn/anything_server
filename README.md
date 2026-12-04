# Anything Ventures content API

Express 4 and Mongoose API for the Next.js website. MongoDB stores content and users; the API serves public blog, case-study, client, category, redirect, and contact-submission data, plus protected admin mutations.

## Setup

Requirements: Node.js 20.9+, npm, and MongoDB.

1. Copy `.env.example` to `.env` and set `DB_URL`, two different random JWT secrets, and `CORS_ORIGIN` to the website origin.
2. Install dependencies and provision the first administrator:

   ```sh
   npm install
   npm run create-admin
   ```

   Set `BOOTSTRAP_ADMIN_EMAIL` and a unique password of at least 12 characters in the local environment first. The command refuses to proceed if an admin already exists; remove the bootstrap password from the deployment environment after initial setup.
3. Optionally add starter content:

   ```sh
   npm run seed
   ```

   Starter posts and the case-study template are drafts and will not be public until reviewed and published.
4. Start the API:

   ```sh
   npm run dev
   ```

The API listens on port 4000 by default. `npm start` runs the production server.

## Data collections

Mongoose models define the document schemas; MongoDB does not require a separate SQL migration. The `seed` script is idempotent and inserts categories, three draft blog posts, and one unpublished case-study template.

| Model | Purpose |
| --- | --- |
| `Blog` | Blog content, SEO fields, FAQs, scheduling and redirects |
| `CaseStudy` | Client-approved case studies and verified results |
| `Client` | Client logo and public listing information |
| `Category` | Blog categories |
| `Redirect` | Old-slug and manually managed redirects |
| `SiteSettings` | Site defaults and contact/analytics settings |
| `Lead` | Contact form submissions |
| `User` | Admin, editor, and non-privileged user accounts |
| `Media` | Uploaded asset metadata |

## Security and operations

- Admin and editor APIs require a valid authenticated session. Mutations use an origin/custom-header CSRF check; login is rate-limited.
- Admins manage clients, settings, users, and redirects. Editors manage blogs, case studies, categories, and media.
- Public contact details, social links, default metadata, GA4, and Search Console settings are read by the website from the public settings endpoint and revalidated every 60 seconds.
- Public registration cannot create admin accounts. Use the bootstrap command once, then add accounts from the admin panel.
- Contact submissions are validated server-side, rate-limited, and include a honeypot field.
- Contact notification and admin lead follow-up emails are sent by the API through EmailJS. Set `EMAILJS_PUBLIC_KEY`, `EMAILJS_SERVICE_ID`, and `EMAILJS_TEMPLATE_ID` in the backend environment; `EMAILJS_PRIVATE_KEY` is optional but recommended. Enable non-browser API requests in EmailJS account security, and configure the recipient in the template's **To Email** field. A lead is retained if its notification email fails.
- Blog and case-study content is rendered as Markdown with raw HTML disabled on the frontend.
- Redis is optional. Configure the GCS variables to enable image uploads; the bucket must be configured for public reads for assets used on public pages.
- Scheduled blog and case-study publication is checked by the server scheduler. Keep the API process running for scheduled transitions.

## Environment variables

See `.env.example`. Required values are `DB_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `CORS_ORIGIN`. Use different, randomly generated secrets in production. Never commit `.env` or service-account credentials. GCS, Redis, and revalidation-related values are optional integrations.

## Checks

```sh
npm test
```

The project currently has no automated backend test cases; `node --test` reports zero tests. Run API integration checks against a non-production database before release.

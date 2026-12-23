# allinone

**A curated collection of developer tools, GitHub repositories, and articles in English and Spanish.**

[Browse the collection](https://allinone-quijadadev.vercel.app) · [Run locally](#run-locally) · [Host your own collection](#host-your-own-collection)

I built allinone to keep track of the resources I discover while building software. Anyone can browse the collection and save favorites without an account. A single owner manages what gets published.

## Explore the collection

- Search by keyword, filter by category, and sort by date or title.
- Switch between a visual grid and a compact list.
- Read descriptions in English or Spanish and choose a light or dark theme.
- Save favorites in your browser. They stay on that device and browser profile.

## From URL to published card

When the owner pastes a URL, allinone looks up the GitHub repository or reads the page metadata. It builds a cover, suggests a category, and prepares descriptions in both languages. The owner can review and edit the text and category before publishing.

| Step | Implementation |
| --- | --- |
| Retrieve metadata | [Metadata route](app/api/metadata/route.js) and [GitHub helpers](app/github.mjs) |
| Suggest a category | [Rules](app/classify.mjs) based on the URL, title, and description |
| Translate descriptions | [Server-side translation](app/translation.mjs) with Transformers.js and ONNX Runtime |
| Publish changes | [Next.js Server Actions](app/actions.js) and [Supabase Row Level Security policies](supabase/migrations/20261223000100_allinone.sql) |

The interface uses the Next.js App Router, React, and plain CSS. Supabase provides PostgreSQL and email/password authentication.

## Run locally

Use **Node.js 22 or later** and npm. From the project root, run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). With `SUPABASE_URL` unset, the development server displays six [sample repositories](app/resources.js) in read-only mode. You can explore the interface without setting up a database.

## Host your own collection

> [!IMPORTANT]
> Use a dedicated Supabase project. The [enrollment migration](supabase/migrations/20261223000200_owner_enrollment.sql) adds triggers to `auth.users` that restrict registration across the entire project.

### 1. Set up the owner and database

1. In a fresh Supabase project, disable public sign-ups and create a confirmed email/password user for the owner **before applying the migrations**. Copy that user's UUID.
2. Run the SQL files in [supabase/migrations](supabase/migrations) in ascending filename order.
3. In the Supabase SQL Editor, replace the placeholder below with the confirmed user's UUID and run the statement once.

```sql
insert into public.allinone_owner (user_id)
values ('<owner-uuid>');
```

The database allows public reads and restricts inserts, updates, and deletes to the owner. The `/signup` page completes an invitation. For the preconfigured owner, go directly to `/login`.

### 2. Configure the app

```sh
cp .env.example .env.local
```

Fill in the values from your own project and restart the development server.

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `SITE_URL` | App origin, such as `http://localhost:3000` |

Keep `.env.local` out of version control. The app does not require a service role key.

In Supabase Auth, set the **Site URL** to the app origin and add the exact password recovery URL to **Redirect URLs**. For local development, use `http://localhost:3000/reset-password`.

The first translation downloads model files from Hugging Face and can take longer. Local development caches them in `.models/`. Review machine translations before saving, especially technical terms.

### 3. Deploy to Vercel

Deploy the project as a Next.js app. Set the three variables above in Vercel, using your public HTTPS origin for `SITE_URL`. Update the Supabase Site URL and allow `https://your-domain.example/reset-password` with your actual domain.

Production deployments include [Vercel Web Analytics and Speed Insights](app/Metrics.jsx). Both integrations strip query strings and URL fragments before sending page URLs.

## Verification

| Command | Purpose |
| --- | --- |
| `npm test` | Check database access policies, GitHub parsing, metadata extraction, and category rules |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build with Supabase configured |

---

Built by **Lucía Quijada** · quijada dev

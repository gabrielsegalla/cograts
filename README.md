# CogRats

![CogRats — Every day counts](./public/register-hero.png)

CogRats is a responsive web and mobile-first fitness challenge application inspired by GymRats and styled around Cognyte's dark purple visual identity. The product rewards consistency across different physical activities instead of favoring exceptionally long workouts on a single day.

The application is available as a Progressive Web App and is currently deployed at [cograts-movimento.grsegalla.chatgpt.site](https://cograts-movimento.grsegalla.chatgpt.site).

## Challenge rules

All valid physical activity completed by a participant on the same day is added together, regardless of the number of submitted workouts or activity types.

| Daily activity time | Points |
| --- | ---: |
| 0–29 minutes | 0 |
| 30–59 minutes | 1 |
| 60–89 minutes | 2 |
| 90 minutes or more | 3 |

The daily score is capped at three points. Time beyond 90 minutes remains visible in the participant's personal statistics but does not generate additional points.

The competitor entry fee is R$ 50. The total prize pool is distributed as follows:

- First place: 70%
- Second place: 20%
- Third place: 10%

## Participation modes

### Competitor

- Pays the R$ 50 entry fee through Pix.
- Appears in the public challenge ranking.
- Competes for the prize pool.
- Waits for an administrator to verify the payment.

### Curious

- Uses the platform without paying an entry fee.
- Can submit activities and follow personal progress.
- Does not appear in the ranking or compete for prizes.
- Can upgrade to Competitor until the challenge starts on September 1, 2026.

## Main features

- Public landing page with challenge rules, scoring, prizes, and onboarding instructions.
- Account registration with name, email, password, phone number, age, and optional profile photo.
- Email and password authentication backed by the application database.
- Password hashing with PBKDF2-HMAC-SHA256 and unique salts.
- Server-side sessions stored as hashed tokens and delivered through protected cookies.
- Temporary account lock after repeated invalid login attempts.
- Competitor and Curious onboarding flows.
- Static Pix BR Code for the R$ 50 entry fee.
- Manual payment approval queue for administrators.
- Activity submissions with photo evidence and administrative review.
- Daily scoring capped at three points.
- Ranking, athlete profiles, and personal profile information.
- Responsive desktop and mobile layouts.
- Progressive Web App support.

## Technology stack

- React 19
- Vinext and Vite
- TypeScript
- Cloudflare Workers
- Cloudflare D1 for accounts, profiles, sessions, and structured application data
- Cloudflare R2 for profile photos and uploaded evidence
- Drizzle ORM and SQL migrations
- Lucide React icons
- `qrcode.react` for Pix QR Codes

## Local development

### Requirements

- Node.js 22.13 or newer
- npm

### Setup

```bash
git clone https://github.com/gabrielsegalla/cograts.git
cd cograts
npm install
npm run dev
```

The development server is normally available at `http://localhost:3000`.

### Useful commands

```bash
# Start the development server
npm run dev

# Create a production build
npm run build

# Run the build and automated tests
npm test

# Run ESLint
npm run lint

# Generate a new database migration after schema changes
npm run db:generate
```

## Project structure

```text
app/                  UI, pages, and API routes
app/api/auth/         Registration, login, and logout endpoints
db/                   D1 schema and profile data access
drizzle/              Versioned SQL migrations
lib/                  Authentication and Pix helpers
public/               Brand assets, PWA files, and images
tests/                Automated source and flow checks
.openai/hosting.json  Sites bindings for D1 and R2
```

## Data and security notes

- Plain-text passwords are never stored.
- Raw session tokens are never stored in D1.
- Authentication cookies use `HttpOnly`, `SameSite=Strict`, and `Secure` in production.
- Profile photos are stored in R2 and served through authenticated routes.
- Administrative permissions and payment decisions are enforced server-side.
- Activity and payment approval remain manual administrative workflows.

## Deployment

The current deployment uses Sites with logical `DB` and `UPLOADS` bindings. Database migrations in `drizzle/` are included with each deployment, and uploaded files are stored separately from structured D1 records.

The repository also keeps the `sites` Git remote used by the hosted version. GitHub is configured independently as `origin`.

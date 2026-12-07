Prisma setup and migration steps

1. Install packages

```bash
npm install prisma @prisma/client
npx prisma -v
```

2. Initialize Prisma (if you haven't already)

```bash
npx prisma init
```

3. Ensure Postgres extensions (run in psql as a superuser)

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- provides gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "uuid-ossp"; -- alternative: uuid_generate_v4()
```

4. Create initial migration and apply

```bash
npx prisma migrate dev --name init
npx prisma generate
```

5. Notes
- Set `DATABASE_URL` in `.env` before running migrations.
- On production, run `npx prisma migrate deploy` instead of `migrate dev`.
- Use `npx prisma studio` to inspect data during development.

/**
 * Tenant-isolation and RLS test suite.
 *
 * Runs the real SQL migrations against PGlite (PostgreSQL compiled to WASM)
 * with a minimal Supabase-compatible bootstrap: auth.users, auth.uid(), and
 * the anon / authenticated / service_role roles.
 *
 * Simulation notes (the only differences from Supabase):
 *   - PGlite does not ship pgvector, so `extensions.vector(1536)` is replaced
 *     by `real[]` and the HNSW index migration is skipped. Every relational,
 *     constraint, trigger and RLS behavior is exercised by real PostgreSQL.
 *   - The Supabase-only storage migration is skipped (no storage schema).
 *   - Supabase's default table grants are reproduced explicitly after the
 *     migrations.
 */
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const MIGRATIONS_DIR = path.join(ROOT, "supabase", "migrations");
const SEED_FILE = path.join(ROOT, "supabase", "seed.sql");

const SUPABASE_BOOTSTRAP = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text unique,
    raw_user_meta_data jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
  );

  create function auth.uid() returns uuid
    language sql stable
    as $fn$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $fn$;

  create schema extensions;
  grant usage on schema public, auth, extensions to anon, authenticated, service_role;
`;

const POST_MIGRATION_GRANTS = `
  -- Reproduce Supabase's default grants.
  grant select, insert, update, delete on all tables in schema public to authenticated;
  grant select on all tables in schema public to anon;
  grant all on all tables in schema public to service_role;
  grant usage, select on all sequences in schema public to authenticated, service_role;
`;

async function migrationFiles() {
  const files = await readdir(MIGRATIONS_DIR);
  return files.filter((file) => file.endsWith(".sql")).sort();
}

function adaptForPglite(sql) {
  return sql
    .replace(/create extension if not exists vector[^;]*;/gi, "")
    .replace(/extensions\.vector\(\d+\)/g, "real[]");
}

async function createTestDatabase() {
  const db = new PGlite();
  await db.exec(SUPABASE_BOOTSTRAP);

  for (const file of await migrationFiles()) {
    if (file.endsWith("_supabase_only.sql")) continue;
    const sql = adaptForPglite(await readFile(path.join(MIGRATIONS_DIR, file), "utf8"));
    await db.exec(sql);
  }

  await db.exec(await readFile(SEED_FILE, "utf8"));
  await db.exec(POST_MIGRATION_GRANTS);
  return db;
}

/** Run a statement as an authenticated end user (SET ROLE + JWT claim). */
async function actAs(db, userId) {
  await db.exec("set role authenticated;");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
}

async function actAsAnon(db) {
  await db.exec("set role anon;");
  await db.query("select set_config('request.jwt.claim.sub', '', false)");
}

async function actAsServiceRole(db) {
  await db.exec("set role service_role;");
  await db.query("select set_config('request.jwt.claim.sub', '', false)");
}

async function actAsSuperuser(db) {
  await db.exec("reset role;");
}

async function one(db, sql, params = []) {
  const result = await db.query(sql, params);
  return result.rows[0];
}

/** Create a fully populated tenant: user, org, website, chatbot, knowledge, conversation. */
async function createTenant(db, { slug, domain, email }) {
  const user = await one(
    db,
    "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
    [email, JSON.stringify({ full_name: `${slug} owner` })],
  );

  const org = await one(db, "insert into organizations (name, slug) values ($1, $2) returning id", [
    `${slug} org`,
    slug,
  ]);

  await db.query(
    "insert into organization_members (organization_id, user_id, role) values ($1, $2, 'organization_owner')",
    [org.id, user.id],
  );

  const website = await one(
    db,
    "insert into websites (organization_id, name, domain) values ($1, $2, $3) returning id",
    [org.id, `${slug} site`, domain],
  );

  const chatbot = await one(
    db,
    `insert into chatbots (organization_id, website_id, name, public_widget_id)
     values ($1, $2, $3, $4) returning id`,
    [org.id, website.id, `${slug} bot`, `${slug}-widget-00000001`],
  );

  const source = await one(
    db,
    `insert into knowledge_sources (organization_id, chatbot_id, type, name, raw_content)
     values ($1, $2, 'text', 'Manual notes', 'Tenant private knowledge') returning id`,
    [org.id, chatbot.id],
  );

  const document = await one(
    db,
    `insert into knowledge_documents (organization_id, source_id, content, content_hash)
     values ($1, $2, $3, $4) returning id`,
    [org.id, source.id, `${slug} document content`, `${slug}-hash`],
  );

  const chunk = await one(
    db,
    `insert into knowledge_chunks (organization_id, chatbot_id, document_id, chunk_index, content)
     values ($1, $2, $3, 0, $4) returning id`,
    [org.id, chatbot.id, document.id, `${slug} chunk content`],
  );

  const conversation = await one(
    db,
    "insert into conversations (organization_id, chatbot_id, visitor_ref) values ($1, $2, $3) returning id",
    [org.id, chatbot.id, `visitor-${slug}`],
  );

  const message = await one(
    db,
    `insert into messages (organization_id, conversation_id, role, content)
     values ($1, $2, 'user', 'Hello from a visitor') returning id`,
    [org.id, conversation.id],
  );

  await db.query(
    `insert into usage_logs (organization_id, chatbot_id, conversation_id, kind, input_tokens, output_tokens)
     values ($1, $2, $3, 'message', 120, 40)`,
    [org.id, chatbot.id, conversation.id],
  );

  return {
    userId: user.id,
    orgId: org.id,
    websiteId: website.id,
    chatbotId: chatbot.id,
    sourceId: source.id,
    documentId: document.id,
    chunkId: chunk.id,
    conversationId: conversation.id,
    messageId: message.id,
  };
}

async function createUser(db, email, role = null, orgId = null) {
  const user = await one(db, "insert into auth.users (email) values ($1) returning id", [email]);
  if (role && orgId) {
    await db.query(
      "insert into organization_members (organization_id, user_id, role) values ($1, $2, $3)",
      [orgId, user.id, role],
    );
  }
  return user.id;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test("RLS is enabled on every public table", async () => {
  const db = await createTestDatabase();
  try {
    const { rows } = await db.query(
      `select c.relname
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
       order by c.relname`,
    );
    assert.deepEqual(rows, [], "every table in public must have RLS enabled");
  } finally {
    await db.close();
  }
});

test("organizations are only visible to their members", async () => {
  const db = await createTestDatabase();
  try {
    const a = await createTenant(db, {
      slug: "alpha",
      domain: "alpha.example",
      email: "a@alpha.test",
    });
    const b = await createTenant(db, {
      slug: "bravo",
      domain: "bravo.example",
      email: "b@bravo.test",
    });

    await actAs(db, a.userId);
    const visible = await db.query("select id from organizations order by created_at");
    assert.deepEqual(
      visible.rows.map((row) => row.id),
      [a.orgId],
    );

    const crossTenant = await db.query("select id from organizations where id = $1", [b.orgId]);
    assert.equal(crossTenant.rows.length, 0);

    await actAs(db, b.userId);
    const visibleB = await db.query("select id from organizations");
    assert.deepEqual(
      visibleB.rows.map((row) => row.id),
      [b.orgId],
    );
  } finally {
    await db.close();
  }
});

test("every tenant-owned resource is isolated across organizations", async () => {
  const db = await createTestDatabase();
  try {
    const a = await createTenant(db, {
      slug: "alpha",
      domain: "alpha.example",
      email: "a@alpha.test",
    });
    const b = await createTenant(db, {
      slug: "bravo",
      domain: "bravo.example",
      email: "b@bravo.test",
    });

    const tables = [
      "websites",
      "chatbots",
      "knowledge_sources",
      "knowledge_documents",
      "knowledge_chunks",
      "conversations",
      "messages",
      "usage_logs",
      "subscriptions",
    ];

    await actAs(db, a.userId);
    for (const table of tables) {
      const leaked = await db.query(`select id from ${table} where organization_id = $1`, [
        b.orgId,
      ]);
      assert.equal(leaked.rows.length, 0, `${table} leaked tenant B rows to tenant A`);
    }

    // Tenant A still sees its own rows.
    const own = await db.query("select id from websites where organization_id = $1", [a.orgId]);
    assert.equal(own.rows.length, 1);
  } finally {
    await db.close();
  }
});

test("cross-tenant writes, updates and deletes are denied", async () => {
  const db = await createTestDatabase();
  try {
    const a = await createTenant(db, {
      slug: "alpha",
      domain: "alpha.example",
      email: "a@alpha.test",
    });
    const b = await createTenant(db, {
      slug: "bravo",
      domain: "bravo.example",
      email: "b@bravo.test",
    });

    await actAs(db, a.userId);

    // Insert into another tenant is rejected by RLS.
    await assert.rejects(
      db.query(
        "insert into websites (organization_id, name, domain) values ($1, 'evil', 'evil.example')",
        [b.orgId],
      ),
      /row-level security/,
    );

    // Update/delete of invisible rows affect nothing.
    const updated = await db.query("update organizations set name = 'hacked' where id = $1", [
      b.orgId,
    ]);
    assert.equal(updated.affectedRows, 0);

    const deleted = await db.query("delete from chatbots where id = $1", [b.chatbotId]);
    assert.equal(deleted.affectedRows, 0);

    await actAsSuperuser(db);
    const intact = await one(db, "select name from organizations where id = $1", [b.orgId]);
    assert.equal(intact.name, "bravo org");
  } finally {
    await db.close();
  }
});

test("anon has no tenant access and service_role bypasses RLS", async () => {
  const db = await createTestDatabase();
  try {
    await createTenant(db, { slug: "alpha", domain: "alpha.example", email: "a@alpha.test" });
    await createTenant(db, { slug: "bravo", domain: "bravo.example", email: "b@bravo.test" });

    await actAsAnon(db);
    const anonVisible = await db.query("select id from organizations");
    assert.equal(anonVisible.rows.length, 0);

    await actAsServiceRole(db);
    const serviceVisible = await db.query("select id from organizations");
    assert.equal(serviceVisible.rows.length, 2);
  } finally {
    await db.close();
  }
});

test("role-based write authorization: members read, admins manage", async () => {
  const db = await createTestDatabase();
  try {
    const a = await createTenant(db, {
      slug: "alpha",
      domain: "alpha.example",
      email: "a@alpha.test",
    });
    const memberId = await createUser(db, "member@alpha.test", "organization_member", a.orgId);
    const adminId = await createUser(db, "admin@alpha.test", "organization_admin", a.orgId);

    await actAs(db, memberId);
    const readable = await db.query("select id from websites");
    assert.equal(readable.rows.length, 1);
    await assert.rejects(
      db.query(
        "insert into websites (organization_id, name, domain) values ($1, 'member site', 'member.example')",
        [a.orgId],
      ),
      /row-level security/,
    );

    await actAs(db, adminId);
    const inserted = await db.query(
      "insert into websites (organization_id, name, domain) values ($1, 'admin site', 'admin.example') returning id",
      [a.orgId],
    );
    assert.equal(inserted.rows.length, 1);

    // An admin cannot promote anyone to owner.
    await actAsSuperuser(db);
    const targetId = await createUser(db, "target@alpha.test");
    await actAs(db, adminId);
    await assert.rejects(
      db.query(
        "insert into organization_members (organization_id, user_id, role) values ($1, $2, 'organization_owner')",
        [a.orgId, targetId],
      ),
      /row-level security/,
    );
  } finally {
    await db.close();
  }
});

test("platform admins can read across tenants; regular users cannot", async () => {
  const db = await createTestDatabase();
  try {
    await createTenant(db, { slug: "alpha", domain: "alpha.example", email: "a@alpha.test" });
    await createTenant(db, { slug: "bravo", domain: "bravo.example", email: "b@bravo.test" });

    const adminId = await createUser(db, "admin@platform.test");
    await db.query("insert into platform_admins (user_id) values ($1)", [adminId]);

    await actAs(db, adminId);
    const visible = await db.query("select id from organizations");
    assert.equal(visible.rows.length, 2);

    // Platform admin is read-only on membership: no insert policy applies.
    const orgId = visible.rows[0].id;
    await actAsSuperuser(db);
    const other = await createUser(db, "other@platform.test");
    await actAs(db, adminId);
    await assert.rejects(
      db.query(
        "insert into organization_members (organization_id, user_id, role) values ($1, $2, 'organization_member')",
        [orgId, other],
      ),
      /row-level security/,
    );
  } finally {
    await db.close();
  }
});

test("profiles are visible to self and teammates only", async () => {
  const db = await createTestDatabase();
  try {
    const a = await createTenant(db, {
      slug: "alpha",
      domain: "alpha.example",
      email: "a@alpha.test",
    });
    const b = await createTenant(db, {
      slug: "bravo",
      domain: "bravo.example",
      email: "b@bravo.test",
    });
    const teammate = await createUser(db, "teammate@alpha.test", "organization_member", a.orgId);

    await actAs(db, a.userId);
    const visible = await db.query("select id from profiles");
    const ids = visible.rows.map((row) => row.id);
    assert.ok(ids.includes(a.userId));
    assert.ok(ids.includes(teammate));
    assert.ok(!ids.includes(b.userId), "another tenant's profile must not be visible");
  } finally {
    await db.close();
  }
});

test("onboarding RPC creates an organization with the caller as owner", async () => {
  const db = await createTestDatabase();
  try {
    const founderId = await createUser(db, "founder@new.test");
    await actAs(db, founderId);

    const created = await one(db, "select create_organization($1, $2) as id", ["New Co", "new-co"]);
    assert.ok(created.id);

    const orgs = await db.query("select id from organizations");
    assert.deepEqual(
      orgs.rows.map((row) => row.id),
      [created.id],
    );

    const membership = await one(
      db,
      "select role from organization_members where organization_id = $1 and user_id = $2",
      [created.id, founderId],
    );
    assert.equal(membership.role, "organization_owner");

    const subscription = await one(
      db,
      `select p.code from subscriptions s join subscription_plans p on p.id = s.plan_id
       where s.organization_id = $1`,
      [created.id],
    );
    assert.equal(subscription.code, "starter");

    // anon has no execute permission on the onboarding RPC at all.
    await actAsAnon(db);
    await assert.rejects(
      db.query("select create_organization($1, $2)", ["Anon Co", "anon-co"]),
      /permission denied/,
    );

    // Authenticated but without a resolved user is rejected by the RPC itself.
    await actAs(db, null);
    await assert.rejects(
      db.query("select create_organization($1, $2)", ["Anon Co", "anon-co"]),
      /Authentication required/,
    );
  } finally {
    await db.close();
  }
});

test("an organization always keeps at least one owner", async () => {
  const db = await createTestDatabase();
  try {
    const a = await createTenant(db, {
      slug: "alpha",
      domain: "alpha.example",
      email: "a@alpha.test",
    });
    await actAs(db, a.userId);
    await assert.rejects(
      db.query("delete from organization_members where user_id = $1 and organization_id = $2", [
        a.userId,
        a.orgId,
      ]),
      /at least one owner/,
    );
  } finally {
    await db.close();
  }
});

test("deleting an organization cascades all tenant data", async () => {
  const db = await createTestDatabase();
  try {
    const a = await createTenant(db, {
      slug: "alpha",
      domain: "alpha.example",
      email: "a@alpha.test",
    });
    await db.query("delete from organizations where id = $1", [a.orgId]);

    const tables = [
      "organization_members",
      "websites",
      "chatbots",
      "knowledge_sources",
      "knowledge_documents",
      "knowledge_chunks",
      "conversations",
      "messages",
      "usage_logs",
      "subscriptions",
    ];
    for (const table of tables) {
      const { rows } = await db.query(`select id from ${table} where organization_id = $1`, [
        a.orgId,
      ]);
      assert.equal(rows.length, 0, `${table} rows survived organization deletion`);
    }
  } finally {
    await db.close();
  }
});

test("database constraints enforce tenant integrity", async () => {
  const db = await createTestDatabase();
  try {
    const a = await createTenant(db, {
      slug: "alpha",
      domain: "alpha.example",
      email: "a@alpha.test",
    });
    const b = await createTenant(db, {
      slug: "bravo",
      domain: "bravo.example",
      email: "b@bravo.test",
    });

    // A chatbot cannot point at a website owned by another organization.
    await assert.rejects(
      db.query(
        `insert into chatbots (organization_id, website_id, name, public_widget_id)
         values ($1, $2, 'cross tenant', 'cross-tenant-widget-0001')`,
        [a.orgId, b.websiteId],
      ),
      /foreign key/,
    );

    // Public widget IDs are unique.
    const website = await one(db, "select id from websites where organization_id = $1", [a.orgId]);
    await assert.rejects(
      db.query(
        `insert into chatbots (organization_id, website_id, name, public_widget_id)
         values ($1, $2, 'duplicate', 'alpha-widget-00000001')`,
        [a.orgId, website.id],
      ),
      /duplicate key/,
    );

    // A source type must carry its required payload.
    await assert.rejects(
      db.query(
        `insert into knowledge_sources (organization_id, chatbot_id, type, name)
         values ($1, $2, 'url', 'missing url')`,
        [a.orgId, a.chatbotId],
      ),
      /check constraint/,
    );
  } finally {
    await db.close();
  }
});

test("knowledge documents and chunks are read-only to dashboard users", async () => {
  const db = await createTestDatabase();
  try {
    const a = await createTenant(db, {
      slug: "alpha",
      domain: "alpha.example",
      email: "a@alpha.test",
    });
    await actAs(db, a.userId);

    const readable = await db.query("select id from knowledge_chunks");
    assert.equal(readable.rows.length, 1);

    await assert.rejects(
      db.query(
        `insert into knowledge_chunks (organization_id, chatbot_id, document_id, chunk_index, content)
         values ($1, $2, $3, 99, 'injected chunk')`,
        [a.orgId, a.chatbotId, a.documentId],
      ),
      /row-level security/,
    );

    const deleted = await db.query("delete from knowledge_documents where id = $1", [a.documentId]);
    assert.equal(deleted.affectedRows, 0);
  } finally {
    await db.close();
  }
});

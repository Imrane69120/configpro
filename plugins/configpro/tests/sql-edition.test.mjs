import assert from "node:assert/strict";
import { test } from "node:test";
import { contenuApres } from "../hooks/lib/edition.mjs";
import { analyserRls, lectureSeule, sqlDestructeur } from "../hooks/lib/sql.mjs";

const AVEC_RLS = `create table public.notes (id uuid primary key, user_id uuid);
alter table public.notes enable row level security;
create policy "lire ses notes" on public.notes for select using (auth.uid() = user_id);`;

test("analyserRls : table sans RLS", () => {
  assert.deepEqual(analyserRls("create table public.clients (id uuid primary key, nom text);").problemes, [{ table: "clients", type: "sans-rls" }]);
});

test("analyserRls : RLS sans policy", () => {
  assert.deepEqual(analyserRls("create table notes (id int); alter table notes enable row level security;").problemes, [{ table: "notes", type: "sans-policy" }]);
});

test("analyserRls : table correcte", () => {
  assert.deepEqual(analyserRls(AVEC_RLS), { problemes: [], avertissements: [] });
});

test("analyserRls : guillemets, if not exists, majuscules", () => {
  const sql = `CREATE TABLE IF NOT EXISTS "public"."Notes" (id int);
ALTER TABLE "public"."Notes" ENABLE ROW LEVEL SECURITY;
CREATE POLICY p ON "public"."Notes" FOR SELECT USING (true);`;
  assert.deepEqual(analyserRls(sql), { problemes: [], avertissements: [] });
});

test("analyserRls : un autre schéma que public n'est pas vérifié", () => {
  assert.deepEqual(analyserRls("create table prive.journal (id int);").problemes, []);
});

test("analyserRls : désactiver la RLS est un problème", () => {
  assert.deepEqual(analyserRls("alter table notes disable row level security;").problemes, [{ table: "notes", type: "rls-desactivee" }]);
});

test("analyserRls : une policy d'écriture ouverte à tous donne un avertissement", () => {
  const sql = `${AVEC_RLS}\ncreate policy "tout le monde écrit" on public.notes for insert with check (true);`;
  assert.deepEqual(analyserRls(sql).avertissements, [{ table: "notes", type: "policy-ouverte" }]);
});

test("analyserRls ignore les commentaires", () => {
  assert.deepEqual(analyserRls("-- create table x (id int);\n/* create table y (id int); */").problemes, []);
});

test("sqlDestructeur", () => {
  assert.equal(sqlDestructeur("drop table notes;"), "DROP");
  assert.equal(sqlDestructeur("TRUNCATE notes"), "TRUNCATE");
  assert.equal(sqlDestructeur("delete from notes;"), "DELETE sans WHERE");
  assert.equal(sqlDestructeur(`psql -c "delete from notes`), "DELETE sans WHERE");
  assert.equal(sqlDestructeur("delete from notes where id = 1;"), null);
  assert.equal(sqlDestructeur("select * from notes"), null);
});

test("lectureSeule", () => {
  assert.equal(lectureSeule("select 1; select 2"), true);
  assert.equal(lectureSeule("select 1; insert into t values (1)"), false);
  assert.equal(lectureSeule(""), false);
});

test("contenuApres : Write, Edit, replace_all, MultiEdit, caractères $", () => {
  const lire = () => "a b a";
  assert.equal(contenuApres("Write", { content: "x" }, lire), "x");
  assert.equal(contenuApres("Edit", { file_path: "f", old_string: "a", new_string: "c" }, lire), "c b a");
  assert.equal(contenuApres("Edit", { file_path: "f", old_string: "a", new_string: "c", replace_all: true }, lire), "c b c");
  assert.equal(contenuApres("MultiEdit", { file_path: "f", edits: [{ old_string: "a", new_string: "1" }, { old_string: "b", new_string: "2" }] }, lire), "1 2 a");
  assert.equal(contenuApres("Edit", { file_path: "f", old_string: "a", new_string: "$&$&" }, lire), "$&$& b a");
  assert.equal(contenuApres("Read", {}, lire), null);
});

test("lectureSeule refuse EXPLAIN ANALYZE et SELECT INTO", () => {
  assert.equal(lectureSeule("explain analyze delete from t where id = 1"), false);
  assert.equal(lectureSeule("explain (analyze, buffers) select 1"), false);
  assert.equal(lectureSeule("explain analyse select 1"), false);
  assert.equal(lectureSeule("explain select 1"), true);
  assert.equal(lectureSeule("select * into copie from t"), false);
  assert.equal(lectureSeule("select 1; select 2"), true);
});

test("analyserRls : une table unlogged est exposée", () => {
  assert.deepEqual(analyserRls("create unlogged table public.a (id int);").problemes, [{ table: "a", type: "sans-rls" }]);
});

test("analyserRls : pas d'alerte pour une policy service_role", () => {
  const sql = `${AVEC_RLS}\ncreate policy p on public.notes for all to service_role using (true);`;
  assert.deepEqual(analyserRls(sql).avertissements, []);
});

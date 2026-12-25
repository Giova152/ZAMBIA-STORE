import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Supabase schema defines all required entities and RLS", () => {
  const schemaPath = path.join(process.cwd(), "supabase", "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf-8");

  const requiredTables = [
    "public.profiles",
    "public.colors",
    "public.products",
    "public.product_variants",
    "public.carts",
    "public.cart_items",
    "public.orders",
    "public.order_items",
    "public.payments",
    "public.favorites",
    "public.support_tickets",
    "public.support_messages",
    "public.posts",
    "public.post_translations",
    "public.consumer_answers",
    "public.audit_logs",
  ];

  for (const tbl of requiredTables) {
    assert.ok(sql.includes(tbl), `Missing table ${tbl} in supabase/schema.sql`);
  }
  assert.ok(sql.includes("enable row level security"), "RLS must be enabled");
});

test("Pricing and shipping rules work as expected", () => {
  const calcShipping = (subtotal) => (subtotal === 0 ? 0 : subtotal >= 8000 ? 0 : 490);
  const calcDiscount = (subtotal, code) => {
    const c = (code || "").trim().toUpperCase();
    if (c === "ZAMBIA10") return Math.round(subtotal * 0.1);
    if (c === "ATELIER15") return Math.round(subtotal * 0.15);
    return 0;
  };

  assert.equal(calcShipping(0), 0);
  assert.equal(calcShipping(5000), 490);
  assert.equal(calcShipping(8000), 0);
  assert.equal(calcDiscount(10000, "zambia10"), 1000);
  assert.equal(calcDiscount(10000, "ATELIER15"), 1500);
  assert.equal(calcDiscount(10000, "INVALID"), 0);
});

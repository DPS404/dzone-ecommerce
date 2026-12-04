"use server";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getDb, products, categories } from "@/lib/db";

const slug = z.string().trim().min(1).max(150).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const money = z.string().regex(/^\d{1,10}(\.\d{1,2})?$/);
const productSchema = z.object({
  id: z.uuid().optional(), name: z.string().trim().min(1).max(220), slug,
  sku: z.string().trim().min(1).max(80), price: money,
  categoryId: z.uuid().nullable(), description: z.string().max(10000),
  isActive: z.boolean(), isFeatured: z.boolean(),
});
function done(status: string): never { revalidatePath("/admin"); revalidatePath("/"); redirect("/admin?status="+status); }
export async function saveProduct(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const parsed = productSchema.safeParse({ id: id || undefined, name: form.get("name"), slug: form.get("slug"),
    sku: form.get("sku"), price: form.get("price"), categoryId: form.get("categoryId") || null,
    description: form.get("description") ?? "", isActive: form.get("isActive") === "on",
    isFeatured: form.get("isFeatured") === "on" });
  if (!parsed.success) done("invalid");
  const { id: productId, ...values } = parsed.data;
  try {
    const db = getDb();
    if (productId) {
      const result = await db.update(products).set({...values, updatedAt: new Date()}).where(eq(products.id, productId)).returning({id:products.id});
      if (!result.length) return done("missing");
    } else await db.insert(products).values(values);
  } catch (error) {
    // Next redirect exceptions must not be swallowed.
    if (error instanceof Error && error.message === "NEXT_REDIRECT") throw error;
    console.error("Product write failed");
    done("failed");
  }
  done("saved");
}
export async function saveCategory(form: FormData) {
  await requireAdmin();
  const parsed = z.object({name:z.string().trim().min(1).max(120), slug}).safeParse({name:form.get("name"),slug:form.get("slug")});
  if (!parsed.success) done("invalid");
  try { await getDb().insert(categories).values(parsed.data); } catch { done("failed"); }
  done("saved");
}
export async function adjustStock(form: FormData) {
  const admin = await requireAdmin();
  const parsed = z.object({ id:z.uuid(), delta:z.coerce.number().int().min(-1000000).max(1000000).refine(n=>n!==0),
    reason:z.string().trim().min(1).max(120) }).safeParse({id:form.get("id"),delta:form.get("delta"),reason:form.get("reason")});
  if (!parsed.success) done("invalid");
  const {id,delta,reason}=parsed.data;
  let changed=false;
  try {
    const result = await getDb().execute(sql`
      with changed as (
        update products set stock_quantity = stock_quantity + ${delta}, updated_at=now()
        where id=${id}::uuid and stock_quantity::bigint + ${delta} between 0 and 2147483647
        returning id
      )
      insert into inventory_movements (product_id, quantity_change, reason, created_by)
      select id, ${delta}, ${reason}, ${admin.id}::uuid from changed returning id
    `);
    changed = result.rows.length > 0;
  } catch { done("failed"); }
  done(changed ? "saved" : "stock");
}

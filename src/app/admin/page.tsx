import { desc, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, products, categories, orders } from "@/lib/db";
import { saveProduct, saveCategory, adjustStock } from "./actions";
import { logout } from "./login/actions";
import "./admin.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Store administration", robots: { index: false, follow: false } };

type Product = typeof products.$inferSelect;
type Category = typeof categories.$inferSelect;
function ProductForm({product, groups}: {product?: Product; groups: Category[]}) {
  return <form className="dz-form" action={saveProduct}>
    {product && <input type="hidden" name="id" value={product.id}/>}
    <div className="dz-fields"><label>Name<input name="name" required maxLength={220} defaultValue={product?.name}/></label>
    <label>Slug<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={150} defaultValue={product?.slug}/></label>
    <label>SKU<input name="sku" required maxLength={80} defaultValue={product?.sku}/></label>
    <label>Price (LKR)<input name="price" type="number" min="0" max="9999999999.99" step="0.01" required defaultValue={product?.price}/></label>
    <label>Category<select name="categoryId" defaultValue={product?.categoryId ?? ""}><option value="">Uncategorized</option>{groups.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
    <label>Description<textarea name="description" rows={3} maxLength={10000} defaultValue={product?.description ?? ""}/></label>
    <div className="dz-checks"><label><input type="checkbox" name="isActive" defaultChecked={product?.isActive}/> Active</label><label><input type="checkbox" name="isFeatured" defaultChecked={product?.isFeatured}/> Featured</label></div>
    <button type="submit">{product ? "Save changes" : "Create product"}</button>
  </form>;
}
export default async function AdminPage({searchParams}: {searchParams: Promise<{status?:string}>}) {
  const admin = await requireAdmin();
  const db=getDb();
  const [items,groups,[productCount],[orderCount]]=await Promise.all([
    db.select().from(products).orderBy(desc(products.updatedAt)).limit(100),
    db.select().from(categories).orderBy(categories.name),
    db.select({count:sql<number>`count(*)::int`}).from(products),
    db.select({count:sql<number>`count(*)::int`}).from(orders),
  ]);
  const {status}=await searchParams;
  const messages:Record<string,string>={saved:"Changes saved.",invalid:"Check the form values.",failed:"Unable to save. Check for duplicate SKU/slug or database setup.",stock:"Adjustment would exceed stock limits or product was not found.",missing:"Product not found."};
  return <main className="dz-admin"><header className="dz-admin-header"><div><p className="dz-kicker">DZONE / CONTROL CENTER</p><h1>Store overview</h1><p>Welcome, {admin.name}</p></div><div className="dz-checks"><a href="/">View store</a><form action={logout}><button>Sign out</button></form></div></header>
    {status && messages[status] && <p role="status" className={status==="saved"?"dz-success":"dz-error"}>{messages[status]}</p>}
    <section className="dz-stats"><article className="dz-panel"><p>Products</p><strong>{productCount?.count ?? 0}</strong></article><article className="dz-panel"><p>Categories</p><strong>{groups.length}</strong></article><article className="dz-panel"><p>Orders</p><strong>{orderCount?.count ?? 0}</strong></article></section>
    <section className="dz-columns"><article className="dz-panel"><h2>Add product</h2><ProductForm groups={groups}/></article>
    <article className="dz-panel"><h2>Add category</h2><form className="dz-form" action={saveCategory}><label>Name<input name="name" required maxLength={120}/></label><label>Slug<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={150}/></label><button>Create category</button></form><h3>Existing categories</h3><ul>{groups.map(c=><li key={c.id}>{c.name}</li>)}</ul></article></section>
    <section className="dz-panel"><h2>Product inventory</h2><p>Showing up to 100 recently updated products. Stock changes are recorded in the inventory ledger.</p>
    {!items.length && <p>No products yet. Create your first product above.</p>}
    {items.map(p=><details key={p.id} className="dz-product"><summary><strong>{p.name}</strong><span>{p.sku} · LKR {p.price} · {p.stockQuantity} in stock · {p.isActive?"Active":"Draft"}</span></summary><ProductForm product={p} groups={groups}/><form action={adjustStock} className="dz-form dz-stock"><input name="id" type="hidden" value={p.id}/><label>Stock change (+/−)<input name="delta" type="number" min="-1000000" max="1000000" step="1" required/></label><label>Reason<input name="reason" required maxLength={120} placeholder="New shipment, correction…"/></label><button>Adjust stock</button></form></details>)}
    </section></main>;
}

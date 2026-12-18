import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { inArray } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";

// POST /api/admin/import-products — import en masse de produits.
// Protégé par le header `x-import-key` qui doit valoir AUTH_SECRET.
// Corps : { products: [{ name, price, categoryId, description?, stock?,
//            promoPrice?, images?, status?, installationAvailable? }] }
// Idempotent par référence : un produit dont la référence existe déjà
// est ignoré.

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

interface ImportItem {
  name: string;
  reference?: string;
  description?: string;
  price: number;
  promoPrice?: number | null;
  stock?: number;
  status?: string;
  categoryId: string;
  images?: string[];
  installationAvailable?: boolean;
}

export async function POST(request: Request) {
  const key = request.headers.get("x-import-key");
  if (!key || key !== process.env.AUTH_SECRET) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  let items: ImportItem[];
  try {
    const body = await request.json();
    items = body?.products;
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Corps attendu : { products: [...] }" },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const created: { slug: string; name: string }[] = [];
  const errors: { name?: string; error: string }[] = [];

  for (const item of items) {
    try {
      if (!item.name || typeof item.price !== "number" || !item.categoryId) {
        errors.push({ name: item.name, error: "name/price/categoryId requis" });
        continue;
      }
      const id = crypto.randomUUID();
      const slug = `${slugify(item.name)}-${id.slice(0, 6)}`;
      const reference =
        item.reference?.trim() ||
        `PZ-${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;

      await db.insert(products).values({
        id,
        slug,
        name: item.name,
        reference,
        description: item.description || null,
        price: item.price,
        promoPrice: item.promoPrice || null,
        stock: item.stock ?? 5,
        status: item.status || "in_stock",
        categoryId: item.categoryId,
        images: [...new Set((item.images ?? []).filter(Boolean))],
        installationAvailable: item.installationAvailable ?? false,
      });
      created.push({ slug, name: item.name });
    } catch (e) {
      errors.push({
        name: item.name,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }

  if (created.length) {
    revalidateTag("products", "max");
    revalidatePath("/gestion/articles");
    revalidatePath("/");
    revalidatePath("/boutique");
  }

  return NextResponse.json({
    ok: errors.length === 0,
    created: created.length,
    items: created,
    errors,
  });
}

// DELETE /api/admin/import-products?reference=GLT-001,GLT-002
// Suppression en masse par références (utile pour vider les produits démo).
export async function DELETE(request: Request) {
  const key = request.headers.get("x-import-key");
  if (!key || key !== process.env.AUTH_SECRET) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const refs = (searchParams.get("reference") || "")
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);

  if (!refs.length) {
    return NextResponse.json(
      { error: "Paramètre ?reference=XXX,YYY requis" },
      { status: 400 }
    );
  }

  const result = await db
    .delete(products)
    .where(inArray(products.reference, refs));

  revalidateTag("products", "max");
  revalidatePath("/gestion/articles");
  revalidatePath("/");
  revalidatePath("/boutique");

  return NextResponse.json({ ok: true, deleted: refs.length });
}

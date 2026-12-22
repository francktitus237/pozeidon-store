import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { getBaseUrl } from "@/lib/site";

// POST /api/admin/migrate-images — migre les images produits locales
// (/uploads/...) vers Cloudinary : le CDN sert ensuite les images
// rapidement partout au lieu du VPS (latence).
// Protégé par le header `x-import-key` = AUTH_SECRET.
export async function POST(request: Request) {
  const key = request.headers.get("x-import-key");
  if (!key || key !== process.env.AUTH_SECRET) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    return NextResponse.json(
      { error: "Cloudinary non configuré" },
      { status: 500 }
    );
  }

  const { v2: cloudinary } = await import("cloudinary");
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  const base = getBaseUrl();
  const all = await db
    .select({ id: products.id, name: products.name, images: products.images })
    .from(products);

  const migrated: { name: string; images: number }[] = [];
  const errors: { name: string; error: string }[] = [];

  for (const p of all) {
    const local = p.images.filter((i) => i.startsWith("/"));
    if (!local.length) continue;
    const next = [...p.images];
    try {
      for (const img of local) {
        const idx = next.indexOf(img);
        const filename = img.split("/").pop()?.replace(/\.[^.]+$/, "");
        // Cloudinary télécharge lui-même l'image depuis l'URL publique du site.
        const res = await cloudinary.uploader.upload(`${base}${img}`, {
          folder: "products",
          public_id: filename,
        });
        next[idx] = res.secure_url;
      }
      await db
        .update(products)
        .set({ images: next })
        .where(eq(products.id, p.id));
      migrated.push({ name: p.name, images: local.length });
    } catch (e) {
      errors.push({
        name: p.name,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }

  if (migrated.length) {
    revalidateTag("products", "max");
    revalidatePath("/");
    revalidatePath("/boutique");
    revalidatePath("/gestion/articles");
  }

  return NextResponse.json({
    ok: errors.length === 0,
    migrated: migrated.length,
    details: migrated,
    errors,
  });
}

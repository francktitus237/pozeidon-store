import { CategorySidebar } from "@/components/shop/category-sidebar";
import { HeroBanner } from "@/components/shop/hero-banner";
import { QuickCategories } from "@/components/shop/quick-categories";
import { TrustBand } from "@/components/shop/trust-band";
import { FlashSale } from "@/components/shop/flash-sale";
import { ProductCard } from "@/components/shop/product-card";
import { SectionHeading } from "@/components/shop/section-heading";
import { InstallationCta } from "@/components/shop/installation-cta";
import { PromoVideoSection } from "@/components/shop/promo-video";
import { Realisations } from "@/components/shop/realisations";
import { Testimonials } from "@/components/shop/testimonials";
import { BlogPreview } from "@/components/shop/blog-preview";
import { FLASH_SALE_END } from "@/lib/constants";
import {
  getBestSellers,
  getCategories,
  getFlashProducts,
  getPopularIds,
  getProducts,
} from "@/features/products/queries";
import { Reveal } from "@/components/reveal";

export default async function Home() {
  const [products, flashProducts, categories, bestSellers, popularIds] =
    await Promise.all([
      getProducts(),
      getFlashProducts(),
      getCategories(),
      getBestSellers(8),
      getPopularIds(8),
    ]);

  // Catégories qui contiennent au moins un produit — sert à masquer les
  // liens du carrousel et des raccourcis vers des pages vides.
  const available = [
    ...new Set(products.map((p) => p.categoryId)),
    ...(products.some(
      (p) => p.promoPrice != null && p.promoPrice > 0 && p.promoPrice < p.price
    )
      ? ["promotions"]
      : []),
  ];

  // Une section par catégorie qui contient des produits
  const sections = categories
    .map((c) => ({
      ...c,
      items: products.filter((p) => p.categoryId === c.slug).slice(0, 8),
    }))
    .filter((s) => s.items.length > 0);
  return (
    <main className="container mx-auto flex flex-col gap-8 px-4 py-6">
      {/* Bannière + colonne catégories */}
      <Reveal className="flex gap-4">
        <CategorySidebar />
        <div className="min-w-0 flex-1">
          <HeroBanner available={available} />
        </div>
      </Reveal>

      <Reveal delay={80}>
        <QuickCategories available={available} />
      </Reveal>
      <Reveal delay={120}>
        <TrustBand />
      </Reveal>

      {flashProducts.length > 0 && (
        <Reveal delay={160}>
          <FlashSale products={flashProducts} endsAt={FLASH_SALE_END} />
        </Reveal>
      )}

      {/* Best-sellers — ventes réelles du site, masqué tant qu'il n'y a
          pas encore de commande. */}
      {bestSellers.length > 0 && (
        <Reveal delay={180}>
          <section>
            <SectionHeading title="Nos best-sellers" href="/boutique" />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {bestSellers.map((p) => (
                <ProductCard key={p.id} product={p} popular />
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {/* Grilles par catégorie */}
      {sections.map((s, i) => (
        <Reveal key={s.slug} delay={200 + i * 60}>
          <section>
            <SectionHeading
              title={s.name}
              href={`/boutique/${s.slug}`}
            />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {s.items.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  popular={popularIds.has(p.id)}
                />
              ))}
            </div>
          </section>
        </Reveal>
      ))}

      <Reveal delay={80}>
        <InstallationCta />
      </Reveal>
      <Reveal delay={80}>
        <PromoVideoSection />
      </Reveal>
      <Reveal delay={80}>
        <Realisations />
      </Reveal>
      <Reveal delay={80}>
        <Testimonials />
      </Reveal>
      <Reveal delay={80}>
        <BlogPreview />
      </Reveal>
    </main>
  );
}

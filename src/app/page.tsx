import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  Store,
  Sparkles,
  CheckCircle2,
  CreditCard,
  MapPin,
  Cpu,
  BookOpen,
  Shirt,
  Armchair,
  Dumbbell,
  Music,
  Palette,
  Camera,
  Coffee,
  Package,
  Leaf,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { Button } from "@/components/ui/Button";
import { FadeIn, HeroEntrance, AnimatedButtonWrapper } from "@/components/motion/MotionPrimitives";
import { getActiveCategories, getMarketplaceProducts } from "@/lib/database/queries";

export const dynamic = "force-dynamic";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Cpu,
  BookOpen,
  Shirt,
  Armchair,
  Dumbbell,
  Music,
  Palette,
  Camera,
  Sparkles,
  Coffee,
  Package,
};

export default async function HomePage() {
  const [{ categories }, { products: featured }, { products: recent }] =
    await Promise.all([
      getActiveCategories(),
      getMarketplaceProducts({ featuredOnly: true, limit: 4 }),
      getMarketplaceProducts({ sort: "newest", limit: 8 }),
    ]);

  const showcaseProducts = featured.length > 0 ? featured : recent.slice(0, 4);
  const uniqueFinds = recent.filter((p) => p.is_unique_find).slice(0, 4);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC]">
      <Navbar />

      <main className="flex-1">
        {/* HERO */}
        <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,#DCEAF7_0%,transparent_55%)]" />
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
            <div className="relative z-10 lg:col-span-6">
              <HeroEntrance delay={0}>
                <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#DCEAF7] bg-[#F1F6FB] px-3.5 py-1 text-xs font-medium text-[#2864A8]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Physically verified community recommerce
                </p>
              </HeroEntrance>
              <HeroEntrance delay={0.07}>
                <h1 className="font-[family-name:var(--font-manrope)] text-4xl font-semibold leading-[1.08] tracking-tight text-[#102A43] sm:text-5xl lg:text-[58px]">
                  Find Something Worth Keeping.
                </h1>
              </HeroEntrance>
              <HeroEntrance delay={0.14}>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-[#728096] sm:text-lg">
                  Discover pre-loved products, hidden finds and everyday essentials. Buy better,
                  reuse more, and give great products another life.
                </p>
              </HeroEntrance>
              <HeroEntrance delay={0.2}>
                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <AnimatedButtonWrapper>
                    <Link href="/marketplace">
                      <Button variant="navy" size="lg">
                        Explore Marketplace
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </AnimatedButtonWrapper>
                  <AnimatedButtonWrapper>
                    <Link href="/seller/listings/new">
                      <Button variant="outline" size="lg">
                        Sell an Item
                      </Button>
                    </Link>
                  </AnimatedButtonWrapper>
                </div>
              </HeroEntrance>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#728096]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#2864A8]" />
                  Buy online or pay in person
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#2864A8]" />
                  Independent thrift-room verification
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#2864A8]" />
                  Transparent commission pricing
                </span>
              </div>
            </div>

            {/* Editorial multi-category visual grid */}
            <div className="relative z-10 grid grid-cols-2 gap-3.5 sm:gap-4 lg:col-span-6">
              {[
                {
                  title: "Electronics & Audio",
                  sub: "Headphones, keyboards, cameras & gear",
                  bg: "bg-[#102A43] text-white",
                  icon: Cpu,
                  href: "/categories/electronics",
                },
                {
                  title: "Fashion & Footwear",
                  sub: "Outerwear, sneakers, bags & watches",
                  bg: "bg-[#DCEAF7] text-[#102A43]",
                  icon: Shirt,
                  href: "/categories/fashion",
                },
                {
                  title: "Home & Decor",
                  sub: "Lamps, furniture, organizers & prints",
                  bg: "bg-[#F1F6FB] text-[#102A43] border border-[#DCEAF7]",
                  icon: Armchair,
                  href: "/categories/home-furniture",
                },
                {
                  title: "Music, Art & Books",
                  sub: "Instruments, vinyl, novels & craft kits",
                  bg: "bg-[#2864A8] text-white",
                  icon: Music,
                  href: "/categories/music",
                },
              ].map((tile) => {
                const Icon = tile.icon;
                return (
                  <Link
                    key={tile.title}
                    href={tile.href}
                    className={`group flex min-h-[155px] flex-col justify-between rounded-2xl p-5 transition-transform duration-200 hover:-translate-y-0.5 sm:min-h-[175px] sm:p-6 ${tile.bg}`}
                  >
                    <Icon className="h-7 w-7 opacity-90" />
                    <div>
                      <h2 className="text-base font-semibold sm:text-lg">{tile.title}</h2>
                      <p className="mt-1 text-xs opacity-75">{tile.sub}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* EXPLORE CATEGORIES */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2864A8]">
                Broad Recommerce
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-[#102A43] sm:text-3xl">
                Explore Categories
              </h2>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#2864A8] hover:text-[#102A43]"
            >
              All categories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {categories.length > 0 ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
              {categories.slice(0, 10).map((cat) => {
                const Icon = ICON_MAP[cat.icon_name || "Package"] || Package;
                return (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="group flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 transition-all hover:border-[#6E91B8] hover:shadow-xs"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F1F6FB] text-[#2864A8] transition-colors group-hover:bg-[#102A43] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#102A43]">{cat.name}</p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#728096]">
                        {cat.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
              {[
                { name: "Electronics & Audio", slug: "electronics", icon: Cpu },
                { name: "Books & Literature", slug: "books", icon: BookOpen },
                { name: "Fashion & Footwear", slug: "fashion", icon: Shirt },
                { name: "Home & Furniture", slug: "home-furniture", icon: Armchair },
                { name: "Sports & Outdoors", slug: "sports", icon: Dumbbell },
              ].map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.slug}
                    href={`/categories/${cat.slug}`}
                    className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 hover:border-[#6E91B8]"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F1F6FB] text-[#2864A8]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-[#102A43]">{cat.name}</p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* FEATURED / RECENT PRODUCTS (100% DATABASE DRIVEN) */}
        <section className="border-y border-[#E2E8F0] bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2864A8]">
                  Live from the Thrift Room
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-[#102A43] sm:text-3xl">
                  Featured & Recently Added
                </h2>
              </div>
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-1 text-sm font-medium text-[#2864A8] hover:text-[#102A43]"
              >
                Browse all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {showcaseProducts.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {showcaseProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#DCEAF7] bg-[#F7F9FC] p-10 text-center">
                <Package className="mx-auto mb-3 h-8 w-8 text-[#6E91B8]" />
                <h3 className="text-base font-semibold text-[#102A43]">
                  Ready for live listings
                </h3>
                <p className="mx-auto mt-1.5 max-w-lg text-sm text-[#728096]">
                  New physically verified items dropped off at the thrift room appear here
                  automatically. Be the first to list something worth keeping!
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  <Link href="/seller/listings/new">
                    <Button variant="primary" size="sm">
                      List the first item
                    </Button>
                  </Link>
                  <Link href="/how-it-works">
                    <Button variant="outline" size="sm">
                      How verification works
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* UNIQUE FINDS (only when populated from DB) */}
        {uniqueFinds.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2864A8]">
                Curated
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-[#102A43] sm:text-3xl">
                Unique Finds
              </h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {uniqueFinds.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}

        {/* HOW UPCYCLE WORKS */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2864A8]">
              Two Ways to Buy, One Trusted Flow
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-[#102A43] sm:text-3xl">
              How UPCYCLE Works
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                icon: Store,
                title: "List & Deposit",
                body: "Sellers list any permitted physical item with real photos, description, and a 1â€“5 self-rating, then deposit it at the thrift room.",
              },
              {
                step: "02",
                icon: ShieldCheck,
                title: "Inspect & Verify",
                body: "Operators receive the item, assign a QR inventory code and storage bay, and record an independent verification assessment.",
              },
              {
                step: "03",
                icon: CreditCard,
                title: "Buy Online",
                body: "Purchase directly online with transparent commission breakdown and server-verified payment processing.",
              },
              {
                step: "04",
                icon: MapPin,
                title: "Or Pay in Person",
                body: "Reserve the item online, visit the thrift room to inspect it firsthand, pay via cash or digital POS, and take it home.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-6"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#DCEAF7] text-[#102A43]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-[family-name:var(--font-manrope)] text-xs font-bold tracking-widest text-[#6E91B8]">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#102A43]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#728096]">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* SUSTAINABILITY & SELLER CTA */}
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl bg-[#102A43] p-8 text-white sm:p-10">
              <Leaf className="mb-4 h-7 w-7 text-[#DCEAF7]" />
              <h2 className="text-2xl font-semibold sm:text-3xl">
                Good Things Deserve Another Life.
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#DCEAF7]/85">
                Every item passed forward inside our community saves resources, reduces clutter, and
                makes quality products more accessible â€” backed by physical accountability instead
                of anonymous classifieds.
              </p>
              <Link href="/about" className="mt-6 inline-block">
                <Button variant="secondary" size="md">
                  About our mission
                </Button>
              </Link>
            </div>

            <div className="rounded-2xl border border-[#DCEAF7] bg-[#DCEAF7]/45 p-8 sm:p-10">
              <Sparkles className="mb-4 h-7 w-7 text-[#2864A8]" />
              <h2 className="text-2xl font-semibold text-[#102A43] sm:text-3xl">
                Ready to declutter and earn?
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#263746]">
                List electronics, books, fashion, instruments, home goods, or collectibles in minutes.
                See your exact net payable upfront with transparent, configurable commission rates.
              </p>
              <Link href="/seller/listings/new" className="mt-6 inline-block">
                <Button variant="primary" size="md">
                  Start selling
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
          </FadeIn>
        </section>
      </main>

      <Footer />
    </div>
  );
}

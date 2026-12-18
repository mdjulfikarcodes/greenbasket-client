import {
  CategorySection,
  FeaturedProductsSection,
  HeroSection,
  SpecialOffersSection,
} from "@/components/features/home";

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col bg-white">
      <HeroSection />
      <CategorySection />
      <FeaturedProductsSection />
      <SpecialOffersSection />
    </main>
  );
}

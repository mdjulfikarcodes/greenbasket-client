import {
  CategorySection,
  FeaturedProductsSection,
  HeroSection,
  HowItWorksSection,
  SpecialOffersSection,
  WhyChooseSection,
} from "@/components/features/home";

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col bg-white">
      <HeroSection />
      <CategorySection />
      <FeaturedProductsSection />
      <SpecialOffersSection />
      <WhyChooseSection />
      <HowItWorksSection />
    </main>
  );
}

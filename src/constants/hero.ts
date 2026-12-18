export interface HeroSlide {
  id: string;
  eyebrow: string;
  heading: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
}

export const HERO_AUTOPLAY_INTERVAL_MS = 2000;
export const HERO_CTA_LABEL = "Shop Now";
export const HERO_CTA_HREF = "/shop";

export const HERO_SLIDES: readonly [HeroSlide, HeroSlide, HeroSlide] = [
  {
    id: "fresh-fruits",
    eyebrow: "Fresh from the orchard",
    heading: "Fresh Fruits, Fresh Living",
    description:
      "Enjoy fresh and delicious fruits, carefully selected for your everyday needs.",
    imageUrl: "/images/hero/fresh-fruits.svg",
    imageAlt:
      "A basket filled with fresh fruits including oranges, apples, bananas, grapes, and lemons.",
  },
  {
    id: "fresh-vegetables",
    eyebrow: "Farm-fresh greens",
    heading: "Fresh Vegetables for Healthy Meals",
    description:
      "Discover quality vegetables and bring freshness to your daily meals.",
    imageUrl: "/images/hero/fresh-vegetables.svg",
    imageAlt:
      "A basket filled with fresh vegetables including broccoli, carrots, tomatoes, bell peppers, and leafy greens.",
  },
  {
    id: "daily-essentials",
    eyebrow: "Everyday essentials",
    heading: "Everything You Need, All in One Place",
    description:
      "Find your everyday grocery essentials with a convenient shopping experience.",
    imageUrl: "/images/hero/daily-essentials.svg",
    imageAlt:
      "A grocery bag filled with everyday essentials including milk, bread, eggs, juice, and pantry staples.",
  },
];

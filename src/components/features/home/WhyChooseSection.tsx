import { Leaf, ShieldCheck, Truck, Wallet } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

const WHY_CHOOSE_BENEFITS = [
  {
    title: "Fresh and Quality Products",
    description: "Get fresh and quality grocery products.",
    icon: Leaf,
  },
  {
    title: "Affordable Prices",
    description: "Shop for everyday groceries at affordable prices.",
    icon: Wallet,
  },
  {
    title: "Fast Home Delivery",
    description: "Receive your grocery orders at home.",
    icon: Truck,
  },
  {
    title: "Secure Payment System",
    description: "Enjoy a secure payment experience.",
    icon: ShieldCheck,
  },
] as const;

export function WhyChooseSection() {
  return (
    <section
      aria-labelledby="home-why-choose-heading"
      className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8"
    >
      <h2
        id="home-why-choose-heading"
        className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl"
      >
        Why Choose GreenBasket?
      </h2>

      <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {WHY_CHOOSE_BENEFITS.map((benefit) => {
          const Icon = benefit.icon;

          return (
            <Card
              key={benefit.title}
              className="group h-full gap-0 border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-primary/30 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <CardContent className="flex h-full flex-col gap-3 p-5 sm:p-6">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground motion-reduce:transition-none">
                  <Icon aria-hidden="true" className="size-5" />
                </span>

                <div className="space-y-1.5">
                  <h3 className="min-h-11 text-base font-semibold leading-snug text-neutral-900">
                    {benefit.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-neutral-600">
                    {benefit.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

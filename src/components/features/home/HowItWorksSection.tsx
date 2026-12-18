import {
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  PackageCheck,
  Search,
  ShoppingCart,
} from "lucide-react";
import { cn } from "cn";

import { Card, CardContent } from "@/components/ui/card";

const HOW_IT_WORKS_STEPS = [
  {
    title: "Browse Products",
    description: "Explore available grocery products.",
    icon: Search,
  },
  {
    title: "Add to Cart",
    description: "Select products and add them to your cart.",
    icon: ShoppingCart,
  },
  {
    title: "Checkout",
    description: "Provide delivery information and review your order total.",
    icon: ClipboardCheck,
  },
  {
    title: "Make Payment",
    description:
      "Choose Cash on Delivery or pay through the online payment system.",
    icon: CreditCard,
  },
  {
    title: "Get Your Delivery",
    description:
      "The store manager processes the order and updates its delivery status.",
    icon: PackageCheck,
  },
] as const;

export function HowItWorksSection() {
  return (
    <section
      aria-labelledby="home-how-it-works-heading"
      className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8"
    >
      <h2
        id="home-how-it-works-heading"
        className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl"
      >
        How It Works
      </h2>

      <ol className="mt-8 grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5">
        {HOW_IT_WORKS_STEPS.map((step, index) => {
          const Icon = step.icon;
          const isLastStep = index === HOW_IT_WORKS_STEPS.length - 1;

          return (
            <li
              key={step.title}
              className={cn(
                "relative",
                isLastStep &&
                  "sm:col-span-2 sm:mx-auto sm:w-[calc(50%_-_0.5rem)] lg:col-span-1 lg:mx-0 lg:w-auto"
              )}
            >
              <Card className="group h-full gap-0 border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-primary/30 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <CardContent className="flex h-full flex-col gap-4 p-5 lg:p-4 xl:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground motion-reduce:transition-none">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span className="shrink-0 rounded-full bg-primary/5 px-2 py-0.5 text-[11px] font-bold tracking-wide text-primary/80 ring-1 ring-primary/10">
                      Step {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="min-h-11 text-base font-semibold leading-snug text-neutral-900">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-neutral-600">
                      {step.description}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {!isLastStep ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -right-[18px] z-10 hidden size-4 -translate-y-1/2 items-center justify-center rounded-full bg-white text-primary ring-1 ring-neutral-200 lg:flex"
                >
                  <ChevronRight className="size-3" />
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

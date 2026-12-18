"use client";

import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { ArrowRight, ChevronLeft, ChevronRight, Leaf } from "lucide-react";
import {
  useCallback,
  useEffect,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  HERO_AUTOPLAY_INTERVAL_MS,
  HERO_CTA_HREF,
  HERO_CTA_LABEL,
  HERO_SLIDES,
} from "@/constants/hero";

const SLIDE_COUNT = HERO_SLIDES.length;

function usePrefersReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);

    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  return prefersReducedMotion;
}

export function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const [isDocumentVisible, setIsDocumentVisible] = useState(true);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const updateVisibility = () => setIsDocumentVisible(!document.hidden);

    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);

    return () =>
      document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  const goToSlide = useCallback((index: number) => {
    setActiveIndex(((index % SLIDE_COUNT) + SLIDE_COUNT) % SLIDE_COUNT);
  }, []);

  const goToPrevious = useCallback(() => {
    setActiveIndex((current) => (current - 1 + SLIDE_COUNT) % SLIDE_COUNT);
  }, []);

  const goToNext = useCallback(() => {
    setActiveIndex((current) => (current + 1) % SLIDE_COUNT);
  }, []);

  const isPaused = isHovered || isKeyboardFocused || isTouching;

  useEffect(() => {
    if (prefersReducedMotion || isPaused || !isDocumentVisible) {
      return;
    }

    const timer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % SLIDE_COUNT);
    }, HERO_AUTOPLAY_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [activeIndex, isDocumentVisible, isPaused, prefersReducedMotion]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToPrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToNext();
    }
  };

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    setIsKeyboardFocused(
      event.target instanceof HTMLElement &&
        event.target.matches(":focus-visible")
    );
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const nextFocusedElement = event.relatedTarget;

    if (
      !(nextFocusedElement instanceof Node) ||
      !event.currentTarget.contains(nextFocusedElement)
    ) {
      setIsKeyboardFocused(false);
    }
  };

  return (
    <section
      aria-labelledby="home-hero-heading"
      className="relative isolate overflow-hidden border-b border-neutral-200/70 bg-emerald-950"
    >
      <h1 id="home-hero-heading" className="sr-only">
        GreenBasket — Fresh groceries from local stores, delivered to your
        basket.
      </h1>

      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="GreenBasket grocery highlights"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onTouchStart={() => setIsTouching(true)}
        onTouchEnd={() => setIsTouching(false)}
        onTouchCancel={() => setIsTouching(false)}
        className="group relative h-[620px] w-full overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-inset sm:h-[640px] lg:h-[680px]"
      >
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === activeIndex;

          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${SLIDE_COUNT}`}
              aria-hidden={!isActive}
              inert={!isActive}
              className={cn(
                "absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none",
                isActive
                  ? "z-10 opacity-100"
                  : "pointer-events-none z-0 opacity-0"
              )}
            >
              <Image
                src={slide.imageUrl}
                alt={slide.imageAlt}
                fill
                unoptimized
                preload={index === 0}
                loading={index === 0 ? undefined : "lazy"}
                sizes="100vw"
                className={cn(
                  "object-cover object-[72%_center] transition-transform duration-[7000ms] ease-out motion-reduce:transition-none lg:object-center",
                  isActive ? "scale-105" : "scale-100"
                )}
              />

              <div
                aria-hidden="true"
                className="absolute inset-0 bg-emerald-950/55 lg:bg-emerald-950/25"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-emerald-950/95 via-emerald-950/75 to-emerald-950/25 lg:via-emerald-950/65 lg:to-emerald-950/10"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-emerald-950/75 via-emerald-950/10 to-emerald-950/20"
              />

              <div className="relative z-10 mx-auto flex h-full max-w-7xl items-center px-4 pt-10 pb-28 sm:px-6 sm:pt-12 sm:pb-28 lg:px-8 lg:pt-14 lg:pb-32">
                <div className="max-w-xl lg:max-w-2xl">
                  <div
                    className={cn(
                      "transition-all delay-100 duration-700 ease-out motion-reduce:transition-none",
                      isActive
                        ? "translate-y-0 opacity-100"
                        : "translate-y-3 opacity-0"
                    )}
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-emerald-100 uppercase sm:text-sm">
                      <Leaf className="size-4 text-lime-300" />
                      {slide.eyebrow}
                    </span>

                    <h2 className="mt-4 text-[2rem] leading-[1.14] font-bold tracking-tight text-balance text-white sm:mt-5 sm:text-5xl lg:text-[3.25rem] xl:text-6xl">
                      {slide.heading}
                    </h2>

                    <p className="mt-4 max-w-lg text-base leading-relaxed text-emerald-50/90 sm:mt-5 sm:text-lg">
                      {slide.description}
                    </p>

                    <div className="mt-7 sm:mt-8">
                      <Link
                        href={HERO_CTA_HREF}
                        tabIndex={isActive ? 0 : -1}
                        className={cn(
                          buttonVariants({ size: "lg" }),
                          "h-11 gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-primary shadow-sm hover:bg-emerald-50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-emerald-950 sm:h-12 sm:px-7 sm:text-base"
                        )}
                      >
                        {HERO_CTA_LABEL}
                        <ArrowRight className="size-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        <div className="absolute inset-x-0 bottom-0 z-20">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 pb-5 sm:px-6 sm:pb-6 lg:px-8 lg:pb-7">
            <div
              role="group"
              aria-label="Choose a hero slide"
              className="flex items-center"
            >
              {HERO_SLIDES.map((slide, index) => {
                const isActive = index === activeIndex;

                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => goToSlide(index)}
                    aria-label={`Show slide ${index + 1} of ${SLIDE_COUNT}: ${slide.heading}`}
                    aria-current={isActive ? "true" : undefined}
                    className="group/dot flex h-10 w-8 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "block h-2 rounded-full transition-all duration-300 motion-reduce:transition-none",
                        isActive
                          ? "w-7 bg-white"
                          : "w-2.5 bg-white/45 group-hover/dot:bg-white/75"
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Hero slide navigation"
              className="flex items-center gap-2"
            >
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={goToPrevious}
                aria-label="Previous slide"
                className="size-10 rounded-full border-white/30 bg-white/10 text-white backdrop-blur-sm hover:bg-white hover:text-primary focus-visible:border-white focus-visible:ring-white/60 sm:size-11"
              >
                <ChevronLeft className="size-5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={goToNext}
                aria-label="Next slide"
                className="size-10 rounded-full border-white/30 bg-white/10 text-white backdrop-blur-sm hover:bg-white hover:text-primary focus-visible:border-white focus-visible:ring-white/60 sm:size-11"
              >
                <ChevronRight className="size-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

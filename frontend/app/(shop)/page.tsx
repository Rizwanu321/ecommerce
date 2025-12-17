import { HeroSection } from "./components/hero-section";
import { CategoryShowcase } from "./components/category-showcase";
import { FeaturedProducts } from "./components/featured-products";
import { DealsSection } from "./components/deals-section";
import { Newsletter } from "./components/newsletter";
import { TrustBadges } from "./components/trust-badges";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      {/* Hero Carousel */}
      <HeroSection />
      
      {/* Trust Badges */}
      <TrustBadges />
      
      {/* Shop by Category */}
      <CategoryShowcase />
      
      {/* Deals of the Day */}
      <DealsSection />
      
      {/* Featured Products */}
      <FeaturedProducts />
      
      {/* Newsletter Subscription */}
      <Newsletter />
    </div>
  );
}

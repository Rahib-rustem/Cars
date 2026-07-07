import { HeroSection } from '../components/HeroSection';
import { WhyUs } from '../components/WhyUs';
import { FeaturedListings } from '../components/FeaturedListings';

export function HomepageView() {
  return (
    <>
      <HeroSection />
      <FeaturedListings />
      <WhyUs />
    </>
  );
}

import React from 'react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { HeroSection } from '../components/landing/HeroSection';
import { LiveStatsBar } from '../components/landing/LiveStatsBar';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { FeaturesSection } from '../components/landing/FeaturesSection';
import { SecurityTrustSection } from '../components/landing/SecurityTrustSection';
import { TechStackSection } from '../components/landing/TechStackSection';
import { FAQSection } from '../components/landing/FAQSection';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-navy-900 text-slate-100">
      <Navbar />
      <main>
        <HeroSection />
        <LiveStatsBar />
        <HowItWorksSection />
        <FeaturesSection />
        <SecurityTrustSection />
        <TechStackSection />
        <FAQSection />
      </main>
      <Footer />
    </div>
  );
};

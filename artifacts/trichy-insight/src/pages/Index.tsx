import { usePortalBranding } from "@/lib/portal-branding";
import { isCustomerPortal } from "@/lib/portal-runtime";
import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import YouTubeLiveSection from "@/components/YouTubeLiveSection";
import LatestNews from "@/components/LatestNews";
import CategorySection from "@/components/CategorySection";
import RateCard from "@/components/RateCard";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

const Index = () => {
  const { branding } = usePortalBranding();
  const customer = isCustomerPortal();
  useEffect(() => {
    if (customer) document.title = branding.name;
  }, [branding.name, customer]);
  const { user } = useAuth();

  useEffect(() => {
    const trackView = async () => {
      await supabase.from("page_view_events").insert({
        path: window.location.pathname,
        referrer: document.referrer || null,
        user_agent: navigator.userAgent || null,
        viewer_id: user?.id ?? null,
      });
    };

    void trackView();
  }, [user?.id]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      {customer ? (
        <section className="border-b bg-muted/30">
          <div className="container py-10 sm:py-16">
            <h1 className="font-heading text-3xl font-bold sm:text-5xl">{branding.name}</h1>
            {branding.tagline && <p className="mt-3 text-muted-foreground">{branding.tagline}</p>}
          </div>
        </section>
      ) : <HeroSection />}
      <YouTubeLiveSection />
      <LatestNews />
      {!customer && <CategorySection />}
      {!customer && <RateCard />}
      <Footer />
    </div>
  );
};

export default Index;

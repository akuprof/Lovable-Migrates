import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import HLSLiveSection from "@/components/HLSLiveSection";
import LatestNews from "@/components/LatestNews";
import CategorySection from "@/components/CategorySection";
import RateCard from "@/components/RateCard";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { loadSiteSettingsDB } from "@/lib/site-settings";

const Index = () => {
  const { user } = useAuth();
  const [streamKey, setStreamKey] = useState("trichy");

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

  useEffect(() => {
    loadSiteSettingsDB()
      .then((s) => setStreamKey(s.obsStreamKey || "trichy"))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <HeroSection />
      <HLSLiveSection streamKey={streamKey} />
      <LatestNews />
      <CategorySection />
      <RateCard />
      <Footer />
    </div>
  );
};

export default Index;

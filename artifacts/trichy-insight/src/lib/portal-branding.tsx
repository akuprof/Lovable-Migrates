import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isCustomerPortal } from "@/lib/portal-runtime";
import legacyLogo from "@/assets/logo.png";

const defaults = { name: "செய்தித் தளம்", tagline: "", logo_url: "", theme: "red" };
const legacy = { name: "Trichy Insight", tagline: "திருச்சிராப்பள்ளி", logo_url: legacyLogo, theme: "red" };
export const portalThemes: Record<string, string> = {
  red: "0 75% 42%",
  blue: "218 75% 43%",
  green: "153 72% 28%",
  purple: "267 57% 43%",
};

const PortalContext = createContext({ branding: legacy, save: async (_branding: typeof defaults) => {} });

export function PortalBrandingProvider({ children }: { children: ReactNode }) {
  const customer = isCustomerPortal();
  const [branding, setBranding] = useState(customer ? defaults : legacy);

  useEffect(() => {
    if (!customer) return;
    let active = true;
    void supabase.from("portal_branding").select("name, tagline, logo_url, theme")
      .eq("id", 1).single().then(({ data }) => {
        if (active && data) setBranding(data);
      });
    return () => { active = false; };
  }, [customer]);

  useEffect(() => {
    if (!customer) return;
    document.documentElement.style.setProperty("--primary", portalThemes[branding.theme] ?? portalThemes.red);
  }, [branding.theme, customer]);

  async function save(next: typeof defaults) {
    const { data, error } = await supabase.from("portal_branding")
      .update(next).eq("id", 1).select("name, tagline, logo_url, theme").single();
    if (error) throw error;
    setBranding(data);
  }

  return <PortalContext.Provider value={{ branding, save }}>{children}</PortalContext.Provider>;
}

export const usePortalBranding = () => useContext(PortalContext);

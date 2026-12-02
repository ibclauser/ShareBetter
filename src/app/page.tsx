import { HowSection } from "@/components/how-section";
import { Hero } from "@/components/hero";
import { IntentSection } from "@/components/intent-section";
import { JoinSection } from "@/components/join-section";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <IntentSection />
        <HowSection />
        <JoinSection />
      </main>
      <SiteFooter />
    </>
  );
}

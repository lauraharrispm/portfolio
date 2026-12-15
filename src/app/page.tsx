import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import AskChat from "@/components/AskChat";
import FounderSituations from "@/components/FounderSituations";
import EngagementMenu from "@/components/EngagementMenu";
import WorkSummary from "@/components/WorkSummary";
import Recommendations from "@/components/Recommendations";
import FAQ from "@/components/FAQ";
import LetsChat from "@/components/LetsChat";
import Footer from "@/components/Footer";

// Read once, server-side, so the flag never reaches the client bundle.
// When false, the section is omitted entirely (not just hidden), so
// there's no leftover #ask anchor or gap before Recommendations.
const chatEnabled = process.env.CHAT_ENABLED === "true";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <FounderSituations />
        <EngagementMenu />
        <WorkSummary />
        <FAQ />
        {chatEnabled && <AskChat />}
        <Recommendations />
        <LetsChat />
      </main>
      <Footer />
    </>
  );
}

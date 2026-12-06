import type { Metadata } from "next";
import "./fonts.css";
import "./replica.css";
import { Blog, Cta, Details, Faq, Footer, Friends } from "./_sections/Bottom";
import { Free, Inside, OnTrack, Showcases } from "./_sections/Middle";
import { Explore, Features, Intro, Trio } from "./_sections/Top";

// Layout study of family.co rebuilt with Mori Prep content. Kept out of search.
export const metadata: Metadata = {
  title: "Replica",
  robots: { index: false, follow: false },
};

export default function ReplicaPage() {
  return (
    <div className="fr">
      <Intro />
      <Explore />
      <Trio />
      <Features />
      <Showcases />
      <Free />
      <OnTrack />
      <Inside />
      <Blog />
      <Details />
      <Friends />
      <Faq />
      <Cta />
      <Footer />
    </div>
  );
}

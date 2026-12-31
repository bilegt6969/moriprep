"use client";

import { auth } from "@/lib/firebase";
import Navbar from "components/Heading/Navbar";
import type { Auth } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { SITE_GRAPH } from "@/lib/structured-data";
import { JsonLd } from "components/json-ld";
import CTA from "./components/CTA";
import { Explore } from "./components/Explore";
import { Faq } from "./components/Faq";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import LatestFromFamily from "./components/Testimonials";
import { Details } from "./components/landing/Details";
import { Inside, OnTrack } from "./components/landing/Habits";
import { Showcases } from "./components/landing/Showcases";
import { SocialComments } from "./components/landing/SocialComments";
import { Trio } from "./components/landing/Trio";
import { ZeroCost } from "./components/landing/ZeroCost";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth as Auth, (user) => {
      // Don't redirect from landing page - let user choose where to go
      // if (user) {
      //   router.push("/overview");
      // }
    });
    return () => unsubscribe();
  }, [router]);

  return (
    <>
      <JsonLd data={SITE_GRAPH} />
      <Navbar
        siteName="Mori Prep"
        categories={[
          { label: "Practice", href: "/question-rush" },
          {
            label: "Lessons",
            href: "/lessons",
          },
          { label: "History", href: "/history" },
          { label: "Leaderboard", href: "/leaderboard" },
        ]}
        showBanner={false}
      />
      <main className="lp min-h-screen bg-white">
        <Hero />
        <Explore />
        <Trio />
        <Showcases />
        <OnTrack />
        <Inside />
        <ZeroCost />
        {/* <Onboarding /> */}
        <Details />
        <SocialComments />
        <LatestFromFamily />
        <Faq />
        <CTA />
        <Footer />
      </main>
    </>
  );
}

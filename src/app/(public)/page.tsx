import type { Metadata } from "next";
import { ScrollWorldLanding } from "@/components/landing/ScrollWorldLanding";

export const metadata: Metadata = {
  title: "KeyStack | Open-Source Software Licensing & Auth",
  description:
    "Self-hosted, 100% free software licensing and authentication platform built with Next.js, PostgreSQL, Better Auth, Argon2id, and Backblaze B2.",
};

const LandingPage = () => {
  return <ScrollWorldLanding />;
};

export default LandingPage;

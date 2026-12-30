import PixoraClient from "@/components/pixora-client";

export default function Home() {
  const demoMode =
    process.env.VERCEL_ENV === "preview" ||
    (process.env.NODE_ENV !== "production" && process.env.DEMO_OTP_ENABLED === "true");
  return <PixoraClient demoMode={demoMode} />;
}

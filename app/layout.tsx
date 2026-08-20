import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const viewport: Viewport = {
  themeColor: "#100b1f",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  const metadataBase = new URL(`${protocol}://${host}`);
  return {
    metadataBase,
    title: "CogRats — Consistência vence",
    description: "Competição de atividade física baseada em frequência, consistência e até 3 pontos por dia.",
    applicationName: "CogRats",
    manifest: "/manifest.webmanifest",
    icons: { icon: "/cograts-logo-v2.png", apple: "/cograts-logo-v2.png", shortcut: "/cograts-logo-v2.png" },
    openGraph: { title: "CogRats — Todo dia conta", description: "Treine, registre e avance no ranking. Até 3 pontos por dia.", type: "website", locale: "pt_BR", images: [{ url: "/og.png", width: 1200, height: 630, alt: "CogRats — competição de consistência física" }] },
    twitter: { card: "summary_large_image", title: "CogRats — Todo dia conta", description: "Treine, registre e avance no ranking.", images: ["/og.png"] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body className={`${geistSans.variable} ${geistMono.variable}`}>{children}</body></html>;
}

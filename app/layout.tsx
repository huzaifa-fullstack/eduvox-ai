import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ClientErrorHandlerWrapper from "@/components/ClientErrorHandlerWrapper";
import ClerkErrorInterceptor from "@/components/ClerkErrorInterceptor";
import ClerkServiceWorkerRegistration from "@/components/ClerkServiceWorkerRegistration";

export const metadata: Metadata = {
  title: "EduVox",
  description: "Real-time AI Teaching Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,200..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-bricolage antialiased">
        <ClerkProvider appearance={{ variables: { colorPrimary: "#fe5933" } }}>
          <ClientErrorHandlerWrapper />
          <ClerkErrorInterceptor />
          <ClerkServiceWorkerRegistration />
          <Navbar />
          {children}
          <Footer />
          <SpeedInsights />
        </ClerkProvider>
      </body>
    </html>
  );
}

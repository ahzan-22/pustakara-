import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import Navbar from "@/components/layout/navbar"
import Footer from "@/components/layout/footer"
import { PageTransition } from "@/components/layout/page-transition"
import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "Pustakara",
  description: "Perpustakaan Digital",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="relative min-h-full flex flex-col">
        {/* Aurora background: cahaya ungu/biru transparan agar latar tidak flat.
            absolute + -z-10 supaya selalu di belakang konten (butuh body relative). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-40 left-1/2 h-[36rem] w-[56rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-purple-600/25 via-blue-600/20 to-cyan-500/20 blur-3xl" />
          <div className="absolute top-1/3 -left-40 h-96 w-96 rounded-full bg-indigo-600/15 blur-3xl" />
          <div className="absolute right-0 bottom-0 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
        </div>

        <Navbar />
        <PageTransition>
          {/* flex-1 pada wrapper children agar konten mengisi ruang
              yang tersedia dan footer selalu ditempatkan di bawah layar. */}
          <div className="flex-1">{children}</div>
          <Footer />
        </PageTransition>
        <Toaster />
      </body>
    </html>
  )
}

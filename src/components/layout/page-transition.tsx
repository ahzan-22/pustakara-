"use client"

import { usePathname } from "next/navigation"
import { motion } from "framer-motion"

/**
 * Wrapper client untuk fade-in antar halaman (layout.tsx tetap Server
 * Component karena mengekspor `metadata`). Key = pathname supaya animasi
 * jalan ulang tiap pindah halaman — layout App Router tidak di-remount.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <motion.main
      key={pathname}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen flex-1 flex flex-col"
    >
      {children}
    </motion.main>
  )
}

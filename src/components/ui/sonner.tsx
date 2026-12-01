"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

// next-themes tidak dipakai karena proyek belum punya ThemeProvider;
// theme="system" mengikuti prefers-color-scheme dari sonner.
function Toaster(props: ToasterProps) {
  return <Sonner theme="system" className="toaster group" {...props} />
}

export { Toaster }

"use client"

import { useState } from "react"
import type { FormEvent } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { BookOpen, Loader2, Plus, Search } from "lucide-react"
import { searchBooks, type GoogleBook } from "@/lib/google-books"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

/**
 * Dialog pencarian buku (Google Books -> fallback Open Library).
 * Hasil yang dipilih dikirim ke POST /api/admin/books (stok awal 1/1),
 * lalu `router.refresh()` agar tabel Server Component ikut ter-update.
 */
export function AddBookDialog() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<GoogleBook[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState("")
  const [addingId, setAddingId] = useState<string | null>(null)
  const [addError, setAddError] = useState("")

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return

    setSearching(true)
    setSearchError("")
    setResults([])

    try {
      const items = await searchBooks(q)
      setResults(items)
      if (items.length === 0) {
        setSearchError("Buku tidak ditemukan.")
      }
    } catch {
      setSearchError("Gagal mencari buku. Coba lagi nanti.")
    } finally {
      setSearching(false)
    }
  }

  const handleAdd = async (book: GoogleBook) => {
    setAddingId(book.id)
    setAddError("")

    try {
      const res = await fetch("/api/admin/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: book.id,
          title: book.title,
          author: book.author,
          cover_url: book.thumbnail,
        }),
      })

      const data = (await res.json().catch(() => ({}))) as {
        error?: string
        success?: boolean
      }

      if (!res.ok) {
        setAddError(data.error || "Gagal menambahkan buku")
        return
      }

      // Berhasil: tutup dialog, reset pencarian, perbarui tabel admin
      setOpen(false)
      setQuery("")
      setResults([])
      router.refresh()
    } catch {
      setAddError("Terjadi kesalahan jaringan")
    } finally {
      setAddingId(null)
    }
  }

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) {
      setQuery("")
      setResults([])
      setSearchError("")
      setAddError("")
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Tambah Buku Baru
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tambah Buku Baru</DialogTitle>
          <DialogDescription>
            Cari buku dari Google Books atau Open Library, lalu tambahkan ke
            katalog dengan stok awal 1 salinan.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSearch} className="flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul buku…"
            aria-label="Cari judul buku"
          />
          <Button type="submit" variant="outline" disabled={searching}>
            {searching ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="mr-1.5 h-4 w-4" aria-hidden="true" />
            )}
            Cari
          </Button>
        </form>

        {searchError && (
          <p className="text-sm text-muted-foreground">{searchError}</p>
        )}
        {addError && <p className="text-sm text-destructive">{addError}</p>}

        <div className="space-y-2">
          {results.map((book) => (
            <div
              key={book.id}
              className="flex items-center gap-3 rounded-lg border border-border p-2"
            >
              {book.thumbnail ? (
                <Image
                  src={book.thumbnail}
                  alt={`Cover ${book.title}`}
                  width={36}
                  height={50}
                  className="h-[50px] w-9 shrink-0 rounded object-cover ring-1 ring-border"
                />
              ) : (
                <div className="flex h-[50px] w-9 shrink-0 items-center justify-center rounded bg-muted ring-1 ring-border">
                  <BookOpen className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{book.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {book.author || "Penulis tidak diketahui"}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => handleAdd(book)}
                disabled={addingId !== null}
              >
                {addingId === book.id ? "Menambah…" : "Tambahkan"}
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

'use client';

import Link from "next/link"
import { useCallback, useState } from "react"
import { motion } from "framer-motion"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

import { searchBooks, type GoogleBook } from "@/lib/google-books"

const FEATURED_BOOKS = [
  { id: "Xg9aEAAAQBAJ", title: "Atomic Habits", author: "James Clear", thumbnail: "https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg" },
  { id: "3JcqEAAAQBAJ", title: "Filosofi Teras", author: "Henry Manampiring", thumbnail: "https://covers.openlibrary.org/b/isbn/9786024125183-L.jpg" },
  { id: "Q7xPDwAAQBAJ", title: "Bumi Manusia", author: "Pramoedya Ananta Toer", thumbnail: "https://covers.openlibrary.org/b/isbn/9789799731234-L.jpg" },
  { id: "N2CkDwAAQBAJ", title: "Laskar Pelangi", author: "Andrea Hirata", thumbnail: "https://covers.openlibrary.org/b/isbn/9789793062792-L.jpg" },
  { id: "T1XhDwAAQBAJ", title: "The Psychology of Money", author: "Morgan Housel", thumbnail: "https://covers.openlibrary.org/b/isbn/9780857197689-L.jpg" },
  { id: "wrOQLV6xB-wC", title: "Harry Potter and the Sorcerer's Stone", author: "J.K. Rowling", thumbnail: "https://covers.openlibrary.org/b/isbn/9780590353427-L.jpg" },
  { id: "1Ei-DwAAQBAJ", title: "Sapiens", author: "Yuval Noah Harari", thumbnail: "https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg" },
  { id: "2cTbDwAAQBAJ", title: "The Midnight Library", author: "Matt Haig", thumbnail: "https://covers.openlibrary.org/b/isbn/9780525559474-L.jpg" }
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState<GoogleBook[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();

      if (!query.trim()) {
        // Pencarian dikosongkan: kembali menampilkan rekomendasi
        setBooks([]);
        setSearched(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const results = await searchBooks(query);
        setBooks(results);
        setSearched(true);
      } catch {
        setError("Gagal memuat hasil pencarian. Coba lagi nanti.");
        setBooks([]);
        setSearched(true);
      } finally {
        setLoading(false);
      }
    },
    [query],
  );

  return (
    <div className="min-h-screen text-foreground">
      <section className="px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-12">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-4">
              Temukan Buku Berikutnya
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Jelajahi jutaan buku dari Google Books. Cari judul, penulis, atau topik yang Anda sukai.
            </p>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                placeholder="Cari buku… (contoh: Harry Potter, Python, Filsafat)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearch(e);
                  }
                }}
                className="flex-1"
                disabled={loading}
              />
              <Button type="submit" disabled={loading} className="shrink-0">
                {loading ? "Mencari…" : "Cari"}
              </Button>
            </div>
          </form>

          {error && (
            <div className="mt-4 p-3 rounded-lg border border-destructive/20 bg-destructive/10 text-destructive text-sm">
              {error}
            </div>
          )}

          {/* Results Grid */}
          {loading ? (
            <div className="mt-10 flex flex-col items-center justify-center gap-3 p-8">
              <Loader2
                className="h-8 w-8 animate-spin text-primary"
                aria-hidden="true"
              />
              <span className="font-medium text-muted-foreground">
                Mencari buku…
              </span>
            </div>
          ) : searched ? (
            // --- Hasil pencarian user (menggantikan rekomendasi) ---
            books.length > 0 ? (
              <>
                <div className="mt-8 mb-4 text-sm font-medium text-muted-foreground">
                  Menampilkan {books.length} hasil
                </div>
                <BookGrid books={books} />
              </>
            ) : (
              <div className="mt-10 text-center text-muted-foreground">
                Buku tidak ditemukan. Coba kata kunci lain.
              </div>
            )
          ) : (
            // --- Rekomendasi statis sebelum user mencari ---
            <>
              <div className="mt-10 mb-4">
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
                  Rekomendasi Buku Populer
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Pilihan buku populer untuk Anda jelajahi sebelum mulai mencari.
                </p>
              </div>

              <BookGrid books={FEATURED_BOOKS} />
            </>
          )}
        </div>
      </section>
    </div>
  );
}

// Komponen satu buku untuk grid rekomendasi & hasil pencarian.
function BookGrid({ books }: { books: GoogleBook[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {books.map((book, index) => (
        <BookCard key={book.id || `book-${index}`} book={book} />
      ))}
    </div>
  );
}

// Komponen kartu buku tunggal: menampung gambar (HTML img) + teks.
function BookCard({ book }: { book: GoogleBook }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Link key={book.id} href={`/books/${book.id}`}>
      <motion.div
        whileHover={{ scale: 1.05, y: -10 }}
        transition={{ type: "spring", stiffness: 300 }}
        className="h-full"
      >
        <Card className="flex h-full cursor-pointer border border-white/10 bg-white/5 shadow-lg shadow-black/20 backdrop-blur-md transition-shadow duration-200 hover:shadow-xl hover:shadow-primary/20">
          <CardHeader className="p-0">
            <div className="relative aspect-[2/3] w-full overflow-hidden rounded-r-md rounded-l-sm bg-muted shadow-2xl [perspective:1000px] before:content-[''] before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-gradient-to-r before:from-foreground/40 before:to-transparent">
              {imgFailed ? (
                <img
                  src="https://placehold.co/400x600/1a1a1a/ffffff?text=No+Cover"
                  alt={`Cover buku ${book.title}`}
                  className="object-cover w-full h-full aspect-[2/3] rounded-r-md rounded-l-sm transition-transform duration-300 ease-in-out hover:[transform:rotateY(-15deg)_scale(1.05)]"
                />
              ) : book.thumbnail ? (
                <img
                  src={book.thumbnail}
                  alt={`Cover buku ${book.title}`}
                  className="object-cover w-full h-full aspect-[2/3] rounded-r-md rounded-l-sm transition-transform duration-300 ease-in-out hover:[transform:rotateY(-15deg)_scale(1.05)]"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <img
                  src="https://placehold.co/400x600/1a1a1a/ffffff?text=No+Cover"
                  alt={`Cover buku ${book.title}`}
                  className="object-cover w-full h-full aspect-[2/3] rounded-r-md rounded-l-sm transition-transform duration-300 ease-in-out hover:[transform:rotateY(-15deg)_scale(1.05)]"
                />
              )}
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col">
            <CardTitle className="line-clamp-2 leading-snug">
              {book.title}
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground line-clamp-1">
              {book.author || "Penulis tidak diketahui"}
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </Link>
  );
}
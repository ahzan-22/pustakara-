import { Suspense } from "react"
import Link from "next/link"
import Image from "next/image"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { BookOpen, ShieldCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { EditStockDialog } from "./edit-stock-dialog"
import { AddBookDialog } from "./add-book-dialog"

// --- Tipe data ---

type AdminBookRow = {
  id: string
  title: string
  author: string
  cover_url?: string | null
  total_copies: number
  available_copies: number
}

// --- Skeleton ---

function AdminBooksFallback() {
  return (
    <main className="container mx-auto max-w-5xl px-4 pb-16 sm:px-6">
      <div className="h-8 w-96 max-w-full animate-pulse rounded-md bg-muted" />
      <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded-md bg-muted" />
      <div className="mt-8 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-14 w-full animate-pulse rounded-xl bg-muted"
          />
        ))}
      </div>
    </main>
  )
}

// --- Konten utama ---

async function AdminBooksContent() {
  await connection()

  const supabase = await createClient()

  const {
    data: { session },
  } = await supabase.auth.getSession()

  // Belum login -> halaman utama
  if (!session) {
    redirect("/")
  }

  // Cek role admin dari tabel profiles
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", session.user.id)
    .single()

  if (profileError || !profile || profile.role !== "admin") {
    redirect("/")
  }

  // Ambil semua buku
  const { data: books, error: booksError } = await supabase
    .from("books")
    .select("id, title, author, cover_url, total_copies, available_copies")
    .order("title", { ascending: true })

  if (booksError || !books) {
    console.error(
      "Gagal memuat daftar buku:",
      booksError?.message,
      booksError?.code,
    )
  }

  const rows = (books ?? []) as AdminBookRow[]

  return (
    <main className="container mx-auto max-w-5xl px-4 pb-16 sm:px-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Admin Panel — Manajemen Stok Buku
          </h1>
        </div>
        <p className="text-sm text-muted-foreground sm:text-base">
          Lihat daftar buku dan ubah stok total maupun tersedia secara manual.
        </p>
      </div>

      <div className="mt-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {rows.length} buku di katalog
          </p>
          <AddBookDialog />
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
              <BookOpen className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
            </div>
            <p className="text-base font-medium">Belum ada buku di katalog.</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Buku yang ditambahkan ke database akan muncul di sini.
            </p>
          </div>
        ) : (
          <Card className="p-0">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cover</TableHead>
                    <TableHead>Judul</TableHead>
                    <TableHead>Penulis</TableHead>
                    <TableHead className="text-right">Total Stok</TableHead>
                    <TableHead className="text-right">Stok Tersedia</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((book) => (
                    <TableRow key={book.id}>
                      <TableCell>
                        {book.cover_url ? (
                          <Image
                            src={book.cover_url}
                            alt={`Cover ${book.title}`}
                            width={40}
                            height={56}
                            className="h-14 w-10 rounded-md object-cover ring-1 ring-border"
                          />
                        ) : (
                          <div className="flex h-14 w-10 items-center justify-center rounded-md bg-muted ring-1 ring-border">
                            <BookOpen
                              className="h-5 w-5 text-muted-foreground"
                              aria-hidden="true"
                            />
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="max-w-[16rem] whitespace-normal font-medium">
                        {book.title}
                      </TableCell>
                      <TableCell className="max-w-[12rem] whitespace-normal text-sm text-muted-foreground">
                        {book.author}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {book.total_copies}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant="outline"
                          className={
                            book.available_copies > 0
                              ? "border-emerald-200 bg-emerald-100 text-emerald-800"
                              : "border-red-200 bg-red-100 text-red-800"
                          }
                        >
                          {book.available_copies}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          <EditStockDialog
                            bookId={book.id}
                            title={book.title}
                            totalCopies={book.total_copies}
                            availableCopies={book.available_copies}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  )
}

// --- Halaman ---

export default function AdminBooksPage() {
  return (
    <div className="min-h-screen text-foreground">
      <nav className="container mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <Link
          href="/admin/loans"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          ← Kembali ke Panel Admin
        </Link>
      </nav>

      <Suspense fallback={<AdminBooksFallback />}>
        <AdminBooksContent />
      </Suspense>
    </div>
  )
}

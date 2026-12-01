import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { sanitizeBookData, sanitizeGoogleBooksId } from "@/lib/book-data"

/**
 * POST /api/admin/books
 * Body: { id, title, author, cover_url }
 *
 * Tambah buku baru dari hasil pencarian Google Books/Open Library dengan
 * stok awal 1/1. Ditolak (409) jika buku sudah ada di tabel books.
 * Hanya user dengan role 'admin' yang diizinkan.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()

    // 1. Autentikasi
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: "Anda harus login terlebih dahulu" },
        { status: 401 },
      )
    }

    // 2. Otorisasi: hanya admin
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "Profil pengguna tidak ditemukan" },
        { status: 403 },
      )
    }

    if (profile.role !== "admin") {
      return NextResponse.json(
        { error: "Hanya admin yang dapat menambah buku" },
        { status: 403 },
      )
    }

    // 3. Validasi & rapikan payload
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: "Payload tidak valid" },
        { status: 400 },
      )
    }

    const record = (body ?? {}) as Record<string, unknown>
    const googleBooksId = sanitizeGoogleBooksId(record.id)
    const book = sanitizeBookData(record)

    if (!googleBooksId) {
      return NextResponse.json(
        { error: "ID buku tidak valid" },
        { status: 400 },
      )
    }

    if (!book.title) {
      return NextResponse.json(
        { error: "Judul buku wajib diisi" },
        { status: 400 },
      )
    }

    // 4. Cek duplikasi berdasarkan google_books_id (unique di schema)
    const { data: existing, error: fetchError } = await supabase
      .from("books")
      .select("id")
      .eq("google_books_id", googleBooksId)
      .maybeSingle()

    if (fetchError) {
      console.error("Cek duplikasi buku error:", fetchError.message, fetchError.code)
      return NextResponse.json(
        { error: "Gagal memeriksa buku" },
        { status: 500 },
      )
    }

    if (existing) {
      return NextResponse.json(
        { error: "Buku ini sudah ada di database" },
        { status: 409 },
      )
    }

    // 5. INSERT dengan stok awal 1/1
    const { data: inserted, error: insertError } = await supabase
      .from("books")
      .insert({
        google_books_id: googleBooksId,
        title: book.title,
        author: book.author || "Penulis Tidak Diketahui",
        cover_url: book.cover,
        total_copies: 1,
        available_copies: 1,
      })
      .select("id")
      .maybeSingle()

    if (insertError) {
      // 23505 = unique violation: balapan cek duplikat di atas
      if (insertError.code === "23505") {
        return NextResponse.json(
          { error: "Buku ini sudah ada di database" },
          { status: 409 },
        )
      }
      console.error("Insert buku error:", insertError.message, insertError.code)
      return NextResponse.json(
        { error: "Gagal menyimpan buku ke database" },
        { status: 500 },
      )
    }

    if (!inserted) {
      // PostgREST diam-diam kalau RLS memblokir: 0 baris, tanpa error.
      return NextResponse.json(
        { error: "Buku gagal disimpan (kemungkinan RLS)" },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      message: "Buku berhasil ditambahkan",
      id: inserted.id,
    })
  } catch (error) {
    console.error("Admin book POST error:", error)
    return NextResponse.json(
      { error: "Terjadi kesalahan server" },
      { status: 500 },
    )
  }
}

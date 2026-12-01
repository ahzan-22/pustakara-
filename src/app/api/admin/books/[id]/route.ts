import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

type RouteContext = { params: Promise<{ id: string }> }

function parseCopies(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    return null
  }
  return value
}

/**
 * PATCH /api/admin/books/[id]
 * Body: { total_copies: number, available_copies: number }
 *
 * Update stok buku manual oleh admin. Validasi: keduanya integer >= 0 dan
 * available_copies tidak boleh melebihi total_copies.
 * Hanya user dengan role 'admin' yang diizinkan.
 */
export async function PATCH(req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: "ID buku tidak valid" },
        { status: 400 },
      )
    }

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
        { error: "Hanya admin yang dapat mengubah stok" },
        { status: 403 },
      )
    }

    // 3. Validasi payload
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: "Payload tidak valid" },
        { status: 400 },
      )
    }

    const record = body as Record<string, unknown>
    const totalCopies = parseCopies(record?.total_copies)
    const availableCopies = parseCopies(record?.available_copies)

    if (totalCopies === null || availableCopies === null) {
      return NextResponse.json(
        {
          error:
            "total_copies dan available_copies harus berupa bilangan bulat tidak negatif",
        },
        { status: 400 },
      )
    }

    if (availableCopies > totalCopies) {
      return NextResponse.json(
        { error: "Stok tersedia tidak boleh melebihi total stok" },
        { status: 400 },
      )
    }

    // 4. Update stok
    const { data: updated, error: updateError } = await supabase
      .from("books")
      .update({ total_copies: totalCopies, available_copies: availableCopies })
      .eq("id", id)
      .select("id")
      .maybeSingle()

    if (updateError) {
      console.error("Update stok buku error:", updateError.message, updateError.code)
      return NextResponse.json(
        { error: "Gagal memperbarui stok buku" },
        { status: 500 },
      )
    }

    if (!updated) {
      // PostgREST diam-diam kalau RLS memblokir: 0 baris, tanpa error.
      return NextResponse.json(
        { error: "Buku tidak ditemukan atau stok gagal diperbarui" },
        { status: 404 },
      )
    }

    return NextResponse.json({ success: true, message: "Stok buku diperbarui" })
  } catch (error) {
    console.error("Admin book API error:", error)
    return NextResponse.json(
      { error: "Terjadi kesalahan server" },
      { status: 500 },
    )
  }
}

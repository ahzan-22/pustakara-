"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface EditStockDialogProps {
  bookId: string
  title: string
  totalCopies: number
  availableCopies: number
}

/**
 * Modal edit stok per baris buku. Mengirim PATCH /api/admin/books/[id]
 * lalu `router.refresh()` agar tabel Server Component ikut ter-update tanpa reload.
 */
export function EditStockDialog({
  bookId,
  title,
  totalCopies,
  availableCopies,
}: EditStockDialogProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [total, setTotal] = useState(String(totalCopies))
  const [available, setAvailable] = useState(String(availableCopies))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  const handleSave = async () => {
    const totalNum = Number(total)
    const availableNum = Number(available)

    if (
      !Number.isInteger(totalNum) ||
      totalNum < 0 ||
      !Number.isInteger(availableNum) ||
      availableNum < 0
    ) {
      setError("Stok harus berupa bilangan bulat tidak negatif")
      return
    }

    if (availableNum > totalNum) {
      setError("Stok tersedia tidak boleh melebihi total stok")
      return
    }

    setPending(true)
    setError("")

    try {
      const res = await fetch(`/api/admin/books/${bookId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          total_copies: totalNum,
          available_copies: availableNum,
        }),
      })

      const data = (await res.json().catch(() => ({}))) as {
        error?: string
        success?: boolean
      }

      if (!res.ok) {
        setError(data.error || "Gagal menyimpan stok")
        return
      }

      setOpen(false)
      router.refresh()
    } catch {
      setError("Terjadi kesalahan jaringan")
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Edit Stok
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Edit Stok — {title}</DialogTitle>
          <DialogDescription>
            Ubah jumlah total salinan dan salinan yang tersedia.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={`total-${bookId}`}>Total Stok (total_copies)</Label>
            <Input
              id={`total-${bookId}`}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`available-${bookId}`}>
              Stok Tersedia (available_copies)
            </Label>
            <Input
              id={`available-${bookId}`}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={available}
              onChange={(e) => setAvailable(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            Batal
          </Button>
          <Button onClick={handleSave} disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

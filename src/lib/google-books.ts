export interface GoogleBook {
  id: string;
  title: string;
  author?: string;
  thumbnail?: string;
  description?: string;
  publishedDate?: string;
}

interface GoogleBooksVolumeItem {
  id: string;
  volumeInfo: {
    title?: string;
    authors?: string[];
    imageLinks?: {
      thumbnail?: string;
    };
    description?: string;
    publishedDate?: string;
  };
}

interface GoogleBooksResponse {
  items?: GoogleBooksVolumeItem[];
  totalItems?: number;
}

interface OpenLibraryResponse {
  docs?: Array<{
    key?: string;
    title?: string;
    author_name?: string[];
    cover_i?: number;
    first_publish_year?: number;
  }>;
}

// Response GET https://openlibrary.org/works/{id}.json
interface OpenLibraryWork {
  title?: string;
  covers?: number[];
  description?: string | { value?: string };
  first_publish_date?: string;
  authors?: Array<{ author?: { key?: string } }>;
}

const GOOGLE_BOOKS_API = "https://www.googleapis.com/books/v1/volumes";

function upgradeCoverUrl(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace(/([?&])zoom=1(?=&|$)/, "$1zoom=0").replace(/^http:/, "https:");
}

export async function getBookById(id: string): Promise<GoogleBook | null> {
  const cleanId = id.trim();

  // ID Open Library (mis. OL36896698W) -> search endpoint, bukan Google Books.
  if (cleanId.startsWith("OL")) {
    // Format key:"/works/{id}" — tanpa prefix /works/ search mengembalikan 0 hasil.
    const searchUrl =
      "https://openlibrary.org/search.json?q=" +
      encodeURIComponent("key:\"/works/" + cleanId + "\"");
    console.log("Fetching URL:", searchUrl);

    const res = await fetch(searchUrl, { cache: "no-store" });
    if (!res.ok) {
      throw new Error("Gagal mengambil data dari Open Library");
    }

    const data: OpenLibraryResponse = await res.json();
    const doc = data.docs?.[0];
    if (!doc || !doc.title) return null;

    // Endpoint search tidak punya sinopsis -> ambil terpisah dari works.
    let description = "Sinopsis tidak tersedia.";
    try {
      const workRes = await fetch(
        "https://openlibrary.org/works/" + cleanId + ".json",
        { cache: "no-store" }
      );
      if (workRes.ok) {
        const work: OpenLibraryWork = await workRes.json();
        const text =
          typeof work.description === "string"
            ? work.description
            : work.description?.value;
        if (text) description = text;
      }
    } catch {
      // biarkan default "Sinopsis tidak tersedia."
    }

    return {
      id: cleanId,
      title: doc.title,
      author: doc.author_name
        ? doc.author_name.join(", ")
        : "Penulis tidak diketahui",
      thumbnail: doc.cover_i
        ? "https://covers.openlibrary.org/b/id/" + doc.cover_i + "-L.jpg"
        : undefined,
      description: description,
      // undefined -> halaman detail menampilkan "-" sendiri (hindari tahun "NaN").
      publishedDate: doc.first_publish_year
        ? String(doc.first_publish_year)
        : undefined,
    };
  }

  // Google Books.
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY;
  const url = GOOGLE_BOOKS_API + "/" + cleanId + (apiKey ? "?key=" + apiKey : "");

  console.log("Fetching URL:", url);

  // cache: "no-store" agar data tidak tertukar antar permintaan (bug caching).
  const res = await fetch(url, { cache: "no-store" });

  if (!res.ok) {
    throw new Error("Gagal mengambil data dari Google Books");
  }

  const data: GoogleBooksVolumeItem = await res.json();
  if (!data || !data.volumeInfo || !data.volumeInfo.title) return null;

  return {
    id: data.id,
    title: data.volumeInfo.title,
    author: data.volumeInfo.authors?.[0],
    thumbnail: upgradeCoverUrl(data.volumeInfo.imageLinks?.thumbnail),
    description: data.volumeInfo.description,
    publishedDate: data.volumeInfo.publishedDate,
  };
}

// Fallback pencarian ke Open Library saat Google Books tidak punya hasil.
// Format return disamakan dengan GoogleBook agar UI tidak perlu diubah.
async function searchOpenLibrary(query: string): Promise<GoogleBook[]> {
  const url =
    "https://openlibrary.org/search.json?q=" +
    encodeURIComponent(query) +
    "&limit=20";

  console.log("Fetching URL:", url);

  const res = await fetch(url, { next: { revalidate: 60 } });
  if (!res.ok) {
    throw new Error("Gagal mencari buku dari Open Library");
  }

  const data: OpenLibraryResponse = await res.json();

  const books: GoogleBook[] = [];
  for (const doc of data.docs || []) {
    if (!doc.title || !doc.key) continue;
    books.push({
      id: doc.key.replace("/works/", ""),
      title: doc.title,
      author: doc.author_name?.[0],
      thumbnail: doc.cover_i
        ? "https://covers.openlibrary.org/b/id/" + doc.cover_i + "-L.jpg"
        : undefined,
    });
  }

  return books;
}

export async function searchBooks(query: string): Promise<GoogleBook[]> {
  if (!query.trim()) {
    return [];
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY;
  // intitle: membatasi pencarian ke judul agar judul lengkap selalu muncul.
  const url =
    GOOGLE_BOOKS_API +
    "?q=intitle:\"" + encodeURIComponent(query) + "\"" +
    "&maxResults=20" +
    (apiKey ? "&key=" + apiKey : "");

  console.log("Fetching URL:", url);

  try {
    const res = await fetch(url, {
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      throw new Error("Gagal mencari buku dari Google Books API");
    }

    const data: GoogleBooksResponse = await res.json();

    console.log("Data dari API:", data);

    if (data.totalItems) {
      const books: GoogleBook[] = [];
      const items = data.items || [];
      for (const item of items) {
        const volumeInfo = item.volumeInfo;
        const thumbnail = volumeInfo?.imageLinks?.thumbnail;
        const title = volumeInfo?.title ?? "";
        const authors = volumeInfo?.authors;

        // Tanpa filter keberadaan cover/penulis — semua hasil Google Books masuk.
        // Filter hanya judul sampah (summary/guide/workbook) supaya relevansi tetap rapi.
        const lowerTitle = title.toLowerCase();
        if (lowerTitle.includes("summary")) continue;
        if (lowerTitle.includes("study guide")) continue;
        if (lowerTitle.includes("workbook")) continue;

        books.push({
          id: item.id,
          title: title,
          author: authors?.[0],
          thumbnail: upgradeCoverUrl(thumbnail),
          description: volumeInfo.description,
          publishedDate: volumeInfo.publishedDate,
        });
      }

      if (books.length > 0) {
        return books;
      }
    }
  } catch {
    console.log("Google Books gagal, fallback ke Open Library");
  }

  // Google tidak punya hasil / request gagal -> Open Library.
  return searchOpenLibrary(query);
}
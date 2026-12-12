// -----------------------------------------------------------------------------
// SEMUA TEKS DI SINI. Ganti isi file ini untuk menjadikannya esai milikmu —
// struktur & mekanik tidak perlu disentuh.
// -----------------------------------------------------------------------------

export const meta = {
  brand: "ELEVATION",
  brandMark: "E",
  titleLines: ["Applied", "Attention"],
  dek: "Garis depan adalah perhatian yang dikembalikan ke pekerjaan itu sendiri.",
  author: "Esai oleh Dara Wibowo",
  date: "Desember 2026",
  readTime: "12 menit baca",
};

export const intro = {
  lead: "Saya sedang di kereta Commuter Line jam tujuh pagi, berdiri, ketika saya sadar semua yang saya lakukan dengan alat AI ini sepenuhnya salah arah.",
  paragraphs: [
    "Pusat data memang menghabiskan listrik, dan air memang dipakai untuk mendinginkan server. Itu nyata. Yang mengganggu pikiran saya sambil kereta bergerak enam puluh kilometer per jam melewati permukiman yang terbangun rapat adalah hal lain.",
    "Yang mendarat di kepala saya adalah ini: kita terus membeli akses ke kecerdasan buatan, lalu heran kenapa sebuah tim bisa punya dua ratus lisensi dan, paling jauh, hanya menulis ulang email dan merapikan notulen. Tidak ada nilai baru di situ. Hanya kerja lama yang digosok sedikit.",
    "Saya bilang ini bukan untuk menyindir. Tiga tahun terakhir saya masuk ke tim-tim dari dua orang sampai perusahaan terbuka dengan ribuan karyawan, dan saya melihat pola yang sama, berulang, hampir tanpa kecuali.",
  ],
};

export const statement = {
  lines: ["Yang mereka punya: kecerdasan.", "Yang mereka buang: perhatian."],
  tags: ["Membakar anggaran", "Bekerja lebih keras"],
};

export const pilots = {
  heading: "Mereka membangun pilot yang tidak pernah jadi apa pun.",
  paragraphs: [
    "Atau lebih buruk: angka-angka meyakinkan di rapat direksi, dikarang model yang berhalusinasi.",
    "Penyebabnya bukan teknologi. Penyebabnya ide lama: kita memindahkan mesin ke dalam cara kerja yang lama.",
  ],
};

export const finale = "Kecerdasan buatan menjadi perhatian yang diterapkan.";

export const probabilityLead = {
  heading: "Saya duduk di meja kerja pekan lalu…",
  paragraphs: [
    "…dan saya mengetik satu kata ke dalam dokumen. Kata yang muncul justru perhatian, bukan AI. Dan saya sadar, yang mahal adalah kemampuan kita memutuskan apa yang layak dihasilkan. Model bisa menghasilkan apa saja.",
    "Setiap orang, sejak kecil, penuh rasa ingin tahu. Lalu sekolah dan sistem kerja mengajarkan satu jawaban untuk setiap pertanyaan. Ketika kita hanya mencari satu jawaban, kita memangkas jumlah kemungkinan yang tersedia.",
  ],
  chartCaption:
    "Rasa ingin tahu memuncak di usia empat, lalu turun seiring membaca dan menulis naik.",
  afterChart: [
    "Itulah yang terjadi di banyak tempat kerja: kita menghabiskan energi untuk mempersempit kemungkinan sebelum sempat membayangkannya.",
    "Dan kalau kita pikirkan cara sebuah model bahasa bekerja, ia memprediksi token berikutnya, mengambil hasil paling mungkin, lalu mengeluarkannya. Kita sedang membangun mesin yang secara desain memilih jalan tengah.",
    "Mesinnya dilatih untuk terasa benar bagi sebanyak mungkin orang. Rasa benar itu rata. Dan yang rata jarang mengejutkan.",
    "Kebiasaan itu terbawa ke rapat pagi: satu orang menyebut masalah, yang lain langsung menyiapkan solusi yang sudah pernah dicoba tahun lalu.",
  ],
};

export const probability = {
  /* Batang kalimat; kata terakhir diganti kata kandidat saat hover/fokus. */
  stem: "Masa depan kerja akan",
  candidates: [
    { word: "Berubah", value: 45, drawn: 40, color: "var(--accent)" },
    { word: "Manusiawi", value: 31, drawn: 29, color: "var(--purple)" },
    { word: "Selesai", value: 17, drawn: 18, color: "var(--orange)" },
    { word: "Aneh", value: 7, drawn: 13, color: "var(--yellow)" },
  ],
  takeaway: "Jawaban paling mungkin hampir selalu bukan jawaban paling imajinatif.",
};

export const afterProbability = [
  "Sekarang, soal AI: ia sudah membaca seluruh internet. Ia sudah membaca setiap buku. Jadi tentu saja keluarannya adalah simpangan baku dari rata-rata kumpulan data. Begitulah benda ini dirancang.",
  "Artinya, bagi kita, entah kita memakai teknologi ini, otak kita, atau kombinasi keduanya, yang harus kita buat adalah perhatian yang diterapkan: kemampuan memilih apa yang penting, lalu mengerjakannya utuh.",
  "Model bahasa dibangun untuk menyenangkan sebanyak mungkin orang sekaligus, dan rasa senang yang dirata-ratakan hampir selalu terasa hambar.",
];

export const appliedAi = {
  heading: "Tim dibangun di sekitar AI Terapan.",
  standfirst: "Tapi mereka menerapkan jenis yang keliru.",
  paragraphs: [
    "Model mental lama dipakai lagi tanpa dibayangkan ulang.",
  ],
  assertions: [
    "Kita tidak berpikir dalam sistem.",
    "Berpikir kreatif belum jadi kebiasaan.",
    "Imajinasi jarang masuk agenda rapat.",
  ],
  closing:
    "Dan yang saya usulkan: dengan menyuntikkan lebih banyak perhatian ke dalam pekerjaan, kita bisa mulai membayangkan hal-hal yang belum ada.",
};

export const chapterTwo = {
  label: "02 / Latihan",
  heading: "Design thinking adalah jawaban yang benar dengan nama yang salah.",
  paragraphs: [
    "Menyebut design thinking di banyak ruangan akan memicu cringe dan cibiran. Dan memang, seperti kebanyakan hal baik, dunia bisnis berhasil merusaknya.",
    "Tapi saya kembali ke pelatihan awal saya, dan saya percaya itu tetap salah satu kunci untuk membuka nilai yang bisa dibawa AI ke dalam pekerjaan.",
    "Saya ingat salah satu latihan pertama yang saya ajarkan di kelas tamu. Saya kumpulkan sekelompok profesional mapan, usia dua puluhan sampai enam puluhan, lalu membagi mereka menjadi dua.",
    "Dua kelompok di satu ruangan, waktu empat puluh menit. Tidak ada slide, tidak ada kerangka kerja yang ditempel di dinding, tidak ada templat yang harus diisi.",
    "Dalam design thinking ada dua gerak yang harus terjadi berurutan: menyebar dulu, menyempit kemudian. Kebanyakan tim melewatkan gerak pertama karena merasa sudah tahu jawabannya.",
    "Jadi saya beri mereka satu instruksi saja: jangan menilai apa pun selama dua puluh menit pertama. Tulis semua yang muncul, termasuk yang terdengar konyol.",
    "Yang terjadi setelah itu selalu sama, dan selalu membuat saya percaya lagi pada latihan ini: ruangan yang tadinya diam menjadi ramai oleh kemungkinan.",
  ],
};

export const promptSplit = {
  columns: [
    { label: "Kelompok 1", prompt: "Gambar sebuah kulkas" },
    { label: "Kelompok 2", prompt: "Cegah makanan membusuk" },
  ],
  after: [
    "Saya menunggu beberapa menit, lalu timer berbunyi. Kelompok pertama memberi saya deretan persegi panjang. Kotak-kotak. Mereka menambahkan layar, colokan internet, dan hal-hal teknis semacam itu. Tidak ada yang imajinatif, hanya pengulangan dari yang sudah ada.",
    "Lalu kelompok kedua. Ide mereka benar-benar lain. Ada yang menyimpan bahan di bawah tanah. Ada yang memakai teknik berbeda untuk menghalangi cahaya dan menjaga suhu. Semua aneh, semua segar.",
    "Yang paling mengejutkan kecepatannya. Kelompok kedua tidak lebih pintar atau lebih kreatif secara bawaan. Mereka hanya diberi pertanyaan yang lebih terbuka.",
    "Kata kulkas sudah membawa gambar di kepalanya. Begitu gambar itu muncul, ruang berpikir menyempit jadi satu kotak putih. Kata membusuk tidak membawa gambar apa pun, jadi orang harus membuatnya sendiri.",
    "Begini cara kerja perhatian: apa yang kita sebutkan lebih dulu menentukan apa yang bisa kita lihat setelahnya.",
    "Dan itu mengingatkan saya: yang paling dibutuhkan bisnis adalah perhatian yang cukup untuk bertanya soal masalah yang sebenarnya kita pecahkan, sebelum menyentuh alat.",
    "Sebab alat yang paling canggih, kalau pertanyaannya salah, hanya mempercepat kita sampai ke tempat yang tidak ingin kita tuju.",
  ],
};

export const maya = {
  label: "03 / Perubahan perilaku",
  heading: "MAYA. Kerangka desainer untuk inovasi.",
  paragraphs: [
    "Masalah terbesar inisiatif baru jarang soal keberanian. Perubahannya terlalu jauh di tepi untuk diterima orang lain.",
    "Prinsip yang saya pinjam dari Raymond Loewy, desainer Amerika: MAYA, most advanced yet acceptable. Semaju mungkin, tapi masih bisa diterima.",
    "Ada dua cara gagal. Terlalu akrab, dan orang tidak melihat alasan untuk berpindah. Terlalu radikal, dan orang tidak melihat dirinya di dalamnya.",
  ],
};

export const mayaSticky = {
  label: "Prinsip MAYA",
  quote: "MAYA: semaju mungkin, masih bisa diterima.",
  dek: "Dorong orang maju tanpa kehilangan mereka. Kerangka Raymond Loewy untuk inovasi yang tidak membuat orang kabur.",
  caption: "most advanced yet acceptable",
};

export const spectrum = {
  heading: "Terlalu akrab ke terlalu radikal",
  left: "Terlalu akrab",
  right: "Terlalu radikal",
  cue: "Geser",
};

export type AfterMayaBlock =
  | { kind: "p" | "h2" | "major" | "aside"; text: string };

export const afterMaya: AfterMayaBlock[] = [
  { kind: "p", text: "Dan kalau dipikir-pikir, kita hanya bisa mendorong pasar sejauh kita bisa membayangkan bentuk barunya. Sisanya cuma variasi dari hal yang sudah ada." },
  { kind: "p", text: "Mungkin itu sebabnya antarmuka chat jadi cara utama kita berbicara dengan AI sekarang: bentuknya sudah kita kenal, isinya yang baru. Kita tidak perlu belajar ulang cara bertanya." },
  { kind: "p", text: "Bicara soal MAYA, most advanced yet acceptable. Saat ChatGPT muncul, ia membawa sesuatu yang akrab (kotak percakapan) lalu satu hal yang belum pernah ada: jawaban yang disusun mesin, langsung di depan mata." },
  { kind: "p", text: "Yang baru itu tinggal di latar belakang. Yang kita sentuh tetap sesuatu yang kita pahami. Dan justru karena itu ia diterima jutaan orang dalam hitungan minggu." },
  { kind: "p", text: "Jadi yang harus kita pikirkan sekarang: seberapa jauh kita berani mendorong bentuk kerja tanpa membuat orang melepaskan dirinya." },

  { kind: "h2", text: "Tiga ratus orang di satu perusahaan, dan satu kesadaran yang sederhana." },

  { kind: "p", text: "Waktu saya mengajar orang memakai AI, dan saya baru pulang dari melatih tiga ratus orang di satu perusahaan, ada satu kalimat yang selalu saya ulang." },
  { kind: "p", text: "Saya bilang: agen itu cuma sebuah file teks. Dan file keterampilan cuma sekumpulan instruksi yang bisa kamu baca, ubah, dan hapus." },
  { kind: "p", text: "Awalnya mereka menatap saya seperti saya kehilangan akal, karena semua yang mereka lihat selama ini kotak hitam yang menjawab dengan yakin." },
  { kind: "p", text: "Lalu saya tunjukkan. Saya buka filenya, saya ubah satu baris, saya jalankan lagi. Jawabannya bergeser tepat seperti yang saya tulis." },
  { kind: "p", text: "Sesudah itu mereka berhenti takut. Batasnya jadi kelihatan, dan itu cukup." },
  { kind: "p", text: "Itu momen yang saya tunggu: saat mereka berani membongkarnya, bukan saat mereka kagum pada alatnya." },
  { kind: "p", text: "Sebab selama sebuah sistem terasa ajaib, kita hanya bisa memakainya. Begitu ia terasa bisa dibongkar, kita mulai memikirkannya." },

  { kind: "h2", text: "Masalahnya bukan kemalasan." },

  { kind: "aside", text: "Kemalasan hanya terlihat seperti penyebab kalau kita berhenti bertanya lebih jauh." },

  { kind: "major", text: "Masalah sebenarnya adalah kurangnya imajinasi." },

  { kind: "p", text: "Saya pikir masalah besar AI sekarang adalah orang-orang melompat langsung ke vibe-coding. Mereka menyuruh mesin menulis, lalu menerima apa pun yang keluar." },
  { kind: "p", text: "Tapi di banyak kasus, kita perlu mundur satu langkah dan bertanya: kenapa kita sebenarnya melakukan hal ini? Apa yang berubah kalau pekerjaan ini hilang?" },
  { kind: "p", text: "Dengan AI, kita akhirnya bisa memikirkan ulang semua bagian pekerjaan yang dulu kita terima apa adanya, karena mengubahnya terlalu mahal." },
  { kind: "p", text: "Dan kita sudah dengar semua klise itu. Tidak ada yang mau AI menulis skenario mereka. Kita semua ingin alat yang mengembalikan waktu, bukan yang mengambil alih suara." },
  { kind: "p", text: "Itu semua benar. Sebagai manusia, kita mencari perhatian yang cukup untuk tahu mana yang layak dikerjakan." },
  { kind: "p", text: "Kecepatan hanya membuat keputusan yang salah datang lebih cepat." },
  { kind: "p", text: "Yang saya ingin lihat justru sebaliknya: alat yang memperlambat kita tepat di titik yang penting, lalu melepas kita di sisanya." },
  { kind: "p", text: "Di situlah perhatian bekerja: memilih, menolak, menunda, lalu menentukan apakah sebuah keluaran pantas keluar dari meja." },
  { kind: "p", text: "Kalau tim memakai AI dengan cara ini, model tidak lagi ditempel ke alur lama. Hasilnya jauh lebih besar dari efisiensi kecil-kecilan." },
  { kind: "p", text: "Hasilnya adalah pekerjaan yang bentuknya benar-benar baru, karena pertanyaannya juga baru." },
  { kind: "p", text: "Pertanyaan itu datang dari orang yang cukup peduli untuk bertanya duluan." },

  { kind: "p", text: "Padahal satu jam tanpa penilaian sering menghasilkan lebih banyak daripada sepekan lokakarya yang ujungnya presentasi." },
  { kind: "p", text: "Yang perlu diubah sering kali urutan percakapannya, sebelum alat apa pun dipilih." },
];

export const closing = {
  heading: "Sifat manusia tidak berubah. Teknologinya yang berubah.",
  dek: "Cara kita menyentuh teknologi, dan membiarkannya memperluas kemanusiaan kita, itulah bentuk era berikutnya.",
  formHeading: "Mau menerapkan lebih banyak perhatian di timmu?",
  formLede:
    "Kalau cara berpikir ini terasa nyambung, saya senang mendengar ceritamu.",
  submit: "Kirim",
};

export const footer = {
  name: "Dara Wibowo",
  substack: {
    heading: "Ikuti terus tulisan lain",
    copy: "Lebih banyak soal perhatian, kerja kreatif, dan cara memakainya di dalam tim.",
    cta: "Berlangganan",
  },
  copyright: "© 2026 Elevation",
  privacy: "Kebijakan privasi",
};

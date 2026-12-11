# Checklist owner (untuk kamu, bukan untuk agent)

Kit ini kamu kasih ke AI agent browser (Operator/ChatGPT agent, Manus, Browser Use, Claude in Chrome, dan lain-lain).
Agent yang mengisi profil, pasang logo/banner/header, upload video plus cover dan caption, lalu mencatat semuanya
di `REPORT.md`. Bagian yang harus dikerjakan manusia tetap kamu yang pegang. Agent akan berhenti dan menulis
`OWNER: ...` tiap kali butuh kamu.

## 1. Kenapa sign-up tetap kamu yang pegang

YouTube/Google, TikTok, Instagram, dan X melarang pembuatan akun otomatis dan bypass CAPTCHA/verifikasi. Akun yang
kedeteksi didaftarkan bot bisa langsung kena banned, dan semua postingannya ikut hilang. Jadi di brief, agent cuma
boleh menyiapkan dan mengisi form. Yang ini harus kamu sendiri:

- ketik password dan login;
- kode OTP (SMS/email), CAPTCHA, verifikasi nomor HP;
- tanggal lahir (pakai yang asli, minimal 18 tahun);
- setuju syarat dan ketentuan;
- pasang 2FA (authenticator);
- apa pun yang menyangkut bayar atau dokumen identitas.

Semua ini cuma sekali di awal. Setelah login tersimpan di browser agent, upload harian jalan sendiri.

## 2. Yang perlu kamu siapkan sebelum mulai

**Pilih rencana akun Google (untuk YouTube):**

- **A (disarankan): 3 akun Google baru, satu per channel.**
  - Kalau satu channel kena masalah, dua lainnya aman.
  - Email Gmail-nya sekalian dipakai untuk daftar TikTok, Instagram, dan X channel itu.
- **B: 1 akun Google, 3 channel sebagai Brand Account.**
  - Lebih praktis (satu login), tapi semua di satu keranjang. Kalau akun Google-nya kena, ketiga channel ikut.
  - Untuk TikTok/IG/X tetap butuh email beda per akun. Bisa pakai alias Gmail, misalnya `namamu+loadbearing@gmail.com`
    (biasanya diterima; kalau ditolak, pakai email lain).

**Siapkan juga:**

- **Nomor HP:**
  - YouTube cuma mengizinkan **2 channel per nomor per tahun** untuk verifikasi. Verifikasi ini perlu untuk pasang
    thumbnail custom.
  - Jadi untuk 3 channel butuh **2 nomor**. Kalau belum ada, channel ketiga tetap bisa posting, cuma thumbnail-nya
    pakai frame dulu.
  - TikTok/IG/X kadang juga minta nomor.
- **Password manager:** simpan semua password di situ, jangan di chat atau file kit.
- **Authenticator** (Google Authenticator/2FAS) untuk 2FA, kamu yang pasang.
- **Browser agent:** kalau bisa, satu profil browser per channel (biar sesi nggak campur). Kalau nggak bisa, agent
  pakai fitur "switch account" tiap platform. Dia wajib cek @handle sebelum setiap posting.

## 3. Cara pakai kit

1. Download `agent-kit.zip` (aset, brief, teks) dan `agent-kit-videos.zip` (3 video pertama).
2. Upload dua-duanya ke agent.
3. Tempel prompt pembuka ini ke agent:

```text
You are my social media assistant for three channels. Unzip agent-kit.zip and agent-kit-videos.zip into the same
folder, then read agent-kit/START_HERE.md completely before doing anything, and follow it exactly. Start with
Phase A. Whenever a step needs me (signing in, passwords, codes, CAPTCHAs, phone, birthday, terms), stop and tell
me exactly what to do and where. Never write passwords or codes anywhere. Keep REPORT.md up to date and give me a
short summary with links at the end of each phase.
```

4. Sambil kamu baca, kerjakan tiap `OWNER: ...` yang dia minta, lalu bilang "done".
5. Di akhir, minta `REPORT.md`. Isinya semua link profil dan postingan, plus daftar `OWNER TODO` (misalnya pin
   komentar lewat app kalau versi web nggak ada tombolnya, atau switch Instagram ke Creator di app).

Urutan kerjanya:

- **A.** Akun: 12 akun.
- **B.** Profil: nama, handle, foto, banner, bio, setting.
- **C.** Saling link antar akun.
- **D.** 3 video pertama.
- **E.** Rutinitas harian.

## 4. Harian

Tiap selesai bikin film, aku kirim satu file `post-<tanggal>-<channel>.zip`. Isinya video, cover, `post.md`, dan
`post.json` (semua teks siap tempel). Lempar zip itu ke agent dengan prompt ini:

```text
Here are today's posts. Follow Phase E of agent-kit/START_HERE.md: post each channel at its time slot on YouTube,
TikTok, Instagram and X, update REPORT.md, and send me the links.
```

Jam posting (WIB):

| Channel | Jam |
| --- | --- |
| Load Bearing | 07:00 |
| Wild Inside | 07:30 |
| Before Engines | 08:00 |

Itu jam malam di Amerika, target utama penonton. Kalau mau langsung posting, bilang saja "post now". Agent tetap
kasih jeda 10 menit antar posting di platform yang sama.

## 5. Kalau agent lapor masalah

| Laporan | Artinya / yang kamu lakukan |
| --- | --- |
| `OWNER: sign in ...` | Login sendiri di browser agent. |
| Handle sudah dipakai | Agent otomatis pakai cadangan (`loadbearing.3d`, `loadbearing_3d`, ...) dan mencatatnya. |
| Thumbnail YouTube nggak bisa diupload | Channel belum verifikasi HP: buka youtube.com/verify. |
| "Unusual activity" / diblokir sementara | Agent berhenti. Jangan dipaksa. Tunggu 24 jam, login sendiri dari HP, baru lanjut. |
| Copyright claim / peringatan guideline | Agent berhenti. Kabari aku, kita cek bareng. |
| Teks kepotong / `NOT FOUND` | Platform ganti menu. Cek manual sekali, atau suruh agent cari setting yang sama. |

## 6. Label AI dan audiens

Pilihan ini sudah ada di brief:

- **Not made for kids** di YouTube.
- **"Altered content: No"** di YouTube. Itu khusus konten realistis yang bisa disangka asli, sedangkan film kita
  jelas animasi.
- **Label AI: On** di TikTok dan Instagram, karena narasinya suara TTS sintetis. TikTok bilang label ini nggak
  mengurangi distribusi. Lebih aman jujur daripada kena label otomatis atau ditegur belakangan.

## 7. Jangka panjang

Agent browser cocok untuk setup awal dan posting harian yang kamu awasi. Kalau nanti mau full otomatis tanpa
browser, jalurnya API resmi: YouTube Data API, Instagram Graph API, TikTok Content Posting API, dan X API. Lebih
stabil, nggak kena perubahan menu, tapi perlu daftar app developer di tiap platform. Bisa kita kerjakan kapan-kapan.

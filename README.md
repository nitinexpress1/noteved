# NoteVed — Everything You Need to Prepare.

**Created by Nitin Pal**

NoteVed is a lightweight, fast, mobile-first academic study notes and examination preparation website built with Next.js (TypeScript), Tailwind CSS, Shadcn UI, PDF.js, `pdf-lib`, MongoDB Atlas, and Cloudinary.

## Key Features

- **Public Student Portal (`/`)**: No login or registration required. Select University → Course → Semester → Subject, filter by 16 material categories, teacher name, or exam year, search globally, preview PDFs inline with PDF.js (zoom, page navigation, full-screen), and download watermarked PDFs.
- **Private Admin Panel (`/admin`)**: Protected email/password login for Nitin Pal with dashboard metrics, unified multi-PDF drag-and-drop upload form, automatic `NitinNotes | Created by Nitin Pal` diagonal PDF watermarking, resource management, important/repeated question bank, and dynamic course/semester/subject configuration.
- **Independent Disclaimer**: NoteVed is an independent educational resource website and is not an official AKTU or college website.

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

- `MONGODB_URI`: MongoDB Atlas connection string
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Cloudinary credentials for persistent PDF storage
- `ADMIN_EMAIL`, `ADMIN_INITIAL_PASSWORD` (or `ADMIN_PASSWORD_HASH`), `ADMIN_JWT_SECRET`: Private admin authentication

## Local Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm run typecheck
npm run lint
npm run build
```

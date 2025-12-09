import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Chess Analysis - Analyse IA de vos parties',
  description: 'Analysez vos parties d\'échecs avec Stockfish et obtenez des explications IA',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" className="dark">
      <body className={`${inter.className} bg-zinc-900 text-white min-h-screen`}>
        <header className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <span className="text-2xl">♟</span>
              Chess Analysis
            </h1>
            <nav className="flex gap-4">
              <a href="/" className="text-zinc-400 hover:text-white transition-colors">
                Import
              </a>
              <a href="/history" className="text-zinc-400 hover:text-white transition-colors">
                Historique
              </a>
            </nav>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  )
}

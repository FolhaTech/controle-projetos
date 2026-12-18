import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Controle de projetos e ROI',
  description: 'Cadastro de projetos de automação com ROI, payback, VPL e TIR.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}

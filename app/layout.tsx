import type { Metadata } from 'next';


export const metadata: Metadata = {
  title: 'MedReport',
  description: 'Understand your medical reports, clearly and safely.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The root renders nothing — middleware redirects to /{locale}/
  return children;
}

export async function generateStaticParams() {
  return [];
}

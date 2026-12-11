import type { Metadata } from 'next';
import { Configurator } from '@/components/ui/Configurator';
import { Footer } from '@/components/ui/Footer';

export const metadata: Metadata = { title: 'Купити' };

export default function BuyPage() {
  return (
    <>
      <Configurator />
      <Footer />
    </>
  );
}

import type { Metadata } from 'next';
import Footer from '@/components/layout/Footer';
import About from '@/components/home/About';
import CategoryList from '@/components/home/CategoryList';
import ContactCard from '@/components/home/ContactCard';
import Hero from '@/components/home/Hero';
import OrderSteps from '@/components/home/OrderSteps';
import PersonalizePreview from '@/components/home/PersonalizePreview';
import { getHeroProducts } from '@/lib/catalog';

// Título y descripción de la home: los de layout.tsx
export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default async function Home() {
  // Carrusel de la portada: las destacadas primero y después piezas de cada categoría (ver src/lib/catalog.ts).
  // Sustituye a la antigua sección de Novedades: no repetir las mismas piezas dos veces seguidas.
  const heroProducts = await getHeroProducts();

  return (
    <>
      <main>
        <Hero products={heroProducts} />
        <CategoryList />
        <PersonalizePreview />
        <OrderSteps />
        <About />
        <ContactCard />
      </main>
      <Footer />
    </>
  );
}

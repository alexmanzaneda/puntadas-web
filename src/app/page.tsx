import type { Metadata } from 'next';
import Footer from '@/components/layout/Footer';
import About from '@/components/home/About';
import CategoryList from '@/components/home/CategoryList';
import ContactCard from '@/components/home/ContactCard';
import Hero from '@/components/home/Hero';
import NewArrivals from '@/components/home/NewArrivals';
import OrderSteps from '@/components/home/OrderSteps';
import PersonalizePreview from '@/components/home/PersonalizePreview';
import { getFeaturedProducts } from '@/lib/catalog';

// Título y descripción de la home: los de layout.tsx
export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default async function Home() {
  // Novedades: las piezas marcadas como destacadas (ver src/lib/catalog.ts)
  const newArrivals = await getFeaturedProducts();

  return (
    <>
      <main>
        {/* La primera novedad protagoniza la portada; las demás, en Novedades */}
        <Hero product={newArrivals[0]} />
        <NewArrivals products={newArrivals.slice(1)} />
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

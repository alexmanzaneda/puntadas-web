import Footer from '@/components/layout/Footer';
import About from '@/components/home/About';
import CategoryList from '@/components/home/CategoryList';
import ContactCard from '@/components/home/ContactCard';
import Hero from '@/components/home/Hero';
import NewArrivals from '@/components/home/NewArrivals';
import OrderSteps from '@/components/home/OrderSteps';
import PersonalizePreview from '@/components/home/PersonalizePreview';
import { getFeaturedProducts } from '@/lib/catalog';

export default async function Home() {
  // Novedades: las piezas marcadas como destacadas (ver src/lib/catalog.ts)
  const newArrivals = await getFeaturedProducts();

  return (
    <>
      <main>
        <Hero />
        <NewArrivals products={newArrivals} />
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

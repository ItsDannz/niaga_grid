import Image from 'next/image';

const ITEMS: Array<{ title: string; description: string; image: string }> = [
  {
    title: 'Banyak penjual dalam satu katalog',
    description: 'Temukan produk dari banyak toko berbeda tanpa berpindah aplikasi.',
    image: '/images/home/values/penjual-online.jpg',
  },
  {
    title: 'Keranjang lintas toko',
    description: 'Kumpulkan belanjaan dari beberapa penjual dalam satu keranjang.',
    image: '/images/home/values/keranjang-online.jpg',
  },
  {
    title: 'Stok dan harga selalu jelas',
    description: 'Setiap produk menampilkan harga dan stok terbaru dari penjualnya.',
    image: '/images/home/values/harga-stok.jpg',
  },
  {
    title: 'Pantau pesanan hingga tiba',
    description: 'Ikuti status pesanan dari diproses sampai diterima.',
    image: '/images/home/values/pengiriman.jpg',
  },
];

export function ValueProps() {
  return (
    <section aria-labelledby="home-why" className="space-y-7">
      <div className="space-y-1.5">
        <p className="font-body text-sm font-medium text-ink-muted">Kenapa NiagaGrid</p>
        <h2 id="home-why" className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Belanja dengan tenang
        </h2>
      </div>

      <ul role="list" className="flex flex-col gap-5">
        {ITEMS.map((item) => (
          <li key={item.title} className="relative h-56 w-full overflow-hidden rounded-hero sm:h-64 lg:h-72">
            <Image
              src={item.image}
              alt=""
              fill
              sizes="(min-width: 1440px) 1440px, 100vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-espresso/90 via-espresso/35 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:px-14 lg:py-12">
              <h3 className="max-w-2xl font-display text-xl font-semibold tracking-tight text-espresso-ink sm:text-2xl">
                {item.title}
              </h3>
              <p className="mt-1.5 max-w-xl font-body text-sm leading-relaxed text-espresso-ink/80">
                {item.description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

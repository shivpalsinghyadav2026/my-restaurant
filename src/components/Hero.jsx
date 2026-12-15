import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import FoodCarousel from './FoodCarousel';

const Hero = () => {
  return (
    <div id="home" className="relative min-h-[860px] w-full overflow-hidden bg-[#111111] font-sans md:h-screen md:min-h-[760px]">
      <div className="absolute inset-0 z-0">
        <img src="https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=2000&auto=format&fit=crop" alt="Coffee Hero" className="w-full h-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-transparent"></div>
      </div>
      <div className="relative z-10 flex flex-col px-5 pb-[27rem] pt-28 sm:px-8 md:h-full md:justify-center md:px-20 md:pb-20 md:pt-0">
        <h1 className="mb-5 text-4xl font-light leading-tight text-white sm:text-5xl md:mb-6 md:text-7xl lg:text-8xl">
          Fresh & <br /> Organic Beans
        </h1>
        <p className="mb-6 max-w-lg text-sm text-gray-300 sm:text-base md:mb-8">
          Serving since 1950. We bring you the finest coffee beans from around the world.
        </p>
        <div className="mb-6 flex flex-wrap gap-3 md:mb-8">
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-700"
          >
            Explore menu <ArrowRight size={17} />
          </Link>
          <Link
            to="/about"
            className="rounded-full border border-white/40 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white/10"
          >
            Our story
          </Link>
        </div>
        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/10 text-white px-6 py-3 rounded-full w-fit">
          <span className="font-semibold">1M +</span>
          <span className="text-orange-500 text-sm">★★★★☆</span>
          <span className="text-sm">4.5 Star Rating</span>
        </div>
      </div>
      <FoodCarousel />
    </div>
  );
};
export default Hero;
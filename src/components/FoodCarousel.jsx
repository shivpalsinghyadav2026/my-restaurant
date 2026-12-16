import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';

const FoodCarousel = () => {
  const foods = [
    { name: "Sandwich", price: "NPR 129/-", img: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=200&h=200&fit=crop" },
    { name: "Pizza", price: "NPR 129/-", img: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=200&h=200&fit=crop" },
    { name: "Biryani", price: "NPR 129/-", img: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=200&h=200&fit=crop" },
    { name: "Burger", price: "NPR 129/-", img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=200&h=200&fit=crop" },
  ];

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-6 sm:px-6 md:px-12 md:pb-8">
      {/* Glassmorphism Container */}
      <div className="grid grid-cols-1 gap-4 rounded-[2rem] border border-white/20 bg-white/10 p-4 shadow-2xl backdrop-blur-md sm:grid-cols-2 sm:gap-5 sm:p-5 md:flex md:items-center md:justify-between md:gap-6 md:p-6">
        
        {foods.map((food, index) => (
          <div key={index} className="group flex min-w-0 items-center gap-3 md:w-auto md:gap-4">
            {/* Round Image */}
            <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-full border-2 border-white/30 transition-transform duration-300 group-hover:scale-105 md:h-20 md:w-20">
              <img src={food.img} alt={food.name} className="w-full h-full object-cover" />
            </div>
            
            {/* Text & Button */}
            <div>
              <h4 className="text-white font-semibold text-lg">{food.name}</h4>
              <p className="text-gray-300 text-sm mb-1">{food.price}</p>
              <Link to="/menu" className="flex w-fit items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs text-white transition-colors hover:bg-white/30">
                View Menu <ChevronDown size={12} />
              </Link>
            </div>
          </div>
        ))}

      </div>
    </div>
  );
};

export default FoodCarousel;
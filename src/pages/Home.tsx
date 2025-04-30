
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const Home = () => {
  // Sample upcoming events
  const upcomingEvents = [
    {
      id: 1,
      name: "E-Summit 2025",
      date: "May 15-16, 2025",
      image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80"
    },
    {
      id: 2,
      name: "Startup Pitch Competition",
      date: "June 5, 2025",
      image: "https://images.unsplash.com/photo-1551818905-29c07d4802d0?auto=format&fit=crop&q=80"
    },
    {
      id: 3,
      name: "HULT Prize Campus Round",
      date: "September 20, 2025",
      image: "https://images.unsplash.com/photo-1559223607-a43c990c692c?auto=format&fit=crop&q=80"
    }
  ];

  // Sample latest updates
  const latestUpdates = [
    {
      id: 1,
      title: "Blog Post",
      content: "How our E-Cell is fostering entrepreneurial talent on campus",
      image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80"
    },
    {
      id: 2,
      title: "Workshop",
      content: "Design Thinking and Innovation: A Practical Approach",
      image: "https://images.unsplash.com/photo-1558403194-611308249627?auto=format&fit=crop&q=80"
    },
    {
      id: 3,
      title: "Event",
      content: "Recap: E-Cell Orientation for First Year Students",
      image: "https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&q=80"
    }
  ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="gradient-bg text-white pt-36 pb-24">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center text-center max-w-3xl mx-auto">
            <h1 className="text-4xl md:text-6xl font-bold mb-6 slide-in-top">
              ENTREPRENEURSHIP CELL
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-gray-300 font-serif italic slide-in-left">
              The Spirit of Entrepreneurship
            </p>
            <h2 className="text-2xl mb-12 tracking-wider slide-in-right">
              Kindle. Create. Incubate.
            </h2>
            <p className="text-gray-300 max-w-2xl mx-auto slide-in-bottom font-serif">
              Situated at the heart of our academic institution, the E-Cell
              is a hub of innovation and creativity.
            </p>
            <div className="mt-10 flex gap-4 slide-in-bottom" style={{ animationDelay: "0.3s" }}>
              <Link 
                to="/about"
                className="bg-ecell-blue hover:bg-blue-700 text-white px-8 py-3 rounded-md transition duration-300"
              >
                Learn More
              </Link>
              <Link 
                to="/initiatives"
                className="border border-white hover:bg-white hover:text-black text-white px-8 py-3 rounded-md transition duration-300"
              >
                Our Initiatives
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events Section */}
      <section className="py-20 bg-ecell-gray">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center mb-12">
            <h2 className="text-3xl font-bold text-ecell-dark slide-in-left">UPCOMING EVENTS</h2>
            <Link to="/initiatives" className="flex items-center text-ecell-blue hover:text-blue-700 transition-colors slide-in-right">
              View All <ArrowRight size={16} className="ml-1" />
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {upcomingEvents.map((event, index) => (
              <div 
                key={event.id} 
                className="event-card bg-white rounded-xl shadow-md overflow-hidden group slide-in-bottom"
                style={{ animationDelay: `${0.1 * index}s` }}
              >
                <div className="h-60 overflow-hidden">
                  <img 
                    src={event.image} 
                    alt={event.name} 
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                  />
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold mb-2">{event.name}</h3>
                  <p className="text-gray-500 mb-4">{event.date}</p>
                  <Link 
                    to={`/initiatives/event/${event.id}`} 
                    className="text-ecell-blue hover:text-blue-700 font-medium flex items-center"
                  >
                    Learn more <ArrowRight size={16} className="ml-1" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Updates Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center mb-12">
            <h2 className="text-3xl font-bold text-ecell-dark slide-in-left">LATEST AT E-CELL</h2>
            <Link to="/updates" className="flex items-center text-ecell-blue hover:text-blue-700 transition-colors slide-in-right">
              View All <ArrowRight size={16} className="ml-1" />
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {latestUpdates.map((update, index) => (
              <div 
                key={update.id} 
                className="flex flex-col bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transition duration-300 slide-in-bottom"
                style={{ animationDelay: `${0.1 * index}s` }}
              >
                <div className="h-48 overflow-hidden">
                  <img 
                    src={update.image} 
                    alt={update.title} 
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-110" 
                  />
                </div>
                <div className="p-6 flex flex-col flex-grow">
                  <span className="text-sm text-ecell-blue font-semibold uppercase mb-2">{update.title}</span>
                  <h3 className="text-lg font-bold mb-4">{update.content}</h3>
                  <Link 
                    to={`/updates/${update.id}`} 
                    className="text-ecell-blue hover:text-blue-700 font-medium flex items-center mt-auto"
                  >
                    Read more <ArrowRight size={16} className="ml-1" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;

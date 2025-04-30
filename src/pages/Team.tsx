
import React from 'react';
import { Linkedin } from 'lucide-react';

const Team = () => {
  // Core Team Members
  const coreTeam = [
    {
      name: 'Jane Doe',
      position: 'President',
      image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'John Smith',
      position: 'Vice President',
      image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Emily Johnson',
      position: 'Secretary',
      image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Michael Brown',
      position: 'Treasurer',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Sarah Wilson',
      position: 'Events Coordinator',
      image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'David Lee',
      position: 'Marketing Head',
      image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Lisa Chen',
      position: 'Technical Lead',
      image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Robert Martinez',
      position: 'Public Relations',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    }
  ];

  // HULT Core Team
  const hultTeam = [
    {
      name: 'Alex Johnson',
      position: 'Campus Director',
      image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Maya Patel',
      position: 'Program Coordinator',
      image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Thomas Wilson',
      position: 'Outreach Manager',
      image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Sophia Rodriguez',
      position: 'Event Manager',
      image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80',
      linkedin: 'https://linkedin.com'
    }
  ];

  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="gradient-bg text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">OUR TEAM</h1>
            <p className="text-xl text-gray-300 font-serif">
              Meet the passionate individuals driving innovation and entrepreneurship on campus
            </p>
          </div>
        </div>
      </section>

      {/* Core Team Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center">Core Team</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
              {coreTeam.map((member, index) => (
                <div 
                  key={index} 
                  className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition duration-300"
                >
                  <div className="h-64 overflow-hidden">
                    <img 
                      src={member.image} 
                      alt={member.name} 
                      className="w-full h-full object-cover object-center" 
                    />
                  </div>
                  <div className="p-6">
                    <h3 className="font-bold text-lg mb-1">{member.name}</h3>
                    <p className="text-gray-600 mb-4">{member.position}</p>
                    <a
                      href={member.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-ecell-blue hover:text-blue-700 transition"
                    >
                      <Linkedin size={18} className="mr-1" /> LinkedIn
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HULT Team Section */}
      <section className="py-20 bg-ecell-gray">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center">HULT Prize Team</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
              {hultTeam.map((member, index) => (
                <div 
                  key={index} 
                  className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition duration-300"
                >
                  <div className="h-64 overflow-hidden">
                    <img 
                      src={member.image} 
                      alt={member.name} 
                      className="w-full h-full object-cover object-center" 
                    />
                  </div>
                  <div className="p-6">
                    <h3 className="font-bold text-lg mb-1">{member.name}</h3>
                    <p className="text-gray-600 mb-4">{member.position}</p>
                    <a
                      href={member.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-ecell-blue hover:text-blue-700 transition"
                    >
                      <Linkedin size={18} className="mr-1" /> LinkedIn
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Team;

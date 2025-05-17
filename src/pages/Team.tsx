
import React from 'react';
import { Linkedin } from 'lucide-react';

const Team = () => {
  const convenors = [ 
    {
      name: 'Ruta Bhanage',
      position: 'Co-Convenor',
      image: '/lovable-uploads/Ruta Bhanage.png',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Pranjal Agarwal',
      position: 'Co-Convenor',
      image: '/lovable-uploads/Pranjal Agarwal.png',
      linkedin: 'https://linkedin.com'
    }
   ];
  const humanResources = [ {
    name: 'Dev Mandoli',
    position: 'Executive',
    image: '/lovable-uploads/Dev Mandoli.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Vansh Goel',
    position: 'Executive',
    image: '/lovable-uploads/Vansh goel.png',
    linkedin: 'https://linkedin.com'
  } ];
  const financeAndManagement = [ 
    {
      name: 'Vachana P',
      position: 'Executive',
      image: '/lovable-uploads/Vachana P.png',
      linkedin: 'https://linkedin.com'
    }
   ];
  const corporatePartnership = [ {
      name: 'Ankshith Shetty',
      position: 'Executive',
      image: '/lovable-uploads/Ankshith Shetty.png',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Sinchan Rai',
      position: 'Executive',
      image: '/lovable-uploads/Sinchan Rai.png',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Bhavik Bafna',
      position: 'Executive',
      image: '/lovable-uploads/Bhavik Bafna.png',
      linkedin: 'https://linkedin.com'
    } ];
  const eventsAndOperations = [
    {
      name: 'Shiksha Pandey',
      position: 'Executive',
      image: '/lovable-uploads/Shiksha Pandey.png',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Vishnu Singh',
      position: 'Executive',
      image: '/lovable-uploads/Vishnu Singh.png',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Atreyo C',
      position: 'Executive',
      image: '/lovable-uploads/Atreyo C.png',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Ashima Garg',
      position: 'Coordinator',
      image: '/lovable-uploads/Ashima Garg.png',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'N Jashvanth Reddy',
      position: 'Coordinator',
      image: '/lovable-uploads/N Jashvanth Reddy.png',
      linkedin: 'https://linkedin.com'
    },
    {
      name: 'Sailesh Kumar',
      position: 'Coordinator',
      image: '/lovable-uploads/Sailesh Kumar.png',
      linkedin: 'https://linkedin.com'
    }
   ];
  const marketingAndPR = [ {
    name: 'Kaustabh Bhardwaj',
    position: 'Executive',
    image: '/lovable-uploads/Kaustabh Bhardwaj.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Vineeth Kumar',
    position: 'Executive',
    image: '/lovable-uploads/Vineeth kumar.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Rhythm Agarwal',
    position: 'Coordinator',
    image: '/lovable-uploads/Rhythm agarwal.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Riya Singh',
    position: 'Coordinator',
    image: '/lovable-uploads/Riya Singh.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Yash Lohia',
    position: 'Coordinator',
    image: '/lovable-uploads/Yash Lohia.png',
    linkedin: 'https://linkedin.com'
  }
  ];
  const designAndTech = [ {
    name: 'Lekha Bagalkot',
    position: 'Executive',
    image: '/lovable-uploads/Lekha Bagalkot.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Pranav Rao',
    position: 'Executive',
    image: '/lovable-uploads/Pranav Rao.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Tushar Kompella',
    position: 'Executive',
    image: '/lovable-uploads/Tushar Kompella.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Arnav Jain',
    position: 'Coordinator',
    image: '/lovable-uploads/Arnav Jain.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Aryan',
    position: 'Coordinator',
    image: '/lovable-uploads/Aryan.png',
    linkedin: 'https://linkedin.com'
  } ];
  const startupsAndInnovation = [  {
    name: 'Harshith Kothari',
    position: 'Executive',
    image: '/lovable-uploads/Harshith Kothari.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Deva Dikshith',
    position: 'Executive',
    image: '/lovable-uploads/Deva Dikshith.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Rohit Suresh',
    position: 'Executive',
    image: '/lovable-uploads/Rohit Suresh.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Eshwar T',
    position: 'Coordinator',
    image: '/lovable-uploads/Eshwar T.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Balesh T',
    position: 'Coordinator',
    image: '/lovable-uploads/Balesh T.png',
    linkedin: 'https://linkedin.com'
  },
  {
    name: 'Syed Farhan Ashraf',
    position: 'Coordinator',
    image: '/lovable-uploads/Syed Farhan Ashraf.png',
    linkedin: 'https://linkedin.com'
  }];

  const renderSection = (title, team) => (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold mb-12 text-center">{title}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
            {team.map((member, index) => (
              <div key={index} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition duration-300">
                <div className="h-64 overflow-hidden">
                  <img 
                    src={member.image} 
                    alt={member.name} 
                    className="w-full h-full object-cover object-center" 
                    onError={(e) => {
                      console.error(`Failed to load image: ${member.image}`);
                      e.currentTarget.src = "/placeholder.svg";
                    }}
                  />
                </div>
                <div className="p-6">
                  <h3 className="font-bold text-lg mb-1">{member.name}</h3>
                  <p className="text-gray-600 mb-4">{member.position}</p>
                  <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-ecell-blue hover:text-blue-700 transition">
                    <Linkedin size={18} className="mr-1" /> LinkedIn
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );

  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="gradient-bg text-white py-20 my-[26px]">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">OUR TEAM</h1>
            <p className="text-xl text-gray-300 font-poppins">
              Meet the passionate individuals driving innovation and entrepreneurship on campus
            </p>
          </div>
        </div>
      </section>

      {/* Team Sections */}
      {renderSection("Convenors", convenors)}
      {renderSection("Human Resource", humanResources)}
      {renderSection("Finance and Management", financeAndManagement)}
      {renderSection("Corporate Partnership", corporatePartnership)}
      {renderSection("Events and Operations", eventsAndOperations)}
      {renderSection("Marketing and Public Relations", marketingAndPR)}
      {renderSection("Design and Technology", designAndTech)}
      {renderSection("Department of Startups and Innovation", startupsAndInnovation)}
    </div>
  );
};

export default Team;

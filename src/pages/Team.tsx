import React from 'react';

const Team = () => {
  const convenors = [ 
    {
      name: 'Ruta Bhanage',
      position: 'Co-Convenor',
      image: '/lovable-uploads/Ruta Bhanage.png'
    },
    {
      name: 'Pranjal Agarwal',
      position: 'Co-Convenor',
      image: '/lovable-uploads/Pranjal Agarwal.JPG'
    }
   ];
  const humanResources = [ {
    name: 'Dev Mandoli',
    position: 'Executive',
    image: '/lovable-uploads/Dev Mandoli.png'
  },
  {
    name: 'Vansh Goel',
    position: 'Executive',
    image: '/lovable-uploads/Vansh Goel.png'
  } ];
  const financeAndManagement = [ 
    {
      name: 'Vachana P',
      position: 'Executive',
      image: '/lovable-uploads/Vachana P.png'
    }
   ];
  const corporatePartnership = [ {
      name: 'Ankshith Shetty',
      position: 'Executive',
      image: '/lovable-uploads/Ankshith Shetty.png'
    },
    {
      name: 'Sinchan Rai',
      position: 'Executive',
      image: '/lovable-uploads/Sinchan Rai.png'
    },
    {
      name: 'Bhavik Bafna',
      position: 'Executive',
      image: '/lovable-uploads/Bhavik Bafna.png'
    } ];
  const eventsAndOperations = [
    {
      name: 'Shiksha Pandey',
      position: 'Executive',
      image: '/lovable-uploads/Shiksha Pandey.png'
    },
    {
      name: 'Vishnu Singh',
      position: 'Executive',
      image: '/lovable-uploads/Vishnu Singh.png'
    },
    {
      name: 'Atreyo C',
      position: 'Executive',
      image: '/lovable-uploads/Atreyo C.png'
    },
    {
      name: 'Ashima Garg',
      position: 'Coordinator',
      image: '/lovable-uploads/ASHIMA GARG.png'
    },
    {
      name: 'N Jashvanth Reddy',
      position: 'Coordinator',
      image: '/lovable-uploads/N JASHVANTH REDDY.png'
    },
    {
      name: 'Sailesh Kumar',
      position: 'Coordinator',
      image: '/lovable-uploads/SAILESH KUMAR.png'
    }
   ];
  const marketingAndPR = [ {
    name: 'Kaustabh Bhardwaj',
    position: 'Executive',
    image: '/lovable-uploads/KAUSTABH BHARDWAJ.png'
  },
  {
    name: 'Vineeth Kumar',
    position: 'Executive',
    image: '/lovable-uploads/Vineeth kumar.png'
  },
  {
    name: 'Rhythm Agarwal',
    position: 'Coordinator',
    image: '/lovable-uploads/Rhythm Agarwal.png'
  },
  {
    name: 'Riya Singh',
    position: 'Coordinator',
    image: '/lovable-uploads/Riya Singh.png'
  },
  {
    name: 'Yash Lohia',
    position: 'Coordinator',
    image: '/lovable-uploads/Yash Lohia .jpg'
  }
  ];
  const designAndTech = [ {
    name: 'Lekha Bagalkot',
    position: 'Executive',
    image: '/lovable-uploads/Lekha Bagalkot.png'
  },
  {
    name: 'Pranav Rao',
    position: 'Executive',
    image: '/lovable-uploads/Pranav Rao.png'
  },
  {
    name: 'Tushar Kompella',
    position: 'Executive',
    image: '/lovable-uploads/Tushar Kompella.png'
  },
  {
    name: 'Arnav Jain',
    position: 'Coordinator',
    image: '/lovable-uploads/Arnav Jain.png'
  },
  {
    name: 'Aryan',
    position: 'Coordinator',
    image: '/lovable-uploads/Aryan.png'
  } ];
  const startupsAndInnovation = [  {
    name: 'Harshith Kothari',
    position: 'Executive',
    image: '/lovable-uploads/Harshit Kothari.jpg'
  },
  {
    name: 'Deva Dikshith',
    position: 'Executive',
    image: '/lovable-uploads/Deva Dikshith.png'
  },
  {
    name: 'Rohit Suresh',
    position: 'Executive',
    image: '/lovable-uploads/Rohit Suresh.png'
  },
  {
    name: 'Eshwar T',
    position: 'Coordinator',
    image: '/lovable-uploads/Eshwar T.png'
  },
  {
    name: 'Balesh T',
    position: 'Coordinator',
    image: '/lovable-uploads/Balesh T.png'
  },
  {
    name: 'Syed Farhan Ashraf',
    position: 'Coordinator',
    image: '/lovable-uploads/SYED FARHAN ASHRAF.png'
  }];

  const renderSection = (title, team) => (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold mb-16 text-center">{title}</h2>
          <div className="flex justify-center">
            <div
              className={`grid gap-x-4 gap-y-8 ${
                team.length === 1
                  ? 'grid-cols-1'
                  : team.length === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
              }`}
            >
              {team.map((member, index) => (
                <div
                  key={index}
                  className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition duration-300 transform hover:-translate-y-1"
                >
                  <div className="w-36 h-36 sm:w-48 sm:h-48 mx-auto overflow-hidden flex items-center justify-center p-3">
                    <img
                      src={member.image}
                      alt={member.name}
                      className="w-full h-full object-cover object-center rounded-lg"
                      onError={(e) => {
                        console.error(`Failed to load image: ${member.image}`);
                        e.currentTarget.src = "/placeholder.svg";
                      }}
                    />
                  </div>
                  <div className="p-4 sm:p-6 text-center">
                    <h3 className="font-bold text-base sm:text-lg mb-2">{member.name}</h3>
                    <p className="text-gray-600 text-sm sm:text-base">{member.position}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  return (
    <div className="pt-20 bg-gray-50">
      {/* Hero Section */}
      <section className="gradient-bg text-white py-20 mb-8">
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

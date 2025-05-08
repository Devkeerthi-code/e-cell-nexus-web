
import React from 'react';

const Collaborations = () => {
  // Brand Partnerships - Updated with all 36 logos
  const partnerLogos = [
    // Original logos
    { name: '1', logo: 'public/lovable-uploads/1.png' },
    { name: '2', logo: 'public/lovable-uploads/2.png' },
    { name: '3', logo: 'public/lovable-uploads/3.png' },
    { name: '4', logo: 'public/lovable-uploads/4.png' },
    { name: '5', logo: 'public/lovable-uploads/5.png' },
    { name: '6', logo: 'public/lovable-uploads/6.png' },
    { name: '7', logo: 'public/lovable-uploads/7.png' },
    { name: '8', logo: 'public/lovable-uploads/8.png' },
    { name: '9', logo: 'public/lovable-uploads/9.png' },
    { name: '10', logo: 'public/lovable-uploads/10.png' },
    { name: '11', logo: 'public/lovable-uploads/11.png' },
    { name: '12', logo: 'public/lovable-uploads/12.png' },
    { name: '13', logo: 'public/lovable-uploads/13.png' },
    { name: '14', logo: 'public/lovable-uploads/14.png' },
    { name: '15', logo: 'public/lovable-uploads/15.png' },
    { name: '16', logo: 'public/lovable-uploads/16.png' },
    { name: '17', logo: 'public/lovable-uploads/17.png' },
    { name: '18', logo: 'public/lovable-uploads/18.png' },
    { name: '19', logo: 'public/lovable-uploads/19.png' },
    { name: '20', logo: 'public/lovable-uploads/20.png' },
    { name: '21', logo: 'public/lovable-uploads/21.png' },
    { name: '22', logo: 'public/lovable-uploads/22.png' },
    { name: '23', logo: 'public/lovable-uploads/23.png' },
    { name: '24', logo: 'public/lovable-uploads/24.png' },
    { name: '25', logo: 'public/lovable-uploads/25.png' },
    { name: '26', logo: 'public/lovable-uploads/26.png' },
    { name: '27', logo: 'public/lovable-uploads/27.png' },
    { name: '28', logo: 'public/lovable-uploads/28.png' },
    { name: '29', logo: 'public/lovable-uploads/29.png' },
    { name: '30', logo: 'public/lovable-uploads/30.png' },
    { name: '31', logo: 'public/lovable-uploads/31.png' },
    { name: '32', logo: 'public/lovable-uploads/32.png' },
    { name: '33', logo: 'public/lovable-uploads/33.png' },
    { name: '34', logo: 'public/lovable-uploads/34.png' },
    { name: '35', logo: 'public/lovable-uploads/35.png' },
    { name: '36', logo: 'public/lovable-uploads/36.png' },
  ];

  // Ongoing Partnership Events
  const ongoingPartnerships = [{
    partnerName: 'Microsoft',
    eventName: 'Azure Cloud Innovation Challenge',
    description: 'A hackathon focused on developing innovative solutions using Microsoft Azure cloud services.',
    image: 'https://images.unsplash.com/photo-1530133532239-eda6f53fcf0f?auto=format&fit=crop&q=80',
    date: 'May 20-22, 2025'
  }, {
    partnerName: 'Google',
    eventName: 'Google Developer Workshop Series',
    description: 'A series of workshops covering Android development, Flutter, and Google Cloud Platform.',
    image: 'https://images.unsplash.com/photo-1573164574001-518958d9baa2?auto=format&fit=crop&q=80',
    date: 'June 5-30, 2025'
  }, {
    partnerName: 'Amazon Web Services',
    eventName: 'AWS Startup Day',
    description: 'An intensive one-day event featuring talks from AWS experts and hands-on sessions for startups.',
    image: 'https://images.unsplash.com/photo-1573496546735-c493801efb7b?auto=format&fit=crop&q=80',
    date: 'July 15, 2025'
  }];

  // Major Partnerships
  const majorPartnerships = [{
    partnerName: 'IBM',
    programName: 'IBM Skills Academy',
    description: 'A comprehensive program providing students with training on emerging technologies like AI, blockchain, and cloud computing.',
    benefits: ['Access to IBM Cloud credits', 'Certification opportunities', 'Mentorship from IBM professionals', 'Exclusive workshops and webinars'],
    logo: 'public/lovable-uploads/24a6eb3d-bd9a-4045-8db7-73a0161614fd.png'
  }, {
    partnerName: 'Oracle',
    programName: 'Oracle Student Innovation Program',
    description: 'A year-long program supporting student innovation projects with Oracle technologies and mentorship.',
    benefits: ['Oracle Cloud credits worth $5000', 'Technical support and guidance', 'Exposure to industry experts', 'Project showcase opportunities'],
    logo: 'public/lovable-uploads/c2806e78-a10f-4142-bfc0-dffc7e6c6700.png'
  }, {
    partnerName: 'Y Combinator',
    programName: 'YC Startup School Access',
    description: 'Special access to Y Combinator\'s Startup School resources and network for E-Cell members.',
    benefits: ['Exclusive YC Startup School content', 'Networking with YC partners', 'Guidance on startup fundraising', 'Pitch deck reviews'],
    logo: 'public/lovable-uploads/1aebbd6a-e6e4-4ed9-b632-497a25486395.png'
  }];

  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="gradient-bg text-white py-20 my-[26px]">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">COLLABORATIONS</h1>
            <p className="text-xl text-gray-300 font-poppins">
              Our valued partners helping us nurture the next generation of entrepreneurs
            </p>
          </div>
        </div>
      </section>

      {/* Partner Logos Section - Updated to 9x4 grid */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold mb-12 text-center">Our Brand Partners</h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-4 items-center max-w-7xl mx-auto">
            {partnerLogos.map((partner, index) => (
              <div key={index} className="flex justify-center items-center p-3 bg-white rounded-lg shadow-sm hover:shadow-md transition duration-300">
                <img src={partner.logo} alt={partner.name} className="h-12 md:h-14 object-contain" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ongoing Partnership Events */}
      <section className="py-16 bg-ecell-gray">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold mb-12 text-center">Ongoing Partnership Events</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {ongoingPartnerships.map((partnership, index) => (
              <div key={index} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition duration-300">
                <div className="h-48 overflow-hidden">
                  <img src={partnership.image} alt={partnership.eventName} className="w-full h-full object-cover" />
                </div>
                <div className="p-6">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-sm text-ecell-blue font-semibold">{partnership.partnerName}</span>
                    <span className="text-xs text-gray-500">{partnership.date}</span>
                  </div>
                  <h3 className="font-bold text-xl mb-2">{partnership.eventName}</h3>
                  <p className="text-gray-600 font-poppins">{partnership.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Major Partnerships */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold mb-12 text-center">Major Partnerships</h2>
          <div className="space-y-12 max-w-4xl mx-auto">
            {majorPartnerships.map((partnership, index) => (
              <div key={index} className="bg-white rounded-lg shadow-md p-6 md:p-8 flex flex-col md:flex-row gap-8">
                <div className="md:w-1/4 flex justify-center items-start">
                  <img src={partnership.logo} alt={partnership.partnerName} className="h-20 object-contain" />
                </div>
                <div className="md:w-3/4">
                  <div className="mb-4">
                    <span className="text-sm text-ecell-blue font-semibold">{partnership.partnerName}</span>
                    <h3 className="font-bold text-2xl mt-1">{partnership.programName}</h3>
                  </div>
                  <p className="text-gray-600 mb-6 font-poppins">{partnership.description}</p>
                  <div>
                    <h4 className="font-semibold mb-3">Key Benefits:</h4>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {partnership.benefits.map((benefit, i) => (
                        <li key={i} className="flex items-start space-x-2">
                          <span className="text-ecell-blue">•</span>
                          <span className="text-gray-700 font-poppins">{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Collaborations;

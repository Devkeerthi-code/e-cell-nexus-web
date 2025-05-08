
import React from 'react';

const Collaborations = () => {
  // Brand Partnerships - Updated with all 36 logos
  const partnerLogos = [
    // Original logos
    { name: 'Google', logo: 'public/lovable-uploads/71f7587a-b1fa-44e6-99ac-d7854afa20fd.png' },
    { name: 'Intel', logo: 'public/lovable-uploads/96a996b6-9bb3-4824-9b16-8a6f272e0fd8.png' },
    { name: 'Ingersoll Rand', logo: 'public/lovable-uploads/0c9332ad-728c-4f06-b1fd-6b08600f246a.png' },
    { name: 'Campus', logo: 'public/lovable-uploads/3abd5051-bb7c-4b03-9804-0390bc874cab.png' },
    { name: 'Coca-Cola', logo: 'public/lovable-uploads/8038310f-1c77-4036-8156-9e9d254585c0.png' },
    { name: 'InsightsIAS', logo: 'public/lovable-uploads/fe09dad3-80bc-4af7-921f-8902290491b3.png' },
    { name: 'MG', logo: 'public/lovable-uploads/42c618db-7423-4745-a5e2-9c46d4f0dd57.png' },
    { name: 'Mirchi', logo: 'public/lovable-uploads/7fa31aba-6cfb-4f0b-a6a2-1fe62c73cf16.png' },
    { name: 'Cisco', logo: 'public/lovable-uploads/3a6206eb-83a2-4c76-8b91-064a403a99ef.png' },
    
    // New uploaded logos
    { name: 'NFC', logo: 'public/lovable-uploads/cba47f3f-1d72-4745-a3bf-7c2224ff9f33.png' },
    { name: 'Bhagyalakshmi', logo: 'public/lovable-uploads/6f9390dd-47c6-4b83-be4e-258f42658f0a.png' },
    { name: 'Red Bull', logo: 'public/lovable-uploads/bd4529be-53fb-4dc3-a421-df3ccec5089a.png' },
    { name: 'AWS', logo: 'public/lovable-uploads/c9e9da9f-76bf-4a49-a9c2-f2c9fcc55013.png' },
    { name: 'Zphyers', logo: 'public/lovable-uploads/e9857fa1-4cba-4048-aa8f-e8c1fb7c1655.png' },
    { name: 'Unstop', logo: 'public/lovable-uploads/332ecc1e-0f46-4351-830c-70ee7f6eb3cf.png' },
    { name: 'Sleepy Owl Coffee', logo: 'public/lovable-uploads/2c9357b6-8624-4eeb-a71b-971d26b3f562.png' },
    { name: 'Nutribs', logo: 'public/lovable-uploads/743d6e55-9c2a-4457-85ff-ecbd5238b61f.png' },
    { name: 'BlueLearn', logo: 'public/lovable-uploads/0877559d-74a4-4c9b-8ba4-583442ed6590.png' },
    { name: 'Royal Brothers', logo: 'public/lovable-uploads/5403ed60-de36-426e-9204-00e6ad4b5489.png' },
    { name: 'Ixigo', logo: 'public/lovable-uploads/671d782e-78ff-4c35-ae61-4dcb80964917.png' },
    { name: 'Holiday Inn', logo: 'public/lovable-uploads/a46224f2-0255-4622-8be5-e735c3623efc.png' },
    { name: 'Cube', logo: 'public/lovable-uploads/9068b21f-c7fc-4552-afa0-1f95669e1b4f.png' },
    { name: 'Asus', logo: 'public/lovable-uploads/84dc801f-419e-4f7c-aba3-5f52af0ed554.png' },
    { name: 'EaseMyTrip', logo: 'public/lovable-uploads/e62c4f98-f588-492b-a372-3aea58381aa0.png' },
    { name: 'MarkoKnow', logo: 'public/lovable-uploads/6b3db56c-bbf6-4147-b5be-626bc1e81042.png' },
    
    // Adding more placeholder logos to reach 36 total
    { name: 'IBM', logo: 'public/lovable-uploads/24a6eb3d-bd9a-4045-8db7-73a0161614fd.png' },
    { name: 'Oracle', logo: 'public/lovable-uploads/c2806e78-a10f-4142-bfc0-dffc7e6c6700.png' },
    { name: 'Y Combinator', logo: 'public/lovable-uploads/1aebbd6a-e6e4-4ed9-b632-497a25486395.png' },
    { name: 'Google2', logo: 'public/lovable-uploads/71f7587a-b1fa-44e6-99ac-d7854afa20fd.png' },
    { name: 'Intel2', logo: 'public/lovable-uploads/96a996b6-9bb3-4824-9b16-8a6f272e0fd8.png' },
    { name: 'Ingersoll Rand2', logo: 'public/lovable-uploads/0c9332ad-728c-4f06-b1fd-6b08600f246a.png' },
    { name: 'Campus2', logo: 'public/lovable-uploads/3abd5051-bb7c-4b03-9804-0390bc874cab.png' },
    { name: 'Coca-Cola2', logo: 'public/lovable-uploads/8038310f-1c77-4036-8156-9e9d254585c0.png' },
    { name: 'InsightsIAS2', logo: 'public/lovable-uploads/fe09dad3-80bc-4af7-921f-8902290491b3.png' },
    { name: 'MG2', logo: 'public/lovable-uploads/42c618db-7423-4745-a5e2-9c46d4f0dd57.png' }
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


import { useState } from 'react';
import { Tab } from '@headlessui/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const Initiatives = () => {
  const initiatives = [
    {
      id: 'embark',
      name: 'Embark',
      description: 'An orientation program for first-year students to introduce them to the world of entrepreneurship and innovation.',
      years: [
        { 
          year: '2024',
          highlights: [
            'Over 500 first-year participants',
            'Interactive sessions with 5 successful entrepreneurs',
            'Workshops on Design Thinking and Business Model Canvas',
          ],
          photos: [
            'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&q=80',
          ],
          sponsors: ['Google', 'Microsoft', 'Amazon']
        },
        { 
          year: '2023',
          highlights: [
            'Featured keynote speech by leading tech entrepreneur',
            'Introduced "Ideathon" competition for freshers',
            '300+ attendees from all departments'
          ],
          photos: [
            'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1576267423445-b2e0074d68a4?auto=format&fit=crop&q=80',
          ],
          sponsors: ['Adobe', 'Intel', 'Cisco']
        },
      ]
    },
    {
      id: 'exuberance',
      name: 'Exuberance',
      description: 'An annual entrepreneurship festival featuring competitions, workshops, and networking opportunities.',
      years: [
        { 
          year: '2024',
          highlights: [
            '3-day entrepreneurship festival with 2000+ attendees',
            'Startup expo featuring 50+ student ventures',
            'Panel discussions with industry leaders and investors'
          ],
          photos: [
            'https://images.unsplash.com/photo-1551818905-29c07d4802d0?auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&q=80',
          ],
          sponsors: ['Oracle', 'IBM', 'Deloitte']
        },
        { 
          year: '2023',
          highlights: [
            'Theme: "Sustainable Innovation"',
            'Workshops on green entrepreneurship',
            '30+ startups showcased their products'
          ],
          photos: [
            'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1560523160-754a9e25c68f?auto=format&fit=crop&q=80',
          ],
          sponsors: ['Accenture', 'PayPal', 'SAP']
        },
      ]
    },
    {
      id: 'hult',
      name: 'HULT Prize',
      description: 'Campus round for the prestigious Hult Prize, focusing on social entrepreneurship and global challenges.',
      years: [
        { 
          year: '2024',
          highlights: [
            'Theme: "Food for Good"',
            '25 teams presented solutions for sustainable food systems',
            'Winning team proceeded to regional finals'
          ],
          photos: [
            'https://images.unsplash.com/photo-1559223607-a43c990c692c?auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1591115765373-5207764f72e4?auto=format&fit=crop&q=80',
          ],
          sponsors: ['Hult Prize Foundation', 'Unilever', 'Nestle']
        },
        { 
          year: '2023',
          highlights: [
            'Theme: "Reimagining Education"',
            '20 teams competed with innovative solutions',
            'Mentoring sessions with educational experts'
          ],
          photos: [
            'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1507537297725-24a1c029d3ca?auto=format&fit=crop&q=80',
          ],
          sponsors: ['Hult Prize Foundation', 'Pearson', 'Coursera']
        },
      ]
    },
    {
      id: '8th-mile',
      name: '8th MILE',
      description: 'A mentorship program connecting students with industry experts to guide them through their entrepreneurial journey.',
      years: [
        { 
          year: '2024',
          highlights: [
            'Mentorship for 15 selected student startups',
            '10 successful funding pitches following the program',
            'Industry mentors from various sectors'
          ],
          photos: [
            'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1557426272-fc759fdf7a8d?auto=format&fit=crop&q=80',
          ],
          sponsors: ['Y Combinator', 'Sequoia Capital', 'Blume Ventures']
        },
        { 
          year: '2023',
          highlights: [
            '12 startups enrolled in the mentorship program',
            'Focus on tech innovation and sustainability',
            'Virtual mentoring sessions with global experts'
          ],
          photos: [
            'https://images.unsplash.com/photo-1573164574572-cb89e39749b4?auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1565398305779-72d738f2e288?auto=format&fit=crop&q=80',
          ],
          sponsors: ['Accel', 'Elevation Capital', 'Venture Highway']
        },
      ]
    },
    {
      id: 'e-summit',
      name: 'E-Summit',
      description: 'Our flagship entrepreneurship summit featuring keynote speeches, panel discussions, and networking opportunities.',
      years: [
        { 
          year: '2024',
          highlights: [
            'Theme: "Beyond Boundaries"',
            '2-day summit with 30+ speakers',
            'Pitch competition with prizes worth ₹5 lakhs'
          ],
          photos: [
            'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&q=80',
          ],
          sponsors: ['Google Cloud', 'Goldman Sachs', 'Freshworks']
        },
        { 
          year: '2023',
          highlights: [
            'Theme: "Innovative Disruption"',
            'Fireside chats with unicorn founders',
            'Startup showcase with 40+ exhibitors'
          ],
          photos: [
            'https://images.unsplash.com/photo-1591115765373-5207764f72e4?auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&q=80',
          ],
          sponsors: ['LinkedIn', 'Razorpay', 'Swiggy']
        },
      ]
    },
  ];

  const [selectedInitiative, setSelectedInitiative] = useState(initiatives[0]);

  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="gradient-bg text-white py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center slide-in-top">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">FLAGSHIP EVENTS</h1>
            <p className="text-xl text-gray-300 font-poppins font-light">Explore our flagship programs and events</p>
          </div>
        </div>
      </section>

      {/* Initiatives Tabs */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <Tab.Group>
            <Tab.List className="flex flex-wrap justify-center space-x-1 space-y-2 sm:space-y-0 rounded-xl mb-8 slide-in-bottom">
              {initiatives.map((initiative) => (
                <Tab
                  key={initiative.id}
                  className={({ selected }) =>
                    `px-5 py-3 text-lg font-medium leading-5 rounded-lg transition-all duration-300
                    ${
                      selected
                        ? 'bg-ecell-blue text-white shadow-lg scale-105'
                        : 'text-gray-700 hover:bg-ecell-gray hover:text-gray-900'
                    }`
                  }
                  onClick={() => setSelectedInitiative(initiative)}
                >
                  {initiative.name}
                </Tab>
              ))}
            </Tab.List>
            <Tab.Panels className="mt-10">
              {initiatives.map((initiative) => (
                <Tab.Panel
                  key={initiative.id}
                  className="bg-white rounded-xl p-8 shadow-lg slide-in-right"
                >
                  <div className="mb-8">
                    <h2 className="text-4xl md:text-5xl font-bold mb-4 text-ecell-darkblue">{initiative.name}</h2>
                    <p className="text-lg text-gray-700 mb-6 font-poppins font-light">{initiative.description}</p>
                  </div>

                  {/* Years Tabs */}
                  <Tab.Group>
                    <Tab.List className="flex space-x-1 border-b border-gray-200 mb-8">
                      {selectedInitiative.years.map((yearItem) => (
                        <Tab
                          key={yearItem.year}
                          className={({ selected }) =>
                            `px-6 py-3 text-lg font-medium leading-5 relative transition-all duration-300
                            ${
                              selected
                                ? 'text-ecell-blue border-b-2 border-ecell-blue'
                                : 'text-gray-500 hover:text-gray-700'
                            }`
                          }
                        >
                          {yearItem.year}
                        </Tab>
                      ))}
                    </Tab.List>
                    <Tab.Panels>
                      {selectedInitiative.years.map((yearItem, idx) => (
                        <Tab.Panel key={idx} className="animate-fade-in">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Left Column: Highlights */}
                            <div className="slide-in-left">
                              <h3 className="text-2xl font-semibold mb-5">Highlights</h3>
                              <ul className="space-y-4">
                                {yearItem.highlights.map((highlight, i) => (
                                  <li key={i} className="flex items-start space-x-2 hover:translate-x-1 transition-transform">
                                    <span className="text-ecell-blue mt-0.5 text-xl">•</span>
                                    <span className="font-poppins font-light">{highlight}</span>
                                  </li>
                                ))}
                              </ul>
                              
                              <h3 className="text-2xl font-semibold mt-10 mb-5">Sponsors</h3>
                              <div className="flex flex-wrap gap-4">
                                {yearItem.sponsors.map((sponsor, i) => (
                                  <span 
                                    key={i} 
                                    className="bg-ecell-gray px-4 py-2 rounded-md text-sm hover:bg-ecell-blue hover:text-white transition-colors"
                                  >
                                    {sponsor}
                                  </span>
                                ))}
                              </div>
                            </div>
                            
                            {/* Right Column: Gallery */}
                            <div className="slide-in-right">
                              <h3 className="text-2xl font-semibold mb-5">Gallery</h3>
                              <div className="grid grid-cols-2 gap-4">
                                {yearItem.photos.map((photo, i) => (
                                  <div key={i} className="rounded-lg overflow-hidden h-48 shadow-md hover:shadow-xl transition-shadow">
                                    <img 
                                      src={photo} 
                                      alt={`${selectedInitiative.name} ${yearItem.year}`} 
                                      className="w-full h-full object-cover hover:scale-110 transition-transform duration-500" 
                                    />
                                  </div>
                                ))}
                              </div>
                              
                              <div className="mt-10 text-center">
                                <Link 
                                  to={`/initiatives/${initiative.id}/${yearItem.year}`}
                                  className="inline-flex items-center text-ecell-blue hover:text-ecell-darkblue font-medium hover:translate-x-1 transition-transform"
                                >
                                  View Full Recap <ArrowRight size={18} className="ml-2" />
                                </Link>
                              </div>
                            </div>
                          </div>
                        </Tab.Panel>
                      ))}
                    </Tab.Panels>
                  </Tab.Group>
                </Tab.Panel>
              ))}
            </Tab.Panels>
          </Tab.Group>
        </div>
      </section>
    </div>
  );
};

export default Initiatives;


import React from 'react';
import VerticalCard from '@/components/VerticalCard';
import { Megaphone, Handshake, Calendar, Rocket, Paintbrush } from 'lucide-react';

const About = () => {
  return <div className="pt-20">
      {/* Hero Section */}
      <section className="gradient-bg text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">ABOUT E-CELL RVCE</h1>
            <div className="w-20 h-1 bg-white mx-auto mb-8"></div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="mb-16">
              <h2 className="text-3xl font-bold mb-8 text-center">WHO WE ARE</h2>
              <p className="text-lg text-gray-700 mb-6 font-poppins\n">
                We ignite entrepreneurial passion through a variety of activities, encouraging unconventional solutions and inspiring innovation. Our aim is to empower students to turn their ideas into action.
              </p>
              <p className="text-lg text-gray-700 mb-6 font-poppins">
                From inspiring workshops and captivating speaker sessions to vibrant festivals that celebrate innovation, we offer a variety of engaging activities for students to explore their entrepreneurial potential.
              </p>
              <p className="text-lg text-gray-700 font-poppins">
                What sets the Entrepreneurship Cell apart is our commitment to holistic skill development. Through carefully curated events, we aim to enhance students' communication, leadership, and problem-solving abilities, equipping them with practical skills that extend beyond textbooks. Whether you're a budding entrepreneur or simply curious about the world of business, E-Cell promises an enriching experience that extends far beyond the classroom.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
              <div className="flex flex-col bg-white p-8 rounded-lg shadow-md">
                <h3 className="text-2xl font-bold mb-4">OUR VISION</h3>
                <div className="w-16 h-1 bg-ecell-blue mb-6"></div>
                <div className="w-full mb-6">
                  <img src="https://images.unsplash.com/photo-1581090464777-f3220bbe1b8b" alt="Our Vision" className="rounded-lg w-full h-48 object-cover shadow-md" />
                </div>
                <p className="text-gray-700 font-serif">
                  To create a vibrant ecosystem that fosters innovation and entrepreneurship, empowering students to become job creators rather than job seekers. We envision a community where ideas flourish, collaboration thrives, and entrepreneurial thinking becomes second nature.
                </p>
              </div>
              <div className="flex flex-col bg-white p-8 rounded-lg shadow-md">
                <h3 className="text-2xl font-bold mb-4">OUR MISSION</h3>
                <div className="w-16 h-1 bg-ecell-blue mb-6"></div>
                <div className="w-full mb-6">
                  <img src="https://images.unsplash.com/photo-1519389950473-47ba0277781c" alt="Our Mission" className="rounded-lg w-full h-48 object-cover shadow-md" />
                </div>
                <p className="text-gray-700 font-serif">
                  To provide platforms, resources, and mentorship that enable students to explore and pursue entrepreneurial ventures. We strive to build a strong network connecting students with industry experts, successful entrepreneurs, and potential investors, facilitating meaningful interactions and learning opportunities.
                </p>
              </div>
            </div>

            <div className="bg-ecell-gray p-8 md:p-12 rounded-lg mb-16">
              <h3 className="text-2xl font-bold mb-6 text-center">WHY JOIN US?</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="flex">
                  <div className="mr-4 text-ecell-blue">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-lg font-bold mb-2">Skill Development</h4>
                    <p className="text-gray-700 font-poppins">Enhance your leadership, communication, and problem-solving abilities through our workshops and events.</p>
                  </div>
                </div>
                <div className="flex">
                  <div className="mr-4 text-ecell-blue">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-lg font-bold mb-2">Networking Opportunities</h4>
                    <p className="text-gray-700 font-poppins">Connect with industry experts, entrepreneurs, and like-minded peers to expand your professional network.</p>
                  </div>
                </div>
                <div className="flex">
                  <div className="mr-4 text-ecell-blue">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-lg font-bold mb-2">Mentorship</h4>
                    <p className="text-gray-700 font-poppins">Receive guidance from experienced mentors who can help you navigate your entrepreneurial journey.</p>
                  </div>
                </div>
                <div className="flex">
                  <div className="mr-4 text-ecell-blue">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-lg font-bold mb-2">Resource Access</h4>
                    <p className="text-gray-700 font-poppins">Gain access to resources, tools, and facilities that can help turn your innovative ideas into reality.</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Our Verticals Section */}
            <div className="mb-16">
              <h2 className="text-3xl font-bold mb-8 text-center">OUR VERTICALS</h2>
              <p className="text-lg text-gray-700 mb-8 text-center">
                E-Cell RVCE operates through five specialized verticals, each focused on different aspects of entrepreneurship and innovation.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <VerticalCard 
                  title="Marketing & PR"
                  description="Promoting entrepreneurial activities and managing E-Cell's brand identity across various platforms."
                  icon={Megaphone}
                  color="#9b87f5"
                  route="/verticals/marketing"
                />
                <VerticalCard 
                  title="Corporate Partnerships"
                  description="Building relationships with companies and securing sponsorships for E-Cell activities."
                  icon={Handshake}
                  color="#7E69AB"
                  route="/verticals/corporate"
                />
                <VerticalCard 
                  title="Design & Tech"
                  description="Creating digital assets and managing technical aspects of E-Cell's initiatives."
                  icon={Paintbrush}
                  color="#6E59A5"
                  route="/verticals/design"
                />
                <VerticalCard 
                  title="Events & Operations"
                  description="Planning, organizing, and executing entrepreneurial events, competitions, and workshops."
                  icon={Calendar}
                  color="#1A1F2C"
                  route="/verticals/events"
                />
                <VerticalCard 
                  title="Startups & Innovations"
                  description="Supporting student startups and fostering innovation through mentorship and resources."
                  icon={Rocket}
                  color="#D6BCFA"
                  route="/verticals/startups"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>;
};
export default About;


import React from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Rocket } from 'lucide-react';

const Startups = () => {
  const navigate = useNavigate();
  
  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-purple-400 to-pink-400 text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-block p-3 rounded-full bg-white/10 mb-6">
              <Rocket className="h-12 w-12" />
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">Startups & Innovations</h1>
            <div className="w-20 h-1 bg-white mx-auto mb-8"></div>
            <p className="text-xl opacity-90">Nurturing ideas into thriving ventures</p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="mb-16">
              <h2 className="text-3xl font-bold mb-8 text-center">WHAT WE DO</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
                <div>
                  <img 
                    src="https://images.unsplash.com/photo-1519389950473-47ba0277781c" 
                    alt="Startups Team" 
                    className="rounded-lg shadow-md w-full h-64 object-cover mb-6"
                  />
                </div>
                <div>
                  <ul className="space-y-4">
                    <li className="flex items-start">
                      <span className="text-purple-600 mr-3">•</span>
                      <p>Support student startups from ideation to execution</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-purple-600 mr-3">•</span>
                      <p>Connect entrepreneurs with mentors and industry advisors</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-purple-600 mr-3">•</span>
                      <p>Organize pitch competitions and funding opportunities</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-purple-600 mr-3">•</span>
                      <p>Facilitate access to resources, workspace, and tools</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-purple-600 mr-3">•</span>
                      <p>Create an innovation ecosystem that nurtures entrepreneurial thinking</p>
                    </li>
                  </ul>
                </div>
              </div>
              
              <div className="mb-16">
                <h2 className="text-3xl font-bold mb-8 text-center">WHY JOIN THIS VERTICAL?</h2>
                <div className="bg-pink-50 p-8 rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-purple-700">Startup Knowledge</h3>
                      <p>Gain first-hand understanding of startup ecosystems, funding mechanisms, and growth strategies.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-purple-700">Mentor Network</h3>
                      <p>Build relationships with successful founders, investors, and innovation experts.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-purple-700">Entrepreneurial Mindset</h3>
                      <p>Develop creative problem-solving skills and the ability to identify opportunities.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-purple-700">Launch Your Own Venture</h3>
                      <p>Get direct support for your own entrepreneurial ideas while helping others.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="text-center">
              <Button 
                onClick={() => navigate('/about')} 
                variant="outline" 
                className="mr-4"
              >
                Back to All Verticals
              </Button>
              <Button 
                onClick={() => navigate('/contact')} 
                className="bg-purple-500 hover:bg-purple-600"
              >
                Join This Vertical
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Startups;

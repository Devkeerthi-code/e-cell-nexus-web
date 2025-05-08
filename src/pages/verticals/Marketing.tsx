
import React from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Megaphone } from 'lucide-react';

const Marketing = () => {
  const navigate = useNavigate();
  
  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-block p-3 rounded-full bg-white/10 mb-6">
              <Megaphone className="h-12 w-12" />
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">Marketing & Public Relations</h1>
            <div className="w-20 h-1 bg-white mx-auto mb-8"></div>
            <p className="text-xl opacity-90">Crafting E-Cell's voice and amplifying our impact</p>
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
                    src="https://images.unsplash.com/photo-1581091226825-a6a2a5aee158" 
                    alt="Marketing Team" 
                    className="rounded-lg shadow-md w-full h-64 object-cover mb-6"
                  />
                </div>
                <div>
                  <ul className="space-y-4">
                    <li className="flex items-start">
                      <span className="text-purple-600 mr-3">•</span>
                      <p>Craft and manage the E-Cell brand identity across all platforms</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-purple-600 mr-3">•</span>
                      <p>Create compelling content for social media, website, and print materials</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-purple-600 mr-3">•</span>
                      <p>Lead publicity campaigns for E-Cell events and initiatives</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-purple-600 mr-3">•</span>
                      <p>Develop creative strategies to increase engagement and awareness</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-purple-600 mr-3">•</span>
                      <p>Manage media relations and external communications</p>
                    </li>
                  </ul>
                </div>
              </div>
              
              <div className="mb-16">
                <h2 className="text-3xl font-bold mb-8 text-center">WHY JOIN THIS VERTICAL?</h2>
                <div className="bg-purple-50 p-8 rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-purple-700">Develop Creative Skills</h3>
                      <p>Enhance your creativity and storytelling abilities by creating engaging content across multiple platforms.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-purple-700">Build Your Portfolio</h3>
                      <p>Create real marketing campaigns that showcase your abilities to future employers.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-purple-700">Network with Industry Experts</h3>
                      <p>Connect with marketing professionals and agencies during collaborations and events.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-purple-700">Learn Practical Skills</h3>
                      <p>Gain hands-on experience with digital marketing tools, analytics, and content creation software.</p>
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
                className="bg-purple-600 hover:bg-purple-700"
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

export default Marketing;

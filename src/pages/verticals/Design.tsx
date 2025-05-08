
import React from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Icon as DesignIcon } from 'lucide-react';

const Design = () => {
  const navigate = useNavigate();
  
  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-violet-600 to-purple-600 text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-block p-3 rounded-full bg-white/10 mb-6">
              <DesignIcon className="h-12 w-12" />
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">Design & Tech</h1>
            <div className="w-20 h-1 bg-white mx-auto mb-8"></div>
            <p className="text-xl opacity-90">Creating digital experiences and technological solutions</p>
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
                    src="https://images.unsplash.com/photo-1461749280684-dccba630e2f6" 
                    alt="Design and Tech Team" 
                    className="rounded-lg shadow-md w-full h-64 object-cover mb-6"
                  />
                </div>
                <div>
                  <ul className="space-y-4">
                    <li className="flex items-start">
                      <span className="text-violet-600 mr-3">•</span>
                      <p>Design websites, apps, and digital platforms for E-Cell initiatives</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-violet-600 mr-3">•</span>
                      <p>Create visual assets including posters, social media graphics, and event materials</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-violet-600 mr-3">•</span>
                      <p>Develop and maintain technical infrastructure for E-Cell operations</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-violet-600 mr-3">•</span>
                      <p>Implement innovative tech solutions for entrepreneurial events</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-violet-600 mr-3">•</span>
                      <p>Support student entrepreneurs with design and technical guidance</p>
                    </li>
                  </ul>
                </div>
              </div>
              
              <div className="mb-16">
                <h2 className="text-3xl font-bold mb-8 text-center">WHY JOIN THIS VERTICAL?</h2>
                <div className="bg-violet-50 p-8 rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-violet-700">Build Your Portfolio</h3>
                      <p>Create real-world design and technical projects to showcase your skills to future employers.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-violet-700">Learn New Technologies</h3>
                      <p>Stay updated with the latest design tools, programming languages, and technical innovations.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-violet-700">Collaborate Cross-functionally</h3>
                      <p>Work with other verticals to understand the intersection of design, technology, and business.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-violet-700">Creative Freedom</h3>
                      <p>Express your creativity and technical skills through innovative solutions for real challenges.</p>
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
                className="bg-violet-600 hover:bg-violet-700"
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

export default Design;

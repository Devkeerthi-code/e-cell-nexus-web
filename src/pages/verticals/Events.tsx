
import React from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';

const Events = () => {
  const navigate = useNavigate();
  
  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-gray-800 to-gray-900 text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-block p-3 rounded-full bg-white/10 mb-6">
              <CalendarDays className="h-12 w-12" />
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">Events & Operations</h1>
            <div className="w-20 h-1 bg-white mx-auto mb-8"></div>
            <p className="text-xl opacity-90">Orchestrating impactful experiences for the entrepreneurial community</p>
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
                    src="https://images.unsplash.com/photo-1488590528505-98d2b5aba04b" 
                    alt="Events Team" 
                    className="rounded-lg shadow-md w-full h-64 object-cover mb-6"
                  />
                </div>
                <div>
                  <ul className="space-y-4">
                    <li className="flex items-start">
                      <span className="text-gray-600 mr-3">•</span>
                      <p>Plan and execute entrepreneurial events, workshops, and conferences</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-gray-600 mr-3">•</span>
                      <p>Manage logistics, scheduling, and resource allocation</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-gray-600 mr-3">•</span>
                      <p>Coordinate with speakers, judges, and external participants</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-gray-600 mr-3">•</span>
                      <p>Ensure smooth execution of E-Cell's flagship events</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-gray-600 mr-3">•</span>
                      <p>Develop innovative event concepts that engage and educate</p>
                    </li>
                  </ul>
                </div>
              </div>
              
              <div className="mb-16">
                <h2 className="text-3xl font-bold mb-8 text-center">WHY JOIN THIS VERTICAL?</h2>
                <div className="bg-gray-50 p-8 rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-gray-700">Project Management Skills</h3>
                      <p>Develop your ability to plan, coordinate, and execute complex projects with multiple stakeholders.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-gray-700">Leadership Experience</h3>
                      <p>Lead teams and take ownership of important initiatives that impact the entire entrepreneurial ecosystem.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-gray-700">Problem-Solving</h3>
                      <p>Develop quick thinking and adaptability when managing live events and unexpected challenges.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-gray-700">Industry Exposure</h3>
                      <p>Interact directly with speakers, judges, and industry professionals during event execution.</p>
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
                className="bg-gray-800 hover:bg-gray-900"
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

export default Events;

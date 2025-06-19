import React from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, ArrowRight, CheckCircle2 } from 'lucide-react';

const Events = () => {
  const navigate = useNavigate();
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 text-white py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-block p-4 rounded-2xl bg-white/10 mb-8 transform hover:rotate-12 transition-transform duration-300">
              <CalendarDays className="h-14 w-14" />
            </div>
            <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-200 to-white">
              Events & Operations
            </h1>
            <div className="w-24 h-1 bg-ecell-blue mx-auto mb-8"></div>
            <p className="text-xl text-gray-300 leading-relaxed">
              Orchestrating impactful experiences for the entrepreneurial community
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            {/* What We Do Section */}
            <div className="mb-24">
              <h2 className="text-4xl font-bold mb-16 text-center">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600">
                  WHAT WE DO
                </span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
                <div className="relative group">
                  <div className="absolute -inset-1 bg-gradient-to-r from-ecell-blue to-blue-600 rounded-lg blur opacity-25 group-hover:opacity-75 transition duration-1000"></div>
                  <img 
                    src="https://images.unsplash.com/photo-1488590528505-98d2b5aba04b" 
                    alt="Events Team" 
                    className="rounded-lg shadow-2xl w-full h-[400px] object-cover relative transform group-hover:scale-[1.01] transition duration-500"
                  />
                </div>
                <div className="flex flex-col justify-center">
                  <ul className="space-y-6">
                    {[
                      "Plan and execute entrepreneurial events, workshops, and conferences",
                      "Manage logistics, scheduling, and resource allocation",
                      "Coordinate with speakers, judges, and external participants",
                      "Ensure smooth execution of E-Cell's flagship events",
                      "Develop innovative event concepts that engage and educate"
                    ].map((item, index) => (
                      <li key={index} className="flex items-start space-x-3 group">
                        <CheckCircle2 className="w-6 h-6 text-ecell-blue flex-shrink-0 mt-1 group-hover:scale-110 transition-transform" />
                        <p className="text-gray-700 text-lg">{item}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
              
            {/* Why Join Section */}
            <div className="mb-24">
              <h2 className="text-4xl font-bold mb-16 text-center">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600">
                  WHY JOIN THIS VERTICAL?
                </span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {[
                  {
                    title: "Project Management Skills",
                    description: "Develop your ability to plan, coordinate, and execute complex projects with multiple stakeholders."
                  },
                  {
                    title: "Leadership Experience",
                    description: "Lead teams and take ownership of important initiatives that impact the entire entrepreneurial ecosystem."
                  },
                  {
                    title: "Problem-Solving",
                    description: "Develop quick thinking and adaptability when managing live events and unexpected challenges."
                  },
                  {
                    title: "Industry Exposure",
                    description: "Interact directly with speakers, judges, and industry professionals during event execution."
                  }
                ].map((item, index) => (
                  <div 
                    key={index}
                    className="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow duration-300 border border-gray-100"
                  >
                    <h3 className="font-bold text-2xl mb-4 text-gray-800">{item.title}</h3>
                    <p className="text-gray-600 leading-relaxed">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
            
            {/* CTA Section */}
            <div className="text-center space-x-6">
              <Button 
                onClick={() => navigate('/about')} 
                variant="outline"
                className="text-lg px-8 py-6 rounded-lg border-2 hover:bg-gray-50"
              >
                Back to All Verticals
              </Button>
              <Button 
                onClick={() => navigate('/contact')} 
                className="text-lg px-8 py-6 rounded-lg bg-ecell-blue hover:bg-blue-700 text-white inline-flex items-center group"
              >
                Join This Vertical
                <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Events;
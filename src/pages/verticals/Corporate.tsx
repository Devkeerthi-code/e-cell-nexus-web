
import React from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Handshake } from 'lucide-react';

const Corporate = () => {
  const navigate = useNavigate();
  
  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-indigo-700 to-blue-700 text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-block p-3 rounded-full bg-white/10 mb-6">
              <Handshake className="h-12 w-12" />
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">Corporate Partnerships</h1>
            <div className="w-20 h-1 bg-white mx-auto mb-8"></div>
            <p className="text-xl opacity-90">Building bridges between industry and innovation</p>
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
                    src="https://images.unsplash.com/photo-1605810230434-7631ac76ec81" 
                    alt="Corporate Partnership Team" 
                    className="rounded-lg shadow-md w-full h-64 object-cover mb-6"
                  />
                </div>
                <div>
                  <ul className="space-y-4">
                    <li className="flex items-start">
                      <span className="text-blue-600 mr-3">•</span>
                      <p>Establish and maintain relationships with companies and industry partners</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-600 mr-3">•</span>
                      <p>Secure sponsorships and funding for E-Cell events and initiatives</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-600 mr-3">•</span>
                      <p>Negotiate partnerships that benefit both students and corporate entities</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-600 mr-3">•</span>
                      <p>Create opportunities for industry mentorship and guidance</p>
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-600 mr-3">•</span>
                      <p>Facilitate internship and job opportunities through corporate connections</p>
                    </li>
                  </ul>
                </div>
              </div>
              
              <div className="mb-16">
                <h2 className="text-3xl font-bold mb-8 text-center">WHY JOIN THIS VERTICAL?</h2>
                <div className="bg-blue-50 p-8 rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-blue-700">Build Business Acumen</h3>
                      <p>Develop negotiation skills, strategic thinking, and professional communication abilities.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-blue-700">Industry Connections</h3>
                      <p>Create a powerful network with professionals across various industries and sectors.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-blue-700">Career Opportunities</h3>
                      <p>Gain direct access to internship and job opportunities through corporate relationships.</p>
                    </div>
                    <div className="bg-white p-6 rounded shadow-sm">
                      <h3 className="font-bold text-xl mb-3 text-blue-700">Real-world Experience</h3>
                      <p>Work on actual sponsorship deals and partnership agreements before entering the workforce.</p>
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
                className="bg-blue-600 hover:bg-blue-700"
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

export default Corporate;

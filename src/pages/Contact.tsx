
import React from 'react';
import { Instagram, Linkedin, Mail, Phone, MapPin, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Contact = () => {
  return <div className="pt-20">
      {/* Hero Section */}
      <section className="gradient-bg text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">CONTACT US</h1>
            <p className="text-xl text-gray-300 font-poppins">
              Get in touch with the E-Cell team
            </p>
          </div>
        </div>
      </section>

      {/* Contact Info */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="flex flex-col lg:flex-row gap-10 max-w-6xl mx-auto">
            {/* Contact Info */}
            <div className="lg:w-1/2">
              <h2 className="text-3xl font-bold mb-8">Let's Connect</h2>
              <p className="text-gray-700 mb-10 font-poppins">
                Have questions or want to collaborate? Reach out to us through any of the channels below or fill out our Google Form.
              </p>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="bg-ecell-blue/10 p-3 rounded-full">
                    <Mail size={24} className="text-ecell-blue" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">Email</h3>
                    <a href="mailto:ecell@example.com" className="text-gray-700 hover:text-ecell-blue transition">
                      ecell@example.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-ecell-blue/10 p-3 rounded-full">
                    <Phone size={24} className="text-ecell-blue" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">Phone</h3>
                    <a href="tel:+1234567890" className="text-gray-700 hover:text-ecell-blue transition">
                      +1 (234) 567-890
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-ecell-blue/10 p-3 rounded-full">
                    <MapPin size={24} className="text-ecell-blue" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">Location</h3>
                    <p className="text-gray-700">
                      E-Cell Office, Campus Center<br />
                      University Campus<br />
                      City, State, Country
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-12">
                <h3 className="font-semibold text-lg mb-4">Follow us</h3>
                <div className="flex gap-4">
                  <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="bg-ecell-blue/10 hover:bg-ecell-blue hover:text-white p-3 rounded-full transition">
                    <Instagram size={24} />
                  </a>
                  <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="bg-ecell-blue/10 hover:bg-ecell-blue hover:text-white p-3 rounded-full transition">
                    <Linkedin size={24} />
                  </a>
                </div>
              </div>
            </div>

            {/* Google Form section */}
            <div className="lg:w-1/2 bg-white p-8 rounded-xl shadow-md flex flex-col justify-center items-center">
              <h2 className="text-2xl font-bold mb-6">Reach Out To Us</h2>
              <p className="text-gray-700 mb-8 text-center">
                Fill out our Google Form to send us your message. We'll get back to you as soon as possible!
              </p>
              <a 
                href="https://forms.google.com/your-google-form-url" 
                target="_blank" 
                rel="noopener noreferrer"
                className="no-underline"
              >
                <Button className="bg-ecell-blue hover:bg-blue-700 text-white px-8 py-6 rounded-md transition duration-300 flex items-center justify-center text-lg">
                  Go to Contact Form <ExternalLink size={16} className="ml-2" />
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>;
};
export default Contact;

import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import { Mail, Phone, MapPin, User, MessageSquare, Send, Facebook, Instagram } from 'lucide-react';

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const API_URL = process.env.REACT_APP_BACKEND_URL;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await axios.post(`${API_URL}/api/contact`, formData);
      toast.success('Message sent successfully! We\'ll get back to you soon.');
      setFormData({ name: '', email: '', phone: '', message: '' });
    } catch (error) {
      console.error('Contact form error:', error);
      toast.error('Failed to send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50" data-testid="contact-page">
      <Navigation />

      {/* Hero Section */}
      <section className="relative h-64 sm:h-96 mt-16 sm:mt-20">
        <img
          src="https://images.trvl-media.com/lodging/19000000/18120000/18116800/18116723/f788e9cf.jpg?impolicy=resizecrop&rw=1600&ra=fit"
          alt="Contact Us"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-black/20" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-white px-4">
            <p className="text-[10px] sm:text-xs uppercase tracking-[0.2em] font-semibold text-amber-400 mb-3 sm:mb-4">GET IN TOUCH</p>
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-light tracking-tighter" data-testid="contact-title">
              Contact Us
            </h1>
          </div>
        </div>
      </section>

      <div className="py-12 sm:py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Contact Form */}
            <div>
              <h2 className="text-2xl sm:text-3xl font-light tracking-tight text-slate-900 mb-2">Send Us a Message</h2>
              <p className="text-slate-600 mb-8">Have questions? We&apos;d love to hear from you.</p>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="form-label">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="form-input pl-12"
                      placeholder="John Doe"
                      required
                      data-testid="contact-name-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="form-input pl-12"
                      placeholder="your.email@example.com"
                      required
                      data-testid="contact-email-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="form-input pl-12"
                      placeholder="+63 912 345 6789"
                      required
                      data-testid="contact-phone-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label">Message</label>
                  <div className="relative">
                    <MessageSquare className="absolute left-4 top-4 text-slate-400" size={20} />
                    <textarea
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="form-input pl-12 min-h-[150px]"
                      placeholder="How can we help you?"
                      required
                      data-testid="contact-message-input"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full btn-accent text-base sm:text-lg py-3.5 sm:py-4"
                  data-testid="contact-submit-btn"
                >
                  {submitting ? (
                    <div className="spinner w-6 h-6 border-2"></div>
                  ) : (
                    <>
                      <Send size={20} />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Contact Information & Map */}
            <div className="space-y-8">
              <div>
                <h2 className="text-3xl font-light tracking-tight text-slate-900 mb-2">Visit Us</h2>
                <p className="text-slate-600 mb-8">We&apos;re located in beautiful Candelaria, Zambales</p>

                <div className="space-y-6">
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <MapPin className="text-blue-600" size={20} />
                    </div>
                    <div>
                      <h3 className="font-medium text-slate-900 mb-1">Address</h3>
                      <p className="text-slate-600">
                        Purok 7, Sinabacan<br />
                        Candelaria, 2212 Zambales, Philippines
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Phone className="text-amber-600" size={20} />
                    </div>
                    <div>
                      <h3 className="font-medium text-slate-900 mb-1">Phone</h3>
                      <a
                        href="tel:+639773061095"
                        className="text-blue-600 hover:text-blue-700"
                        data-testid="contact-phone-link"
                      >
                        +63 977 306 1095
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Mail className="text-green-600" size={20} />
                    </div>
                    <div>
                      <h3 className="font-medium text-slate-900 mb-1">Email</h3>
                      <a
                        href="mailto:info@potipotgateway.com"
                        className="text-blue-600 hover:text-blue-700"
                        data-testid="contact-email-link"
                      >
                        info@potipotgateway.com
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Google Maps Embed */}
              <div className="card overflow-hidden" data-testid="contact-map">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d30849.844783738087!2d119.91827!3d15.78!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3393e5e5e5e5e5e5%3A0x5e5e5e5e5e5e5e5e!2sCandelaria%2C%20Zambales!5e0!3m2!1sen!2sph!4v1234567890"
                  width="100%"
                  height="400"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Potipot Gateway Resort Location"
                />
              </div>

              <div className="bg-blue-50 rounded-2xl p-6">
                <h3 className="font-medium text-slate-900 mb-2">Office Hours</h3>
                <p className="text-slate-600">Monday - Sunday</p>
                <p className="text-slate-600">8:00 AM - 8:00 PM</p>
              </div>

              {/* Follow / Connect */}
              <div className="rounded-2xl p-6 border border-slate-200 bg-white" data-testid="contact-socials">
                <h3 className="font-medium text-slate-900 mb-1">Connect with us</h3>
                <p className="text-sm text-slate-600 mb-4">
                  Follow along for BTS, guest videos, and last-minute openings.
                </p>
                <div className="flex flex-wrap gap-3">
                  <a
                    href="https://www.tiktok.com/@potipotgatewayresort?lang=en"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-900 text-white px-4 py-2 text-sm font-medium hover:bg-slate-800 transition-colors"
                    aria-label="TikTok"
                    data-testid="contact-tiktok"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43V8.42a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.84-.19Z" />
                    </svg>
                    <span>TikTok</span>
                  </a>
                  <a
                    href="https://www.facebook.com/Potipotgatewayresort"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white text-slate-800 px-4 py-2 text-sm font-medium hover:bg-blue-50 hover:border-blue-300 transition-colors"
                    aria-label="Facebook"
                    data-testid="contact-facebook"
                  >
                    <Facebook size={16} className="text-blue-600" />
                    <span>Facebook</span>
                  </a>
                  <a
                    href="https://www.instagram.com/potipotgateway/?hl=en"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white text-slate-800 px-4 py-2 text-sm font-medium hover:bg-pink-50 hover:border-pink-300 transition-colors"
                    aria-label="Instagram"
                    data-testid="contact-instagram"
                  >
                    <Instagram size={16} className="text-pink-600" />
                    <span>Instagram</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default ContactPage;

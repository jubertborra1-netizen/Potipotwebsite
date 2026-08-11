import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import { Calendar, MapPin, Users, Clock, CheckCircle, XCircle, Loader } from 'lucide-react';
import { toast } from 'sonner';

const DashboardPage = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const API_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const { data } = await axios.get(`${API_URL}/api/bookings`, {
          withCredentials: true,
        });
        setBookings(data);
      } catch (error) {
        console.error('Failed to fetch bookings:', error);
        toast.error('Failed to load bookings');
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [API_URL]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle className="text-green-500" size={20} />;
      case 'pending':
        return <Clock className="text-amber-500" size={20} />;
      case 'cancelled':
        return <XCircle className="text-red-500" size={20} />;
      default:
        return <Loader className="text-slate-500" size={20} />;
    }
  };

  const upcomingBookings = bookings.filter(
    (b) => new Date(b.check_in) >= new Date() && b.booking_status !== 'cancelled'
  );
  const pastBookings = bookings.filter(
    (b) => new Date(b.check_in) < new Date() || b.booking_status === 'cancelled'
  );

  return (
    <div className="min-h-screen bg-slate-50" data-testid="dashboard-page">
      <Navigation />

      <div className="pt-32 pb-24 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Welcome Section */}
          <div className="mb-12">
            <h1 className="text-4xl font-light tracking-tight text-slate-900 mb-2" data-testid="dashboard-welcome">
              Welcome back, {user?.name}!
            </h1>
            <p className="text-slate-600">Manage your bookings and reservations</p>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="spinner"></div>
            </div>
          ) : (
            <div className="space-y-12">
              {/* Upcoming Bookings */}
              <section>
                <h2 className="text-2xl font-normal text-slate-900 mb-6" data-testid="upcoming-bookings-title">
                  Upcoming Reservations
                </h2>
                {upcomingBookings.length === 0 ? (
                  <div className="card p-12 text-center" data-testid="no-upcoming-bookings">
                    <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600 mb-6">No upcoming reservations</p>
                    <Link to="/rooms" className="btn-accent" data-testid="dashboard-browse-rooms">
                      Browse Rooms
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {upcomingBookings.map((booking, index) => (
                      <div key={booking.booking_id} className="card overflow-hidden" data-testid={`upcoming-booking-${index}`}>
                        <div className="p-6">
                          <div className="flex items-center justify-between mb-4">
                            <span className="text-xs font-semibold text-amber-600 uppercase tracking-wide">
                              Ref: {booking.reference_code}
                            </span>
                            {getStatusIcon(booking.booking_status)}
                          </div>

                          <h3 className="text-lg font-medium text-slate-900 mb-4">Room Booking</h3>

                          <div className="space-y-3 text-sm">
                            <div className="flex items-center space-x-3 text-slate-600">
                              <Calendar size={16} />
                              <span>
                                {new Date(booking.check_in).toLocaleDateString()} -{' '}
                                {new Date(booking.check_out).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex items-center space-x-3 text-slate-600">
                              <Users size={16} />
                              <span>{booking.guests} Guests</span>
                            </div>
                            <div className="flex items-center space-x-3 text-slate-600">
                              <MapPin size={16} />
                              <span>{booking.guest_name}</span>
                            </div>
                          </div>

                          <div className="mt-6 pt-6 border-t border-slate-200">
                            <div className="flex justify-between items-center">
                              <span className="text-slate-600">Total</span>
                              <span className="text-xl font-semibold text-slate-900">
                                ₱{booking.total_amount.toLocaleString()}
                              </span>
                            </div>
                            <div className="mt-2">
                              <span
                                className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                                  booking.payment_status === 'paid'
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-amber-100 text-amber-700'
                                }`}
                              >
                                {booking.payment_status === 'paid' ? 'Paid' : 'Pending Payment'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Past Bookings */}
              {pastBookings.length > 0 && (
                <section>
                  <h2 className="text-2xl font-normal text-slate-900 mb-6" data-testid="past-bookings-title">
                    Past Reservations
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {pastBookings.map((booking, index) => (
                      <div key={booking.booking_id} className="card overflow-hidden opacity-75" data-testid={`past-booking-${index}`}>
                        <div className="p-6">
                          <div className="flex items-center justify-between mb-4">
                            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                              Ref: {booking.reference_code}
                            </span>
                            {getStatusIcon(booking.booking_status)}
                          </div>

                          <h3 className="text-lg font-medium text-slate-900 mb-4">Room Booking</h3>

                          <div className="space-y-3 text-sm">
                            <div className="flex items-center space-x-3 text-slate-600">
                              <Calendar size={16} />
                              <span>
                                {new Date(booking.check_in).toLocaleDateString()} -{' '}
                                {new Date(booking.check_out).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex items-center space-x-3 text-slate-600">
                              <Users size={16} />
                              <span>{booking.guests} Guests</span>
                            </div>
                          </div>

                          <div className="mt-6 pt-6 border-t border-slate-200">
                            <div className="flex justify-between items-center">
                              <span className="text-slate-600">Total</span>
                              <span className="text-xl font-semibold text-slate-900">
                                ₱{booking.total_amount.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default DashboardPage;

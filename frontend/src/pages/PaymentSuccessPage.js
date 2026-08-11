import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import { CheckCircle, Calendar, Loader } from 'lucide-react';

const PaymentSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const API_URL = process.env.REACT_APP_BACKEND_URL;
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    const checkPaymentStatus = async () => {
      if (!sessionId) {
        setLoading(false);
        return;
      }

      try {
        // Poll for payment confirmation
        let attempts = 0;
        const maxAttempts = 5;
        const pollInterval = 2000;

        const poll = async () => {
          const { data } = await axios.get(`${API_URL}/api/payments/status/${sessionId}`);
          
          if (data.payment_status === 'paid') {
            setLoading(false);
            return true;
          }
          
          if (attempts < maxAttempts) {
            attempts++;
            await new Promise(resolve => setTimeout(resolve, pollInterval));
            return poll();
          }
          
          setLoading(false);
          return false;
        };

        await poll();
      } catch (error) {
        console.error('Payment status check failed:', error);
        setLoading(false);
      }
    };

    checkPaymentStatus();
  }, [sessionId, API_URL]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navigation />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-4" />
            <p className="text-xl text-slate-600">Confirming your payment...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50" data-testid="payment-success-page">
      <Navigation />

      <div className="pt-32 pb-24 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <div className="card p-8 sm:p-12">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-green-600" data-testid="success-icon" />
            </div>

            <h1 className="text-4xl font-light tracking-tight text-slate-900 mb-4" data-testid="success-title">
              Booking Confirmed!
            </h1>

            <p className="text-base sm:text-lg text-slate-600 mb-4">
              Thank you for your reservation. We&apos;ve sent a confirmation email to your inbox.
            </p>

            <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 mb-8 text-sm text-amber-900 text-left" data-testid="success-lead-time-notice">
              <span className="font-bold uppercase tracking-widest text-amber-700 text-xs">What&apos;s next:</span> Our Reservation Specialist will contact you upon receipt of your quotation request to check room availability and assist you with your reservation.
            </div>

            {sessionId && (
              <div className="bg-slate-50 rounded-xl p-6 mb-8 text-left">
                <p className="text-sm text-slate-600 mb-2">Payment Reference</p>
                <p className="text-sm sm:text-base font-mono text-slate-900 break-all">{sessionId}</p>
              </div>
            )}

            <div className="space-y-3">
              <Link
                to="/dashboard"
                className="btn-primary w-full"
                data-testid="view-bookings-btn"
              >
                <Calendar size={18} />
                <span>View My Bookings</span>
              </Link>
              <Link
                to="/rooms"
                className="btn-outline w-full"
                data-testid="book-another-btn"
              >
                Book another stay
              </Link>
              <Link
                to="/"
                className="block text-blue-600 hover:text-blue-700 font-medium pt-2"
                data-testid="back-home-link"
              >
                Back to Home
              </Link>
            </div>
          </div>

          <div className="mt-12 text-center text-slate-600">
            <p className="mb-2">Need help? Contact us:</p>
            <a href="tel:+639773061095" className="text-blue-600 hover:text-blue-700 font-medium">
              +63 977 306 1095
            </a>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default PaymentSuccessPage;

import React from 'react';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import { XCircle, ArrowLeft, Calendar } from 'lucide-react';

const PaymentCancelPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-amber-50" data-testid="payment-cancel-page">
      <Navigation />

      <div className="pt-32 pb-24 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <div className="card p-8 sm:p-12">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-12 h-12 text-red-600" data-testid="cancel-icon" />
            </div>

            <h1 className="text-3xl sm:text-4xl font-light tracking-tight text-slate-900 mb-4" data-testid="cancel-title">
              Booking Cancelled
            </h1>

            <p className="text-base sm:text-lg text-slate-600 mb-8">
              Your booking was not completed. No charges were made to your account.
            </p>

            <div className="bg-amber-50 rounded-xl p-5 sm:p-6 mb-8">
              <p className="text-sm text-amber-800">
                If you experienced any issues during checkout, please contact our support team.
              </p>
            </div>

            <div className="space-y-3">
              <Link
                to="/rooms"
                className="btn-accent w-full"
                data-testid="try-again-btn"
              >
                <Calendar size={18} />
                <span>Try Again</span>
              </Link>
              <Link
                to="/"
                className="btn-outline w-full"
                data-testid="back-home-link"
              >
                <ArrowLeft size={18} />
                <span>Back to Home</span>
              </Link>
            </div>
          </div>

          <div className="mt-10 sm:mt-12 text-center text-slate-600">
            <p className="mb-2">Need assistance? We&apos;re here to help:</p>
            <div className="space-y-1">
              <p>
                <a href="tel:+639773061095" className="text-blue-600 hover:text-blue-700 font-medium">
                  +63 977 306 1095
                </a>
              </p>
              <p>
                <a href="mailto:info@potipotgateway.com" className="text-blue-600 hover:text-blue-700 font-medium">
                  info@potipotgateway.com
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default PaymentCancelPage;

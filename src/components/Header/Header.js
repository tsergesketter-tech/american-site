import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useMember } from '../../context/MemberContext';

const NAV_ITEMS = [
  { label: 'Plan travel' },
  { label: 'Travel information' },
  { label: 'AAdvantage®', to: '/aadvantage' },
  { label: 'Promotions', to: '/promotions' },
];

const Header = () => {
  const [showHolidayBanner, setShowHolidayBanner] = useState(true);
  const [showDisclaimer, setShowDisclaimer] = useState(true);
  const { member } = useMember();

  return (
    <header>
      {/* Salesforce Demo Disclaimer */}
      {showDisclaimer && (
        <div className="bg-aa-blue text-white border-b border-blue-800">
          <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <p className="text-sm truncate">
                <span className="font-semibold">Salesforce Marketing Cloud Demo Site</span>
                <span className="hidden lg:inline"> · Not the official American Airlines website.</span>
              </p>
            </div>
            <div className="flex items-center gap-5 text-sm ml-auto pl-4 whitespace-nowrap">
              <Link to="/irop-demo" className="text-white/80 hover:text-white">IROP demo</Link>
              <a href="/admin" className="text-white/80 hover:text-white">Admin</a>
            </div>
            <button
              onClick={() => setShowDisclaimer(false)}
              className="text-white/80 hover:text-white ml-5"
              aria-label="Close disclaimer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Holiday Travel Banner */}
      {showHolidayBanner && (
        <div className="bg-aa-light-gray border-b border-gray-300">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-start justify-between">
            <div className="flex items-start gap-3">
              <svg className="w-6 h-6 text-aa-light-blue flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">Holiday travel</h3>
                <p className="text-sm text-gray-700 mb-2">
                  Arrive at the airport early to allow plenty of time to check in (with or without bags) and clear security before your scheduled departure.
                </p>
                <div className="flex flex-col gap-1">
                  <a href="#" className="text-sm text-aa-light-blue hover:underline flex items-center gap-1">
                    When to arrive at the airport
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                  <a href="#" className="text-sm text-aa-light-blue hover:underline flex items-center gap-1">
                    Download the American app and manage your travel on the go
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowHolidayBanner(false)}
              className="text-gray-500 hover:text-gray-700 ml-4"
              aria-label="Close banner"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Main Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between gap-6 h-[72px]">
            <div className="flex items-center gap-10 min-w-0">
              <Link to="/" className="flex items-center gap-3 flex-shrink-0">
                <img
                  src="/logos/logo-american-short-header.png"
                  alt="American Airlines"
                  className="h-9"
                />
                <img
                  src="/logos/Oneworld_logo.svg.png"
                  alt="oneworld alliance"
                  className="h-7 hidden lg:block"
                />
              </Link>

              <nav className="hidden md:flex items-center gap-7 whitespace-nowrap">
                {NAV_ITEMS.map((item) =>
                  item.to ? (
                    <NavLink
                      key={item.label}
                      to={item.to}
                      className={({ isActive }) =>
                        `relative py-6 font-medium transition-colors ${
                          isActive ? 'text-aa-blue' : 'text-gray-700 hover:text-aa-light-blue'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {item.label}
                          {isActive && <span className="absolute left-0 right-0 bottom-0 h-[3px] bg-aa-red rounded-t" />}
                        </>
                      )}
                    </NavLink>
                  ) : (
                    <a key={item.label} href="#" className="py-6 text-gray-700 hover:text-aa-light-blue font-medium">
                      {item.label}
                    </a>
                  )
                )}
              </nav>
            </div>

            <div className="flex items-center gap-3 flex-shrink-0">
              <button
                className="hidden md:flex w-10 h-10 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 hover:text-aa-blue transition"
                aria-label="Search AA.com"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
              <Link
                to="/aadvantage"
                className="whitespace-nowrap inline-flex items-center gap-2 border-2 border-aa-light-blue text-aa-light-blue font-semibold px-4 py-1.5 rounded hover:bg-[#eef6fc] transition"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18c1.3-2 3.2-3 5.5-3s4.2 1 5.5 3" />
                </svg>
                {member.firstName}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

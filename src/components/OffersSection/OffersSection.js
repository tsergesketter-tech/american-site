import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMember } from '../../context/MemberContext';

const OffersSection = () => {
  const [isPersonalized, setIsPersonalized] = useState(false);
  const { personalized } = useMember();

  // Destination content swapped in after an Austin search. Same card format and voice as
  // the default offers, so it reads as the site's content, not a message to the visitor.
  const austinOffers = [
    {
      id: 'aus-hotels',
      title: 'Austin hotels from $176 a night',
      description: 'Book with AAdvantage Hotels℠ and earn up to 10 miles per dollar, plus Loyalty Points toward status.',
      image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&h=500&fit=crop',
      linkText: 'Find hotels in Austin',
      linkUrl: '#',
    },
    {
      id: 'aus-vacations',
      title: 'Save on an Austin getaway',
      description: 'Bundle your flight and hotel with American Airlines Vacations℠ and earn bonus miles on the package.',
      image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&h=500&fit=crop',
      linkText: 'Explore Austin packages',
      linkUrl: '#',
    },
  ];

  // Fallback offers - displayed until Personalization injects content
  const fallbackOffers = [
    {
      id: 1,
      title: 'Earn up to 90,000 bonus miles',
      description: 'The new Citi® / AAdvantage® Globe™ card is here. Get 60,000 bonus miles after $3,000 spend, plus more.',
      image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=800&h=500&fit=crop',
      linkText: 'Learn more about this card',
      linkUrl: '/credit-cards/aadvantage-citi'
    },
    {
      id: 2,
      title: 'Business travel, elevated',
      description: 'CitiBusiness® / AAdvantage® Platinum Select® card. Earn up to 75,000 bonus miles on business expenses.',
      image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&h=500&fit=crop',
      linkText: 'Explore business card benefits',
      linkUrl: '/credit-cards/business'
    },
    {
      id: 3,
      title: 'Dine your way to more miles',
      description: 'Earn 2,000 AAdvantage® bonus miles after spending $50 by Jan. 7. Terms apply.',
      image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=500&fit=crop',
      linkText: 'Join the AAdvantage Dining℠ program',
      linkUrl: '#'
    }
  ];

  // Check if Personalization has injected content
  useEffect(() => {
    const checkPersonalization = () => {
      const contentZone = document.getElementById('sfdcep-offers-zone');
      if (contentZone && contentZone.querySelector('.sfdcep-destinations')) {
        setIsPersonalized(true);
      }
    };

    // Check immediately and observe for changes
    checkPersonalization();

    const observer = new MutationObserver(checkPersonalization);
    const targetNode = document.getElementById('sfdcep-offers-zone');
    if (targetNode) {
      observer.observe(targetNode, { childList: true, subtree: true });
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section className="bg-gray-50 py-16 offers-section" data-content-zone="offers">
      {/* Salesforce Personalization Content Zone - content injected here */}
      <div id="sfdcep-offers-zone" className="sfdcep-content-zone">
        {/* Personalization will replace this div's contents */}
      </div>

      {/* Fallback content - hidden when personalization is active */}
      {!isPersonalized && (
        <div className="max-w-7xl mx-auto px-4 fallback-offers">
          {/* Section Header */}
          <h2 className="text-3xl md:text-4xl font-light text-aa-blue mb-8">
            Today's offers
          </h2>

          {/* Offers Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(personalized ? [...austinOffers, fallbackOffers[0]] : fallbackOffers).map((offer) => (
              <div
                key={offer.id}
                className="bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow"
              >
                {/* Offer Image */}
                <div className="h-56 overflow-hidden">
                  <img
                    src={offer.image}
                    alt={offer.title}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>

                {/* Offer Content */}
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">
                    {offer.title}
                  </h3>
                  <p className="text-gray-600 mb-4 leading-relaxed">
                    {offer.description}
                  </p>
                  {offer.linkUrl.startsWith('/') ? (
                    <Link
                      to={offer.linkUrl}
                      className="text-aa-light-blue hover:underline font-medium flex items-center gap-1"
                    >
                      {offer.linkText}
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </Link>
                  ) : (
                    <a
                      href={offer.linkUrl}
                      className="text-aa-light-blue hover:underline font-medium flex items-center gap-1"
                    >
                      {offer.linkText}
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default OffersSection;

import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import ViralSocialProof from '../components/ViralSocialProof';
import { MapPin, Heart, Compass, ArrowRight, Waves, Trees, Utensils, Sparkles, Bed, Bird } from 'lucide-react';

const AboutPage = () => {
  return (
    <div className="min-h-screen bg-slate-50" data-testid="about-page">
      <Navigation />

      {/* ============ ABOUT HERO ============ */}
      <section className="pt-28 sm:pt-32 pb-10 sm:pb-14 px-4 bg-white" data-testid="about-hero">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="text-xs uppercase tracking-[0.25em] font-semibold text-amber-600 mb-3">
              About Potipot Gateway
            </p>
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-light tracking-tighter leading-[1.05] text-slate-900 max-w-4xl"
              data-testid="about-title"
            >
              The little Zambales resort that the internet keeps{' '}
              <span className="font-semibold text-amber-600">falling in love with.</span>
            </h1>
            <div className="mt-6 max-w-3xl space-y-4 text-base sm:text-lg text-slate-600 leading-relaxed">
              <p>
                A 42-room beachfront resort where companies come to build teams, families come to
                reconnect, and barkadas come to make memories.
              </p>
              <p>
                We host team building events, corporate retreats, seminars, company outings, and
                overnight stays, all in one beachfront destination.
              </p>
              <p>
                And millions of people have watched us bring these experiences to life on TikTok.
              </p>
              <p className="text-slate-800 font-medium">Come for the beach.</p>
              <p className="text-slate-800 font-medium">Stay for the experience.</p>
              <p className="text-slate-800 font-medium">Leave with a story worth telling.</p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} className="text-amber-500" />
                Purok 7, Sinabacan, Candelaria, Zambales
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Heart size={14} className="text-rose-500" />
                Family-run since day one
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Compass size={14} className="text-blue-500" />
                Gateway to Potipot Island
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============ WELCOME / OUR STORY ============ */}
      <section className="py-16 sm:py-24 px-4 bg-white" data-testid="about-story">
        <div className="max-w-4xl mx-auto">
          {/* Intro */}
          <div className="mb-14 sm:mb-20">
            <p className="text-xs uppercase tracking-[0.28em] font-semibold text-amber-600 mb-4">
              Welcome
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-light tracking-tight text-slate-900 leading-[1.1]">
              A serene beachfront sanctuary in{' '}
              <em className="italic font-fraunces text-amber-600 font-normal">
                Purok 7, Sinabacan, Candelaria, Zambales.
              </em>
            </h2>
          </div>

          {/* Our Story */}
          <article className="mb-14 sm:mb-20" data-testid="about-our-story">
            <p className="text-xs uppercase tracking-[0.28em] font-semibold text-amber-600 mb-3">
              Our Story
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-light tracking-tight text-slate-900 mb-5">
              From private retirement home to public paradise.
            </h3>
            <div className="space-y-5 text-base sm:text-lg leading-relaxed text-slate-700 max-w-3xl">
              <p>
                What is now a vibrant seaside getaway began as something much more intimate. Our
                property originally started off as a private retirement home for the elderly and
                our immediate family.
              </p>
              <p>
                However, it quickly showed itself as a beauty incomparable to the other properties
                around. Recognizing its unique charm and tranquil atmosphere, we opened our doors
                to the public — commercializing the resort in <strong className="font-semibold text-slate-900">2009</strong>.
                With grace and God&apos;s blessings, it has bloomed into the idyllic paradise it is
                today.
              </p>
            </div>
          </article>

          {/* Your Gateway to Relaxation */}
          <article className="mb-14 sm:mb-20" data-testid="about-gateway">
            <p className="text-xs uppercase tracking-[0.28em] font-semibold text-amber-600 mb-3">
              Your Gateway to Relaxation
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-light tracking-tight text-slate-900 mb-5">
              Two hours from Subic. Four from Manila.
            </h3>
            <p className="text-base sm:text-lg leading-relaxed text-slate-700 max-w-3xl">
              Located just a 2-hour drive from Subic and a scenic 4-hour drive from Manila (via
              NLEX and SCTEX), Potipot Gateway Resort is the perfect escape from the hustle and
              bustle of city life. Here, you wake up to fresh air, lush green surroundings, and a
              soothing sea breeze that kisses your cheeks.
            </p>

            {/* Distance cards */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: 'From Subic', value: '2 hrs' },
                { label: 'From Manila', value: '4 hrs' },
                { label: 'To Potipot Island', value: '5-min boat ride' },
              ].map((d) => (
                <div
                  key={d.label}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                  data-testid={`about-distance-${d.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <p className="text-[11px] uppercase tracking-widest font-semibold text-slate-500">
                    {d.label}
                  </p>
                  <p className="mt-1.5 font-display text-2xl font-normal text-slate-900">
                    {d.value}
                  </p>
                </div>
              ))}
            </div>
          </article>

          {/* Photo strip — Life at the Resort */}
          <div className="mb-14 sm:mb-20" data-testid="about-photo-strip">
            <p className="text-xs uppercase tracking-[0.28em] font-semibold text-amber-600 mb-3">
              Life at the Resort
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-light tracking-tight text-slate-900 mb-6">
              Golden hours, hoop games, and slow afternoons.
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {[
                {
                  src: `${(process.env.REACT_APP_BACKEND_URL || '').replace(/\/$/, '')}/api/static/about/riverside-cottage.jpg`,
                  alt: 'Red-roof riverside cottage nestled among coconut palms and lush greenery over the river',
                  caption: 'Riverside cottage over the water',
                  testid: 'about-photo-riverside',
                  ratio: 'aspect-[3/4]',
                },
                {
                  src: 'https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/fd46bjs0_image.webp',
                  alt: 'Sunset over Potipot Gateway beach with volleyball net',
                  caption: 'Sunset volleyball on the sand',
                  testid: 'about-photo-sunset',
                  ratio: 'aspect-[3/4]',
                },
                {
                  src: 'https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/ypssjfld_image.webp',
                  alt: 'On-site basketball court framed by tropical gardens',
                  caption: 'Full basketball court on-site',
                  testid: 'about-photo-basketball',
                  ratio: 'aspect-[3/4]',
                },
                {
                  src: 'https://customer-assets-7cd3h4nn.emergentagent.net/job_tropical-booking-1/artifacts/5svfg70i_image.webp',
                  alt: 'Woven hammocks strung between shaded coastal trees',
                  caption: 'Hammock groves under the trees',
                  testid: 'about-photo-hammocks',
                  ratio: 'aspect-[3/4]',
                },
              ].map((p) => (
                <figure
                  key={p.testid}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm hover:shadow-lg transition-shadow"
                  data-testid={p.testid}
                >
                  <div className={`w-full ${p.ratio} overflow-hidden`}>
                    <img
                      src={p.src}
                      alt={p.alt}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-4 pt-10">
                    <p className="text-white text-sm sm:text-[15px] font-medium tracking-tight leading-snug">
                      {p.caption}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          {/* Amenities & Experiences */}
          <article data-testid="about-amenities">
            <p className="text-xs uppercase tracking-[0.28em] font-semibold text-amber-600 mb-3">
              Amenities &amp; Experiences
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-light tracking-tight text-slate-900 mb-4">
              A slice of paradise for everyone.
            </h3>
            <p className="text-base sm:text-lg leading-relaxed text-slate-700 max-w-3xl mb-10">
              Whether you are seeking relaxation, family bonding, or a bit of adventure — the
              resort has something curated for every kind of traveller.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6" data-testid="about-amenity-grid">
              {[
                {
                  icon: Waves,
                  title: 'Beach Activities',
                  body: 'Step straight out of your room and onto the sand. Enjoy a friendly game of beach volleyball, or dive in for an unforgettable snorkeling experience. A short 5-minute boat ride takes you to the famous white sands of nearby Potipot Island.',
                  testid: 'amenity-beach',
                },
                {
                  icon: Sparkles,
                  title: 'Pools & Recreation',
                  body: 'An outdoor adult pool, a shallow children\u2019s pool, and a water slide. Indoors, enjoy karaoke, billiards, table tennis, darts, and board games.',
                  testid: 'amenity-pools',
                },
                {
                  icon: Utensils,
                  title: 'Dining',
                  body: 'Satisfy your cravings at our in-house dining venue, Savors Restaurant — a delicious mix of Italian, American, and local Filipino cuisines.',
                  testid: 'amenity-dining',
                  href: '/menu',
                  cta: 'See here for menu',
                },
                {
                  icon: Trees,
                  title: 'Nature at its Finest',
                  body: 'Stroll through expansive, tree-lined grounds. Discover birds roaming freely — peacocks, turkeys, and chickens — or visit our greenhouse and organic fruit-and-vegetable garden.',
                  testid: 'amenity-nature',
                },
                {
                  icon: Bed,
                  title: 'Comfort & Convenience',
                  body: 'Cozy standard rooms to spacious riverside and loghouse villas suited for large families. Free Wi-Fi, spa and massage services, and a warm, pet-friendly environment.',
                  testid: 'amenity-comfort',
                },
                {
                  icon: Bird,
                  title: 'Peaceful Wildlife',
                  body: 'Meet our resident peacocks, turkeys and free-ranging chickens as you wander the grounds — a small, gentle reminder that you\u2019ve traded traffic for tranquillity.',
                  testid: 'amenity-wildlife',
                },
              ].map(({ icon: Icon, title, body, testid }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 hover:border-amber-200 hover:shadow-sm transition-all"
                  data-testid={testid}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-amber-50 grid place-items-center text-amber-600 flex-shrink-0">
                      <Icon size={20} />
                    </div>
                    <div>
                      <h4 className="font-display text-xl font-normal text-slate-900 mb-2">
                        {title}
                      </h4>
                      <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                        {body}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>

      {/* ============ VIRAL SOCIAL PROOF ============ */}
      <section className="pt-8 sm:pt-12 pb-16 sm:pb-24 px-4">
        <div className="max-w-6xl mx-auto">
          <ViralSocialProof />

          {/* CTA back to home */}
          <div className="mt-4 sm:mt-6 rounded-3xl bg-gradient-to-br from-blue-50 to-amber-50 border border-amber-100 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold text-amber-600 mb-1">
                Ready to visit?
              </p>
              <p className="text-lg sm:text-xl font-light text-slate-900">
                Bring your team.{' '}
                <span className="font-semibold">Starting at ₱2,200 / head.</span>
              </p>
            </div>
            <Link
              to="/"
              className="btn-accent inline-flex items-center gap-2 py-3 px-6"
              data-testid="about-back-cta"
            >
              See Team Building Package
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AboutPage;

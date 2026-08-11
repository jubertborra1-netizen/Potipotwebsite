import React, { useEffect, useRef } from 'react';
import { Flame, Heart, Users2, ExternalLink, TrendingUp, Video } from 'lucide-react';

// Real metrics extracted from @potipotgatewayresort TikTok profile (Feb 2026).
const VIRAL_STATS = {
  handle: '@potipotgatewayresort',
  profileUrl: 'https://www.tiktok.com/@potipotgatewayresort',
  followers: '109.1K',
  totalLikes: '3.6M',
  topPost: { likes: '349K', title: 'POV of a small business owner spending' },
};

// Featured viral videos with real TikTok IDs — live embeds show real-time engagement.
const FEATURED_VIDEOS = [
  { likes: '349K',  title: 'POV of a small business owner spending',           videoId: '7585136747122560274' },
  { likes: '65K',   title: 'From bad vibes to fully booked — how we grew',     videoId: '7573617072685452562' },
  { likes: '46.3K', title: 'We got paid PHP 460,500 — Riverside stay',         videoId: '7337228117582433542' },
  { likes: '36.8K', title: 'Family bonding package for 14 pax',                videoId: '7231406011406404869' },
  { likes: '16.9K', title: '65K booking day — behind the numbers',             videoId: '7197717413176020251' },
  { likes: '6.8K',  title: 'Best 5-day adventure of your life',                videoId: '7205089073613065499' },
];

const StatChip = ({ icon: Icon, value, label, tone = 'amber' }) => (
  <div className="inline-flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full bg-white/10 backdrop-blur border border-white/20">
    <span className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full grid place-items-center bg-${tone}-500/25 text-${tone}-200 flex-shrink-0`}>
      <Icon size={16} />
    </span>
    <span className="text-left">
      <span className="block text-lg sm:text-xl font-bold leading-none text-white">{value}</span>
      <span className="block text-[10px] sm:text-[11px] uppercase tracking-wider text-white/70">{label}</span>
    </span>
  </div>
);

const TikTokEmbed = ({ videoId, title, likes, index }) => (
  <div
    className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 group"
    data-testid={`viral-video-${index}`}
  >
    <blockquote
      className="tiktok-embed"
      cite={`https://www.tiktok.com/@potipotgatewayresort/video/${videoId}`}
      data-video-id={videoId}
      style={{ maxWidth: '605px', minWidth: '325px', margin: 0 }}
    >
      <section>
        <a
          target="_blank"
          rel="noopener noreferrer"
          title="@potipotgatewayresort"
          href="https://www.tiktok.com/@potipotgatewayresort"
        >
          @potipotgatewayresort
        </a>{' '}
        · {title}
      </section>
    </blockquote>

    {/* Overlaid like-count chip — mirrors the extracted metric */}
    <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-1.5 bg-rose-500 text-white px-2.5 py-1 rounded-full text-xs font-bold shadow-lg">
      <Heart size={12} fill="currentColor" />
      {likes}
    </div>
    <div className="pointer-events-none absolute bottom-3 right-3 z-10 flex items-center gap-1 bg-black/70 backdrop-blur text-white/90 px-2 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider">
      TikTok
    </div>
  </div>
);

const ViralSocialProof = () => {
  const scriptLoadedRef = useRef(false);

  useEffect(() => {
    // Load the official TikTok embed script once — it hydrates all <blockquote class="tiktok-embed"> nodes.
    if (scriptLoadedRef.current) return undefined;
    scriptLoadedRef.current = true;
    const existing = document.querySelector('script[src="https://www.tiktok.com/embed.js"]');
    if (!existing) {
      const s = document.createElement('script');
      s.src = 'https://www.tiktok.com/embed.js';
      s.async = true;
      document.body.appendChild(s);
    } else if (window.tiktokEmbed?.lib?.render) {
      // Script already present from a previous mount — force re-scan
      window.tiktokEmbed.lib.render();
    }
    return undefined;
  }, []);

  return (
    <section className="mb-10 sm:mb-14" data-testid="viral-social-proof">
      {/* ============ STATS BANNER (element #1) ============ */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-6 sm:p-8 lg:p-10 mb-8 sm:mb-10" data-testid="viral-stats-banner">
        <div className="absolute -top-8 -right-8 w-56 h-56 rounded-full bg-amber-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-8 w-64 h-64 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />

        <div className="relative">
          <div className="inline-flex items-center gap-2 bg-amber-500 text-white px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-4 shadow-lg">
            <Flame size={12} strokeWidth={3} />
            <span>As Seen on TikTok</span>
          </div>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-light tracking-tight mb-2 leading-[1.05]">
            You&apos;re booking the room{' '}
            <span className="font-semibold text-amber-300">{VIRAL_STATS.totalLikes}+ likes</span>{' '}
            can&apos;t stop talking about.
          </h2>
          <p className="text-sm sm:text-base text-white/70 mb-6 sm:mb-8 max-w-2xl">
            The Beachfront Attic is the star of {VIRAL_STATS.handle}&apos;s viral TikTok content —
            featured across posts averaging six-figure engagement.
          </p>

          <div className="flex flex-wrap gap-2 sm:gap-3">
            <StatChip icon={Users2}   value={VIRAL_STATS.followers}  label="Followers"      tone="amber" />
            <StatChip icon={Heart}    value={VIRAL_STATS.totalLikes} label="Total Likes"    tone="rose"  />
            <StatChip icon={TrendingUp} value={VIRAL_STATS.topPost.likes} label="Top Post Likes" tone="emerald" />
          </div>

          <a
            href={VIRAL_STATS.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 sm:mt-8 inline-flex items-center gap-2 text-sm text-amber-300 hover:text-amber-200 font-medium"
            data-testid="viral-visit-tiktok"
          >
            Visit {VIRAL_STATS.handle} on TikTok
            <ExternalLink size={14} />
          </a>
        </div>
      </div>

      {/* ============ EMBEDDED VIRAL VIDEOS (element #3) ============ */}
      <div className="mb-8 sm:mb-10">
        <div className="flex items-end justify-between gap-4 mb-4 sm:mb-6">
          <div>
            <p className="text-[10px] sm:text-xs uppercase tracking-[0.25em] font-semibold text-amber-600 mb-2 flex items-center gap-1.5">
              <Video size={12} /> Viral Videos
            </p>
            <h3 className="text-xl sm:text-3xl font-light tracking-tight text-slate-900">
              See what the fuss is about
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">Live engagement — refreshes straight from TikTok.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 justify-items-center">
          {FEATURED_VIDEOS.map((v, i) => (
            <TikTokEmbed key={v.videoId} videoId={v.videoId} title={v.title} likes={v.likes} index={i} />
          ))}
        </div>
      </div>

      {/* ============ PROFILE BIO (pulled from @potipotgatewayresort on TikTok) ============ */}
      <div
        className="rounded-3xl bg-white border border-slate-100 shadow-sm p-6 sm:p-8 lg:p-10 grid md:grid-cols-3 gap-6 md:gap-10 items-center"
        data-testid="viral-profile-bio"
      >
        <div className="md:col-span-1 flex md:block items-center gap-4">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-amber-400 to-rose-500 grid place-items-center text-white text-3xl font-bold shadow-lg">
            P
          </div>
          <div className="md:mt-4">
            <p className="text-lg sm:text-xl font-semibold text-slate-900 leading-tight">
              Potipot Gateway Resort
            </p>
            <p className="text-sm text-slate-500">{VIRAL_STATS.handle}</p>
          </div>
        </div>

        <div className="md:col-span-2">
          <p className="text-[10px] uppercase tracking-[0.25em] font-semibold text-amber-600 mb-2">
            About the account
          </p>
          <p className="text-slate-800 leading-relaxed text-base sm:text-lg font-medium">
            Owner-run beachfront resort in Candelaria, Zambales — the tiny paradise a
            two-hour drive from Subic.
          </p>

          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-lg sm:text-xl font-bold text-slate-900">{VIRAL_STATS.followers}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 mt-0.5">Followers</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-lg sm:text-xl font-bold text-slate-900">{VIRAL_STATS.totalLikes}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 mt-0.5">Total Likes</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-lg sm:text-xl font-bold text-slate-900">{FEATURED_VIDEOS.length}+</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 mt-0.5">Featured</p>
            </div>
          </div>

          <a
            href={VIRAL_STATS.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-amber-600 hover:text-amber-700"
            data-testid="viral-profile-cta"
          >
            Follow us on TikTok <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </section>
  );
};

export default ViralSocialProof;

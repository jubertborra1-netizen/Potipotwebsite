import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import { Instagram, Youtube, Facebook, ExternalLink, Music2, Heart, Users, PlayCircle, Eye } from 'lucide-react';

const TIKTOK_HANDLE = 'potipotgatewayresort';
const TIKTOK_PROFILE_URL = `https://www.tiktok.com/@${TIKTOK_HANDLE}`;
const API_URL = process.env.REACT_APP_BACKEND_URL;

const formatCount = (n) => {
  if (n == null) return null;
  const num = Number(n);
  if (Number.isNaN(num)) return null;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
};

const ThatResortGuyPage = () => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const r = await axios.get(`${API_URL}/api/tiktok/videos?limit=20`);
        if (!mounted) return;
        setVideos(Array.isArray(r.data?.videos) ? r.data.videos : []);
        setLastSyncedAt(r.data?.last_synced_at || null);
      } catch (e) {
        if (mounted) setVideos([]);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50" data-testid="that-resort-guy-page">
      <Navigation />

      {/* Hero */}
      <section className="pt-32 pb-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 text-white">
        <div className="max-w-5xl mx-auto text-center">
          <p className="uppercase tracking-[0.3em] text-xs sm:text-sm text-amber-400 font-semibold mb-4" data-testid="trg-eyebrow">
            The Face Behind Potipot Gateway
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight" data-testid="trg-title">
            That Resort Guy
          </h1>
          <p className="text-base sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed" data-testid="trg-tagline">
            Coordinator, storyteller, and resident host — sharing the real, unfiltered life of running a lakeside resort with the world.
          </p>
        </div>
      </section>

      {/* TikTok Profile Card */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-slate-50 to-white" data-testid="trg-tiktok-section">
        <div className="max-w-5xl mx-auto">
          <div className="rounded-3xl bg-white shadow-xl border border-slate-200 overflow-hidden">
            <div className="grid md:grid-cols-[auto_1fr_auto] items-center gap-6 p-6 sm:p-8">
              <div className="flex items-center justify-center">
                <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-gradient-to-tr from-pink-500 via-red-500 to-cyan-400 p-1 shadow-lg" data-testid="trg-tiktok-avatar">
                  <div className="h-full w-full rounded-full bg-white flex items-center justify-center">
                    <Music2 className="h-10 w-10 sm:h-12 sm:w-12 text-slate-900" />
                  </div>
                </div>
              </div>
              <div className="text-center md:text-left">
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-1" data-testid="trg-tiktok-handle">
                  @{TIKTOK_HANDLE}
                </h2>
                <p className="text-slate-600 mb-4">
                  Behind-the-scenes reels, guest highlights, island tour tips & unfiltered resort life.
                </p>
                <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm text-slate-700">
                  <div className="flex items-center gap-2"><Users className="h-4 w-4 text-slate-500" /><span className="font-semibold">Follow</span><span className="text-slate-500">for daily drops</span></div>
                  <div className="flex items-center gap-2"><Heart className="h-4 w-4 text-rose-500" /><span className="font-semibold">Like</span><span className="text-slate-500">your favorites</span></div>
                  <div className="flex items-center gap-2"><PlayCircle className="h-4 w-4 text-cyan-600" /><span className="font-semibold">Watch</span><span className="text-slate-500">the newest content</span></div>
                </div>
              </div>
              <div className="flex flex-col gap-3 md:min-w-[220px]">
                <a href={TIKTOK_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-slate-900 text-white font-semibold hover:bg-slate-700 transition-colors" data-testid="trg-tiktok-follow-btn">
                  <Music2 size={18} /> Follow on TikTok
                </a>
                <a href={TIKTOK_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-slate-300 text-slate-800 font-semibold hover:bg-slate-100 transition-colors" data-testid="trg-tiktok-view-profile-btn">
                  <ExternalLink size={18} /> View Profile
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Latest TikTok Videos Grid */}
      <section className="pb-16 px-4 sm:px-6 lg:px-8" data-testid="trg-tiktok-videos-section">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Latest on TikTok</h2>
              <p className="text-slate-600 mt-1 text-sm">
                Fresh reels straight from @{TIKTOK_HANDLE}
                {lastSyncedAt && (
                  <span className="text-slate-400 ml-2">· Synced {new Date(lastSyncedAt).toLocaleString()}</span>
                )}
              </p>
            </div>
            <a href={TIKTOK_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700 hover:text-slate-900" data-testid="trg-tiktok-see-all">
              See all <ExternalLink size={14} />
            </a>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4" data-testid="trg-tiktok-loading">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="aspect-[9/16] rounded-2xl bg-slate-200 animate-pulse" />
              ))}
            </div>
          ) : videos.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center" data-testid="trg-tiktok-empty">
              <Music2 className="h-10 w-10 text-slate-400 mx-auto mb-3" />
              <p className="text-slate-700 font-semibold mb-2">New reels loading soon</p>
              <p className="text-slate-500 max-w-md mx-auto mb-6 text-sm">
                We're syncing the latest videos from @{TIKTOK_HANDLE}. In the meantime, catch every new drop directly on TikTok.
              </p>
              <a href={TIKTOK_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-900 text-white font-semibold hover:bg-slate-700 transition-colors" data-testid="trg-tiktok-empty-cta">
                <Music2 size={18} /> Watch on TikTok
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4" data-testid="trg-tiktok-grid">
              {videos.map((v) => {
                const caption = v.title || v.video_description || 'TikTok video';
                const href = v.share_url || v.embed_link || `${TIKTOK_PROFILE_URL}/video/${v.id}`;
                const views = formatCount(v.view_count);
                const likes = formatCount(v.like_count);
                return (
                  <a
                    key={v.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-2xl overflow-hidden bg-white shadow-md border border-slate-200 hover:shadow-xl hover:-translate-y-0.5 transition-all"
                    data-testid={`trg-tiktok-card-${v.id}`}
                  >
                    <div className="relative aspect-[9/16] bg-slate-100 overflow-hidden">
                      {v.cover_image_url ? (
                        <img
                          src={v.cover_image_url}
                          alt={caption}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <Music2 className="h-10 w-10" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/0" />
                      <div className="absolute inset-x-0 bottom-0 p-3 text-white flex items-center gap-3 text-xs font-medium">
                        {views && <span className="flex items-center gap-1"><Eye size={12} /> {views}</span>}
                        {likes && <span className="flex items-center gap-1"><Heart size={12} /> {likes}</span>}
                      </div>
                      <div className="absolute top-2 right-2 h-8 w-8 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <PlayCircle size={16} className="text-slate-900" />
                      </div>
                    </div>
                    <div className="p-3">
                      <p className="text-sm text-slate-800 line-clamp-2 leading-snug">{caption}</p>
                      {v.create_time && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          {new Date(v.create_time * 1000).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Story */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white border-t border-slate-200">
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-10 items-center">
          <div data-testid="trg-story">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-800 mb-4">The Story</h2>
            <p className="text-slate-600 leading-relaxed mb-4">
              What started as behind-the-scenes clips of resort life turned into a viral community
              of travelers, foodies, and dreamers who wanted to experience Potipot Gateway for themselves.
            </p>
            <p className="text-slate-600 leading-relaxed">
              From setting up cottages at sunrise to island tour tips, kayak fails, and honest
              guest reactions — every reel is a slice of what makes this place feel like home.
            </p>
          </div>
          <div className="rounded-2xl overflow-hidden shadow-xl bg-slate-200 aspect-[4/5] flex items-center justify-center" data-testid="trg-photo-placeholder">
            <span className="text-slate-500 text-sm">Photo coming soon</span>
          </div>
        </div>
      </section>

      {/* Follow everywhere */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50 border-t border-slate-200">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-800 mb-3" data-testid="trg-follow-title">
            Follow the Journey Everywhere
          </h2>
          <p className="text-slate-600 mb-8 max-w-xl mx-auto">
            Catch daily resort life, guest highlights, and travel tips across every platform.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <a href={TIKTOK_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-6 py-3 rounded-full bg-slate-900 text-white hover:bg-slate-700 transition-colors font-medium" data-testid="trg-social-tiktok">
              <Music2 size={18} /> TikTok
            </a>
            <a href="https://www.instagram.com/potipotgatewayresort" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:opacity-90 transition-opacity font-medium" data-testid="trg-social-instagram">
              <Instagram size={18} /> Instagram
            </a>
            <a href="https://www.facebook.com/Potipotgatewayresort" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-6 py-3 rounded-full bg-blue-600 text-white hover:bg-blue-700 transition-colors font-medium" data-testid="trg-social-facebook">
              <Facebook size={18} /> Facebook
            </a>
            <a href="https://www.youtube.com/@potipotgatewayresort" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-6 py-3 rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors font-medium" data-testid="trg-social-youtube">
              <Youtube size={18} /> YouTube
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default ThatResortGuyPage;

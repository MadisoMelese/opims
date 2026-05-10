import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ShieldCheck, Users, FileText, CalendarCheck, BarChart3,
  Stethoscope, Lock, Globe, ChevronRight, Menu, X,
  ArrowRight, CheckCircle, Star, Phone, Mail, MapPin,
  AlertTriangle, Clock, Database, Fingerprint, Bell,
} from 'lucide-react';

// ─── Scroll animation hook ────────────────────────────────────────────────────
const useInView = (threshold = 0.12) => {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setInView(true); },
      { threshold }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView];
};

// ─── Animated counter ─────────────────────────────────────────────────────────
const Counter = ({ end, suffix = '', duration = 2000 }) => {
  const [count, setCount] = useState(0);
  const [ref, inView] = useInView();
  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const step = end / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= end) { setCount(end); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [inView, end, duration]);
  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
};

// ─── Language toggle button (reused in Navbar + Footer) ──────────────────────
const LangToggle = ({ style }) => {
  const { i18n } = useTranslation();
  const toggle = () => {
    const next = i18n.language === 'en' ? 'am' : 'en';
    i18n.changeLanguage(next);
    localStorage.setItem('opims_lang', next);
  };
  const isAm = i18n.language === 'am';
  return (
    <button
      onClick={toggle}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
        background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.25)',
        color: '#fff', fontSize: '0.8125rem', fontWeight: 700,
        padding: '0.375rem 0.875rem', borderRadius: '9999px', cursor: 'pointer',
        transition: 'background .2s',
        ...style,
      }}
      title={isAm ? 'Switch to English' : 'ወደ አማርኛ ቀይር'}
    >
      <Globe size={13} />
      {isAm ? 'EN' : 'አማ'}
    </button>
  );
};

// ─── Navbar ───────────────────────────────────────────────────────────────────
const Navbar = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', h);
    return () => window.removeEventListener('scroll', h);
  }, []);
  const links = [
    { labelKey: 'land_nav_features',     href: '#features' },
    { labelKey: 'land_nav_howItWorks',   href: '#how-it-works' },
    { labelKey: 'land_nav_stats',        href: '#stats' },
    { labelKey: 'land_nav_testimonials', href: '#testimonials' },
    { labelKey: 'land_nav_contact',      href: '#contact' },
  ];
  return (
    <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50, transition: 'all .3s', background: scrolled ? 'rgba(15,32,53,.97)' : 'transparent', backdropFilter: scrolled ? 'blur(12px)' : 'none', boxShadow: scrolled ? '0 4px 32px rgba(0,0,0,.4)' : 'none' }}>
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg" style={{ background: '#f59e0b' }}>
            <ShieldCheck size={22} style={{ color: '#0f2035' }} />
          </div>
          <div>
            <p className="font-black text-lg leading-tight tracking-wide" style={{ color: '#fff' }}>OPIMS</p>
            <p className="text-xs leading-tight" style={{ color: '#93c5fd' }}>Ethiopia</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-8">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="text-sm font-medium transition-colors" style={{ color: '#bfdbfe' }}
              onMouseEnter={e => e.target.style.color='#fff'} onMouseLeave={e => e.target.style.color='#bfdbfe'}>
              {t(l.labelKey)}
            </a>
          ))}
        </div>
        <div className="hidden md:flex items-center gap-3">
          <LangToggle />
          <Link to="/visit" className="text-sm font-medium px-3 py-2 transition-colors" style={{ color: '#bfdbfe' }}>{t('land_nav_visitor')}</Link>
          <Link to="/login" className="font-bold text-sm px-5 py-2.5 rounded-xl transition-all shadow-lg" style={{ background: '#f59e0b', color: '#0f2035' }}>
            {t('land_nav_staffLogin')}
          </Link>
        </div>
        <div className="flex md:hidden items-center gap-2">
          <LangToggle />
          <button onClick={() => setOpen(v => !v)} className="p-2" style={{ color: '#fff' }}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="md:hidden px-6 py-4 space-y-3" style={{ background: 'rgba(15,32,53,.98)', borderTop: '1px solid rgba(255,255,255,.1)' }}>
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block text-sm font-medium py-2" style={{ color: '#bfdbfe' }}>{t(l.labelKey)}</a>
          ))}
          <div className="pt-3 flex flex-col gap-2" style={{ borderTop: '1px solid rgba(255,255,255,.1)' }}>
            <Link to="/visit" className="text-center text-sm py-2" style={{ color: '#bfdbfe' }}>{t('land_nav_visitor')}</Link>
            <Link to="/login" className="text-center font-bold text-sm px-5 py-2.5 rounded-xl" style={{ background: '#f59e0b', color: '#0f2035' }}>{t('land_nav_staffLogin')}</Link>
          </div>
        </div>
      )}
    </nav>
  );
};

// ─── Hero ─────────────────────────────────────────────────────────────────────
const Hero = () => {
  const { t } = useTranslation();
  return (
    <section style={{ position: 'relative', minHeight: '100vh', display: 'flex', alignItems: 'center', overflow: 'hidden', background: '#0a1628' }}>
      <div style={{ position: 'absolute', inset: 0 }}>
        <img src="https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=1600&q=80&auto=format&fit=crop" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', opacity: 0.65 }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(10,22,40,.82) 0%, rgba(15,32,53,.70) 55%, rgba(10,22,40,.55) 100%)' }} />
      <div style={{ position: 'absolute', inset: 0, opacity: 0.04, backgroundImage: 'linear-gradient(rgba(255,255,255,.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.15) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
      <div style={{ position: 'relative', maxWidth: '80rem', margin: '0 auto', padding: '8rem 1.5rem 5rem' }}>
        <div style={{ maxWidth: '48rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(245,158,11,.15)', border: '1px solid rgba(245,158,11,.4)', color: '#fbbf24', fontSize: '0.75rem', fontWeight: 700, padding: '0.5rem 1rem', borderRadius: '9999px', marginBottom: '1.5rem' }}>
            <ShieldCheck size={13} />{t('land_hero_badge')}
          </div>
          <h1 style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', fontWeight: 900, color: '#fff', lineHeight: 1.05, marginBottom: '1.5rem' }}>
            {t('land_hero_title1')}
            <span style={{ display: 'block', background: 'linear-gradient(90deg, #fbbf24, #f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              {t('land_hero_title2')}
            </span>
          </h1>
          <p style={{ fontSize: '1.125rem', color: '#bfdbfe', lineHeight: 1.7, marginBottom: '2.5rem', maxWidth: '40rem' }}>
            {t('land_hero_subtitle')}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '3.5rem' }}>
            <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#f59e0b', color: '#0f2035', fontWeight: 800, padding: '1rem 2rem', borderRadius: '1rem', fontSize: '1rem', textDecoration: 'none', boxShadow: '0 8px 32px rgba(245,158,11,.35)' }}>
              {t('land_hero_cta1')} <ArrowRight size={18} />
            </Link>
            <Link to="/visit" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,.1)', color: '#fff', fontWeight: 600, padding: '1rem 2rem', borderRadius: '1rem', fontSize: '1rem', textDecoration: 'none', border: '1px solid rgba(255,255,255,.2)' }}>
              <CalendarCheck size={18} /> {t('land_hero_cta2')}
            </Link>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', paddingTop: '2rem', borderTop: '1px solid rgba(255,255,255,.1)' }}>
            {[
              [t('land_hero_stat1v'), t('land_hero_stat1l')],
              [t('land_hero_stat2v'), t('land_hero_stat2l')],
              [t('land_hero_stat3v'), t('land_hero_stat3l')],
              [t('land_hero_stat4v'), t('land_hero_stat4l')],
            ].map(([v, l]) => (
              <div key={l}>
                <p style={{ fontSize: '1.875rem', fontWeight: 900, color: '#fff' }}>{v}</p>
                <p style={{ fontSize: '0.875rem', color: '#93c5fd', marginTop: '0.125rem' }}>{l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

// ─── Problem Section ──────────────────────────────────────────────────────────
const ProblemSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView();
  const problems = [
    ['🚨', t('land_prob_i1t'), t('land_prob_i1d')],
    ['👻', t('land_prob_i2t'), t('land_prob_i2d')],
    ['📁', t('land_prob_i3t'), t('land_prob_i3d')],
    ['⏳', t('land_prob_i4t'), t('land_prob_i4d')],
  ];
  return (
    <section ref={ref} style={{ padding: '6rem 0', background: '#fff' }}>
      <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '0 1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '4rem', alignItems: 'center' }}>
          <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(-40px)', transition: 'all .7s', position: 'relative' }}>
            <div style={{ borderRadius: '1.5rem', overflow: 'hidden', boxShadow: '0 25px 60px rgba(0,0,0,.2)', position: 'relative' }}>
              <img src="https://images.unsplash.com/photo-1575505586569-646b2ca898fc?w=800&q=80&auto=format&fit=crop" alt="Justice records" style={{ width: '100%', height: '420px', objectFit: 'cover' }} />
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(10,22,40,.7) 0%, transparent 60%)' }} />
              <div style={{ position: 'absolute', bottom: '1.5rem', left: '1.5rem', right: '1.5rem', background: 'rgba(239,68,68,.92)', borderRadius: '1rem', padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <AlertTriangle size={20} style={{ color: '#fff', flexShrink: 0 }} />
                <div>
                  <p style={{ color: '#fff', fontWeight: 700, fontSize: '0.875rem' }}>Critical Problem</p>
                  <p style={{ color: '#fecaca', fontSize: '0.75rem', marginTop: '0.125rem' }}>{t('land_prob_alert')}</p>
                </div>
              </div>
            </div>
            <div style={{ position: 'absolute', top: '-1rem', right: '-1rem', background: '#0f2035', color: '#fff', borderRadius: '1rem', padding: '1rem', boxShadow: '0 8px 32px rgba(0,0,0,.4)', border: '1px solid rgba(255,255,255,.1)' }}>
              <p style={{ fontSize: '1.875rem', fontWeight: 900, color: '#f87171' }}>73%</p>
              <p style={{ fontSize: '0.75rem', color: '#93c5fd', marginTop: '0.25rem' }}>{t('land_prob_stat')}</p>
            </div>
          </div>
          <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(40px)', transition: 'all .7s .2s' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#fef2f2', color: '#dc2626', fontSize: '0.75rem', fontWeight: 700, padding: '0.375rem 0.75rem', borderRadius: '9999px', marginBottom: '1rem' }}>
              <AlertTriangle size={12} /> {t('land_prob_badge')}
            </div>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 900, color: '#0f2035', lineHeight: 1.2, marginBottom: '1.25rem' }}>
              {t('land_prob_title')}
            </h2>
            <p style={{ color: '#4b5563', fontSize: '1.0625rem', lineHeight: 1.7, marginBottom: '2rem' }}>{t('land_prob_body')}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {problems.map(([icon, title, desc]) => (
                <div key={title} style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', padding: '1rem', background: '#f9fafb', borderRadius: '1rem', border: '1px solid #f3f4f6' }}>
                  <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>{icon}</span>
                  <div>
                    <p style={{ fontWeight: 700, color: '#0f2035', fontSize: '0.875rem' }}>{title}</p>
                    <p style={{ color: '#6b7280', fontSize: '0.875rem', marginTop: '0.125rem' }}>{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ─── Features ─────────────────────────────────────────────────────────────────
const Features = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView(0.05);
  const FEATURES = [
    { icon: Fingerprint, grad: 'linear-gradient(135deg,#3b82f6,#1d4ed8)', bg: '#eff6ff', tk: 'f1', badge: 'Core Feature' },
    { icon: Clock,       grad: 'linear-gradient(135deg,#f59e0b,#d97706)', bg: '#fffbeb', tk: 'f2', badge: 'Legal Compliance' },
    { icon: CalendarCheck, grad: 'linear-gradient(135deg,#22c55e,#15803d)', bg: '#f0fdf4', tk: 'f3', badge: 'Public Access' },
    { icon: Stethoscope, grad: 'linear-gradient(135deg,#a855f7,#7e22ce)', bg: '#faf5ff', tk: 'f4', badge: 'Healthcare' },
    { icon: BarChart3,   grad: 'linear-gradient(135deg,#ef4444,#b91c1c)', bg: '#fef2f2', tk: 'f5', badge: 'Intelligence' },
    { icon: Lock,        grad: 'linear-gradient(135deg,#1e3a5f,#0f2035)', bg: '#f8fafc', tk: 'f6', badge: 'Security' },
    { icon: Bell,        grad: 'linear-gradient(135deg,#f97316,#c2410c)', bg: '#fff7ed', tk: 'f7', badge: 'Alerts' },
    { icon: Database,    grad: 'linear-gradient(135deg,#14b8a6,#0f766e)', bg: '#f0fdfa', tk: 'f8', badge: 'Infrastructure' },
  ];
  return (
    <section id="features" ref={ref} style={{ padding: '6rem 0', background: '#f9fafb' }}>
      <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '0 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '4rem', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: 'all .7s' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#e0e9ff', color: '#1e3a5f', fontSize: '0.75rem', fontWeight: 700, padding: '0.375rem 0.75rem', borderRadius: '9999px', marginBottom: '1rem' }}>
            <Star size={12} /> {t('land_feat_badge')}
          </div>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 3rem)', fontWeight: 900, color: '#0f2035', marginBottom: '1rem' }}>{t('land_feat_title')}</h2>
          <p style={{ color: '#6b7280', fontSize: '1.0625rem', maxWidth: '36rem', margin: '0 auto' }}>{t('land_feat_subtitle')}</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.25rem' }}>
          {FEATURES.map(({ icon: Icon, grad, bg, tk, badge }, i) => (
            <div key={tk} style={{ background: '#fff', borderRadius: '1.5rem', padding: '1.5rem', border: '1px solid #f3f4f6', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: `all .5s ${i * 60}ms`, boxShadow: '0 1px 4px rgba(0,0,0,.04)' }}>
              <div style={{ width: '3rem', height: '3rem', borderRadius: '0.875rem', background: grad, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem', boxShadow: '0 4px 12px rgba(0,0,0,.15)' }}>
                <Icon size={20} style={{ color: '#fff' }} />
              </div>
              <div style={{ display: 'inline-block', fontSize: '0.625rem', fontWeight: 700, padding: '0.2rem 0.5rem', borderRadius: '9999px', background: bg, color: '#374151', marginBottom: '0.625rem' }}>{badge}</div>
              <h3 style={{ fontWeight: 700, color: '#0f2035', fontSize: '0.9375rem', marginBottom: '0.5rem', lineHeight: 1.3 }}>{t(`land_feat_${tk}t`)}</h3>
              <p style={{ color: '#6b7280', fontSize: '0.875rem', lineHeight: 1.6 }}>{t(`land_feat_${tk}d`)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// ─── How It Works ─────────────────────────────────────────────────────────────
const HowItWorks = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView();
  const steps = [
    { num: '01', icon: Fingerprint, color: '#3b82f6', tk: 's1' },
    { num: '02', icon: FileText,    color: '#f59e0b', tk: 's2' },
    { num: '03', icon: Users,       color: '#22c55e', tk: 's3' },
    { num: '04', icon: CalendarCheck, color: '#a855f7', tk: 's4' },
  ];
  return (
    <section id="how-it-works" ref={ref} style={{ padding: '6rem 0', background: '#0a1628', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 0, right: 0, width: '24rem', height: '24rem', background: 'rgba(59,130,246,.08)', borderRadius: '50%', filter: 'blur(80px)' }} />
      <div style={{ position: 'absolute', bottom: 0, left: 0, width: '24rem', height: '24rem', background: 'rgba(245,158,11,.06)', borderRadius: '50%', filter: 'blur(80px)' }} />
      <div style={{ position: 'relative', maxWidth: '80rem', margin: '0 auto', padding: '0 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '4rem', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: 'all .7s' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,.08)', color: '#93c5fd', fontSize: '0.75rem', fontWeight: 700, padding: '0.375rem 0.75rem', borderRadius: '9999px', marginBottom: '1rem' }}>
            <ChevronRight size={12} /> {t('land_how_badge')}
          </div>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 3rem)', fontWeight: 900, color: '#fff', marginBottom: '1rem' }}>
            {t('land_how_title1')}{' '}
            <span style={{ background: 'linear-gradient(90deg,#fbbf24,#f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              {t('land_how_title2')}
            </span>
          </h2>
          <p style={{ color: '#93c5fd', fontSize: '1.0625rem', maxWidth: '36rem', margin: '0 auto' }}>{t('land_how_subtitle')}</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '4rem' }}>
          {steps.map(({ num, icon: Icon, color, tk }, i) => (
            <div key={num} style={{ background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.1)', borderRadius: '1.5rem', padding: '1.5rem', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: `all .6s ${i * 120}ms` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ width: '3rem', height: '3rem', background: color, borderRadius: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: `0 4px 16px ${color}55` }}>
                  <Icon size={20} style={{ color: '#fff' }} />
                </div>
                <span style={{ fontSize: '2.5rem', fontWeight: 900, color: 'rgba(255,255,255,.08)' }}>{num}</span>
              </div>
              <h3 style={{ fontWeight: 700, color: '#fff', fontSize: '0.9375rem', marginBottom: '0.625rem', lineHeight: 1.3 }}>{t(`land_how_${tk}t`)}</h3>
              <p style={{ color: '#93c5fd', fontSize: '0.875rem', lineHeight: 1.6 }}>{t(`land_how_${tk}d`)}</p>
            </div>
          ))}
        </div>
        <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(40px)', transition: 'all 1s .5s', maxWidth: '56rem', margin: '0 auto' }}>
          <div style={{ background: '#1e3a5f', borderRadius: '1.5rem', border: '1px solid rgba(255,255,255,.1)', overflow: 'hidden', boxShadow: '0 32px 80px rgba(0,0,0,.5)' }}>
            <div style={{ background: '#0f2035', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid rgba(255,255,255,.08)' }}>
              <div style={{ display: 'flex', gap: '0.375rem' }}>
                {['#ef4444','#f59e0b','#22c55e'].map(c => <div key={c} style={{ width: '0.75rem', height: '0.75rem', borderRadius: '50%', background: c }} />)}
              </div>
              <div style={{ flex: 1, background: '#1e3a5f', borderRadius: '0.5rem', padding: '0.25rem 0.75rem', fontSize: '0.75rem', color: '#60a5fa', fontFamily: 'monospace', marginLeft: '0.5rem' }}>
                https://opims.gov.et/dashboard
              </div>
            </div>
            <div style={{ padding: '1.25rem', background: '#f1f5f9' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '0.75rem' }}>
                {[['Active Inmates','12,847','#3b82f6'],["Today's Admissions",'23','#22c55e'],['Pending Visits','156','#f59e0b'],['Active Alerts','7','#ef4444']].map(([l,v,c]) => (
                  <div key={l} style={{ background: '#fff', borderRadius: '0.75rem', padding: '0.75rem', borderLeft: `4px solid ${c}`, boxShadow: '0 1px 4px rgba(0,0,0,.06)' }}>
                    <p style={{ fontSize: '0.6875rem', color: '#6b7280' }}>{l}</p>
                    <p style={{ fontSize: '1.25rem', fontWeight: 900, color: '#111827', marginTop: '0.125rem' }}>{v}</p>
                  </div>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                <div style={{ background: '#fff', borderRadius: '0.75rem', padding: '1rem', boxShadow: '0 1px 4px rgba(0,0,0,.06)' }}>
                  <p style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#6b7280', marginBottom: '0.625rem' }}>ACTIVE ALERTS</p>
                  {['🚨 Hailu Gebre — 3 days overdue','⏰ Almaz Desta — releasing in 12 days','⚖️ Tesfaye Mulugeta — court date tomorrow'].map(a => (
                    <div key={a} style={{ fontSize: '0.75rem', background: '#f9fafb', borderRadius: '0.5rem', padding: '0.5rem 0.75rem', marginBottom: '0.375rem', color: '#374151' }}>{a}</div>
                  ))}
                </div>
                <div style={{ background: '#fff', borderRadius: '0.75rem', padding: '1rem', boxShadow: '0 1px 4px rgba(0,0,0,.06)' }}>
                  <p style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#6b7280', marginBottom: '0.625rem' }}>POPULATION</p>
                  {[['Male','10,234','#3b82f6',80],['Female','2,613','#ec4899',20]].map(([l,v,c,w]) => (
                    <div key={l} style={{ marginBottom: '0.625rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                        <span style={{ color: '#6b7280' }}>{l}</span><span style={{ fontWeight: 700, color: c }}>{v}</span>
                      </div>
                      <div style={{ background: '#f3f4f6', borderRadius: '9999px', height: '6px' }}>
                        <div style={{ background: c, height: '6px', borderRadius: '9999px', width: `${w}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ─── Stats ────────────────────────────────────────────────────────────────────
const Stats = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView();
  const checks = ['land_stats_c1','land_stats_c2','land_stats_c3','land_stats_c4','land_stats_c5'];
  return (
    <section id="stats" ref={ref} style={{ padding: '6rem 0', background: '#fff' }}>
      <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '0 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '4rem', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: 'all .7s' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#e0e9ff', color: '#1e3a5f', fontSize: '0.75rem', fontWeight: 700, padding: '0.375rem 0.75rem', borderRadius: '9999px', marginBottom: '1rem' }}>
            <BarChart3 size={12} /> {t('land_stats_badge')}
          </div>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 3rem)', fontWeight: 900, color: '#0f2035', marginBottom: '0.75rem' }}>{t('land_stats_title')}</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '4rem' }}>
          {[
            { end: 120, suffix: '+', lk: 'land_stats_s1l', sk: 'land_stats_s1sub', color: '#3b82f6' },
            { end: 50000, suffix: '+', lk: 'land_stats_s2l', sk: 'land_stats_s2sub', color: '#f59e0b' },
            { end: 80, suffix: '%', lk: 'land_stats_s3l', sk: 'land_stats_s3sub', color: '#22c55e' },
            { end: 0, suffix: '', lk: 'land_stats_s4l', sk: 'land_stats_s4sub', color: '#ef4444' },
          ].map(({ end, suffix, lk, sk, color }, i) => (
            <div key={lk} style={{ textAlign: 'center', padding: '2rem', background: '#f9fafb', borderRadius: '1.5rem', border: '1px solid #f3f4f6', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'scale(.95)', transition: `all .6s ${i * 100}ms` }}>
              <p style={{ fontSize: '3rem', fontWeight: 900, color, marginBottom: '0.5rem' }}>
                {inView ? <Counter end={end} suffix={suffix} /> : `0${suffix}`}
              </p>
              <p style={{ fontWeight: 700, color: '#0f2035', fontSize: '0.9375rem' }}>{t(lk)}</p>
              <p style={{ color: '#9ca3af', fontSize: '0.8125rem', marginTop: '0.25rem' }}>{t(sk)}</p>
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '3rem', alignItems: 'center' }}>
          <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(-30px)', transition: 'all .7s .2s' }}>
            <h3 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f2035', marginBottom: '1.25rem' }}>
              {t('land_stats_h3').replace(t('land_stats_h3span'), '')}
              <span style={{ color: '#3b82f6' }}>{t('land_stats_h3span')}</span>
            </h3>
            <p style={{ color: '#4b5563', lineHeight: 1.7, marginBottom: '1.5rem' }}>{t('land_stats_body')}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {checks.map(ck => (
                <div key={ck} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <CheckCircle size={18} style={{ color: '#22c55e', flexShrink: 0 }} />
                  <span style={{ color: '#374151', fontSize: '0.9375rem' }}>{t(ck)}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(30px)', transition: 'all .7s .3s', position: 'relative' }}>
            <div style={{ borderRadius: '1.5rem', overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,.15)' }}>
              <img src="https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=800&q=80&auto=format&fit=crop" alt="Ethiopia" style={{ width: '100%', height: '320px', objectFit: 'cover' }} />
            </div>
            <div style={{ position: 'absolute', bottom: '-1rem', left: '-1rem', background: '#fff', borderRadius: '1rem', padding: '1rem', boxShadow: '0 8px 32px rgba(0,0,0,.12)', border: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ width: '2.5rem', height: '2.5rem', background: '#dcfce7', borderRadius: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircle size={20} style={{ color: '#16a34a' }} />
              </div>
              <div>
                <p style={{ fontWeight: 700, color: '#0f2035', fontSize: '0.875rem' }}>{t('land_stats_badge2')}</p>
                <p style={{ color: '#9ca3af', fontSize: '0.75rem' }}>{t('land_stats_badge2sub')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ─── Roles ────────────────────────────────────────────────────────────────────
const RolesSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView();
  const [active, setActive] = useState(0);
  const roles = [
    { icon: '🛡️', color: '#ef4444', tk: 'r1' },
    { icon: '📋', color: '#3b82f6', tk: 'r2' },
    { icon: '🔒', color: '#f59e0b', tk: 'r3' },
    { icon: '🏥', color: '#22c55e', tk: 'r4' },
  ];
  return (
    <section ref={ref} style={{ padding: '6rem 0', background: '#f9fafb' }}>
      <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '0 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '4rem', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: 'all .7s' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#e0e9ff', color: '#1e3a5f', fontSize: '0.75rem', fontWeight: 700, padding: '0.375rem 0.75rem', borderRadius: '9999px', marginBottom: '1rem' }}>
            <Users size={12} /> {t('land_roles_badge')}
          </div>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 3rem)', fontWeight: 900, color: '#0f2035', marginBottom: '0.75rem' }}>{t('land_roles_title')}</h2>
          <p style={{ color: '#6b7280', fontSize: '1.0625rem', maxWidth: '36rem', margin: '0 auto' }}>{t('land_roles_subtitle')}</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: 'all .7s .2s' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {roles.map(({ icon, color, tk }, i) => (
              <button key={tk} onClick={() => setActive(i)} style={{ textAlign: 'left', padding: '1.25rem', borderRadius: '1rem', border: `2px solid ${active === i ? color : '#e5e7eb'}`, background: active === i ? `${color}10` : '#fff', cursor: 'pointer', transition: 'all .2s', boxShadow: active === i ? `0 4px 20px ${color}25` : 'none' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ width: '3rem', height: '3rem', background: color, borderRadius: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', flexShrink: 0 }}>{icon}</div>
                  <div>
                    <p style={{ fontWeight: 700, color: '#0f2035', fontSize: '0.9375rem' }}>{t(`land_roles_${tk}t`)}</p>
                    <p style={{ color: '#6b7280', fontSize: '0.8125rem', marginTop: '0.125rem' }}>{t(`land_roles_${tk}d`).slice(0, 60)}…</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
          <div style={{ background: '#0f2035', borderRadius: '1.5rem', padding: '2rem', border: '1px solid rgba(255,255,255,.08)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ width: '3.5rem', height: '3.5rem', background: roles[active].color, borderRadius: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', flexShrink: 0 }}>{roles[active].icon}</div>
              <div>
                <p style={{ color: '#fff', fontWeight: 900, fontSize: '1.25rem' }}>{t(`land_roles_${roles[active].tk}t`)}</p>
                <p style={{ color: '#93c5fd', fontSize: '0.8125rem', marginTop: '0.125rem' }}>{t('land_roles_perms')}</p>
              </div>
            </div>
            <p style={{ color: '#bfdbfe', fontSize: '0.9375rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>{t(`land_roles_${roles[active].tk}d`)}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {['c1','c2','c3','c4','c5'].map(c => (
                <div key={c} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255,255,255,.05)', borderRadius: '0.75rem', padding: '0.75rem 1rem' }}>
                  <CheckCircle size={16} style={{ color: '#4ade80', flexShrink: 0 }} />
                  <span style={{ color: '#fff', fontSize: '0.875rem' }}>{t(`land_roles_${roles[active].tk}${c}`)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ─── Testimonials ─────────────────────────────────────────────────────────────
const Testimonials = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView();
  const items = [
    { qk: 'land_test_q1', nk: 'land_test_n1', rk: 'land_test_r1', fk: 'land_test_f1', av: 'DB', color: '#3b82f6' },
    { qk: 'land_test_q2', nk: 'land_test_n2', rk: 'land_test_r2', fk: 'land_test_f2', av: 'MT', color: '#22c55e' },
    { qk: 'land_test_q3', nk: 'land_test_n3', rk: 'land_test_r3', fk: 'land_test_f3', av: 'TH', color: '#a855f7' },
    { qk: 'land_test_q4', nk: 'land_test_n4', rk: 'land_test_r4', fk: 'land_test_f4', av: 'YA', color: '#f59e0b' },
  ];
  return (
    <section id="testimonials" ref={ref} style={{ padding: '6rem 0', background: '#0a1628', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: '50rem', height: '25rem', background: 'rgba(59,130,246,.07)', borderRadius: '50%', filter: 'blur(80px)' }} />
      <div style={{ position: 'relative', maxWidth: '80rem', margin: '0 auto', padding: '0 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '4rem', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: 'all .7s' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,.08)', color: '#93c5fd', fontSize: '0.75rem', fontWeight: 700, padding: '0.375rem 0.75rem', borderRadius: '9999px', marginBottom: '1rem' }}>
            <Star size={12} /> {t('land_test_badge')}
          </div>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 3rem)', fontWeight: 900, color: '#fff', marginBottom: '0.75rem' }}>
            {t('land_test_title1')}{' '}
            <span style={{ background: 'linear-gradient(90deg,#fbbf24,#f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              {t('land_test_title2')}
            </span>
          </h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
          {items.map(({ qk, nk, rk, fk, av, color }, i) => (
            <div key={nk} style={{ background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.1)', borderRadius: '1.5rem', padding: '1.75rem', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: `all .6s ${i * 100}ms` }}>
              <div style={{ display: 'flex', gap: '0.25rem', marginBottom: '1rem' }}>
                {[...Array(5)].map((_, j) => <Star key={j} size={14} style={{ color: '#fbbf24', fill: '#fbbf24' }} />)}
              </div>
              <p style={{ color: '#bfdbfe', fontSize: '0.9375rem', lineHeight: 1.7, marginBottom: '1.5rem', fontStyle: 'italic' }}>"{t(qk)}"</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '2.75rem', height: '2.75rem', background: color, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.875rem', flexShrink: 0 }}>{av}</div>
                <div>
                  <p style={{ color: '#fff', fontWeight: 700, fontSize: '0.875rem' }}>{t(nk)}</p>
                  <p style={{ color: '#60a5fa', fontSize: '0.75rem' }}>{t(rk)}</p>
                  <p style={{ color: '#4b6a8a', fontSize: '0.75rem' }}>{t(fk)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// ─── Security ─────────────────────────────────────────────────────────────────
const SecuritySection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView();
  const secFeats = ['f1','f2','f3','f4','f5','f6'];
  return (
    <section ref={ref} style={{ padding: '6rem 0', background: '#fff' }}>
      <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '0 1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '4rem', alignItems: 'center' }}>
          <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(-30px)', transition: 'all .7s' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#e0e9ff', color: '#1e3a5f', fontSize: '0.75rem', fontWeight: 700, padding: '0.375rem 0.75rem', borderRadius: '9999px', marginBottom: '1rem' }}>
              <Lock size={12} /> {t('land_sec_badge')}
            </div>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 900, color: '#0f2035', marginBottom: '1.25rem', lineHeight: 1.2 }}>{t('land_sec_title')}</h2>
            <p style={{ color: '#4b5563', lineHeight: 1.7, marginBottom: '2rem' }}>{t('land_sec_body')}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {secFeats.map(f => (
                <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', padding: '0.875rem', background: '#f9fafb', borderRadius: '0.875rem', border: '1px solid #f3f4f6' }}>
                  <div>
                    <p style={{ fontWeight: 700, color: '#0f2035', fontSize: '0.8125rem' }}>{t(`land_sec_${f}t`)}</p>
                    <p style={{ color: '#6b7280', fontSize: '0.75rem', marginTop: '0.125rem' }}>{t(`land_sec_${f}d`)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(30px)', transition: 'all .7s .2s', position: 'relative' }}>
            <div style={{ borderRadius: '1.5rem', overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,.15)', position: 'relative' }}>
              <img src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80&auto=format&fit=crop" alt="Security" style={{ width: '100%', height: '460px', objectFit: 'cover' }} />
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(10,22,40,.7) 0%, transparent 50%)' }} />
            </div>
            <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: '#16a34a', color: '#fff', borderRadius: '1rem', padding: '0.75rem 1rem', boxShadow: '0 8px 24px rgba(22,163,74,.4)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={18} />
              <div>
                <p style={{ fontWeight: 700, fontSize: '0.875rem' }}>{t('land_sec_iso')}</p>
                <p style={{ fontSize: '0.6875rem', opacity: 0.85 }}>{t('land_sec_isoSub')}</p>
              </div>
            </div>
            <div style={{ position: 'absolute', bottom: '1.5rem', left: '1.5rem', right: '1.5rem', background: 'rgba(10,22,40,.95)', backdropFilter: 'blur(8px)', borderRadius: '1rem', padding: '1rem', border: '1px solid rgba(255,255,255,.1)' }}>
              <p style={{ color: '#93c5fd', fontSize: '0.6875rem', fontWeight: 700, marginBottom: '0.625rem' }}>{t('land_sec_logTitle')}</p>
              {[['LOGIN','officer1','14:32:01'],['UPDATE_INMATE','registrar1','14:31:44'],['REVIEW_VISIT','officer1','14:30:12']].map(([action, user, time]) => (
                <div key={time} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.375rem' }}>
                  <span style={{ background: 'rgba(59,130,246,.2)', color: '#93c5fd', padding: '0.125rem 0.5rem', borderRadius: '0.25rem', fontSize: '0.6875rem', fontFamily: 'monospace' }}>{action}</span>
                  <span style={{ color: '#9ca3af', fontSize: '0.6875rem' }}>{user}</span>
                  <span style={{ color: '#6b7280', fontSize: '0.6875rem' }}>{time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ─── CTA ──────────────────────────────────────────────────────────────────────
const CTA = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView();
  return (
    <section ref={ref} style={{ padding: '6rem 0', background: '#0a1628', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0 }}>
        <img src="https://images.unsplash.com/photo-1589994965851-a8f479c573a9?w=1600&q=80&auto=format&fit=crop" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.08 }} />
      </div>
      <div style={{ position: 'absolute', top: 0, right: 0, width: '24rem', height: '24rem', background: 'rgba(245,158,11,.12)', borderRadius: '50%', filter: 'blur(80px)' }} />
      <div style={{ position: 'absolute', bottom: 0, left: 0, width: '24rem', height: '24rem', background: 'rgba(59,130,246,.1)', borderRadius: '50%', filter: 'blur(80px)' }} />
      <div style={{ position: 'relative', maxWidth: '56rem', margin: '0 auto', padding: '0 1.5rem', textAlign: 'center', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: 'all .7s' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(245,158,11,.15)', border: '1px solid rgba(245,158,11,.4)', color: '#fbbf24', fontSize: '0.75rem', fontWeight: 700, padding: '0.5rem 1rem', borderRadius: '9999px', marginBottom: '1.5rem' }}>
          <ShieldCheck size={13} /> {t('land_cta_badge')}
        </div>
        <h2 style={{ fontSize: 'clamp(2rem, 5vw, 3.5rem)', fontWeight: 900, color: '#fff', lineHeight: 1.1, marginBottom: '1.5rem' }}>
          {t('land_cta_title1')}{' '}
          <span style={{ background: 'linear-gradient(90deg,#fbbf24,#f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            {t('land_cta_title2')}
          </span>
        </h2>
        <p style={{ color: '#bfdbfe', fontSize: '1.125rem', lineHeight: 1.7, marginBottom: '2.5rem', maxWidth: '36rem', margin: '0 auto 2.5rem' }}>{t('land_cta_body')}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center' }}>
          <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#f59e0b', color: '#0f2035', fontWeight: 800, padding: '1rem 2.5rem', borderRadius: '1rem', fontSize: '1.0625rem', textDecoration: 'none', boxShadow: '0 8px 32px rgba(245,158,11,.4)' }}>
            {t('land_cta_btn1')} <ArrowRight size={20} />
          </Link>
          <Link to="/visit" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,.1)', color: '#fff', fontWeight: 600, padding: '1rem 2.5rem', borderRadius: '1rem', fontSize: '1.0625rem', textDecoration: 'none', border: '1px solid rgba(255,255,255,.2)' }}>
            <CalendarCheck size={20} /> {t('land_cta_btn2')}
          </Link>
        </div>
        <p style={{ color: '#4b6a8a', fontSize: '0.875rem', marginTop: '2rem' }}>{t('land_cta_note')}</p>
      </div>
    </section>
  );
};

// ─── Contact ──────────────────────────────────────────────────────────────────
const Contact = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView();
  const cards = [
    { icon: Phone, color: '#3b82f6', tk: 'c1' },
    { icon: Mail,  color: '#f59e0b', tk: 'c2' },
    { icon: MapPin,color: '#22c55e', tk: 'c3' },
  ];
  return (
    <section id="contact" ref={ref} style={{ padding: '6rem 0', background: '#f9fafb' }}>
      <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '0 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '4rem', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: 'all .7s' }}>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 3rem)', fontWeight: 900, color: '#0f2035', marginBottom: '0.75rem' }}>{t('land_contact_title')}</h2>
          <p style={{ color: '#6b7280', fontSize: '1.0625rem' }}>{t('land_contact_subtitle')}</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
          {cards.map(({ icon: Icon, color, tk }, i) => (
            <div key={tk} style={{ background: '#fff', borderRadius: '1.5rem', padding: '2rem', border: '1px solid #f3f4f6', textAlign: 'center', boxShadow: '0 1px 4px rgba(0,0,0,.04)', opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: `all .6s ${i * 100}ms` }}>
              <div style={{ width: '3.5rem', height: '3.5rem', background: color, borderRadius: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', boxShadow: `0 4px 16px ${color}44` }}>
                <Icon size={22} style={{ color: '#fff' }} />
              </div>
              <h3 style={{ fontWeight: 700, color: '#0f2035', fontSize: '1rem', marginBottom: '0.5rem' }}>{t(`land_contact_${tk}t`)}</h3>
              <p style={{ fontWeight: 600, color: '#1e3a5f', fontSize: '0.9375rem' }}>{t(`land_contact_${tk}i`)}</p>
              <p style={{ color: '#9ca3af', fontSize: '0.8125rem', marginTop: '0.25rem' }}>{t(`land_contact_${tk}s`)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// ─── Footer ───────────────────────────────────────────────────────────────────
const Footer = () => {
  const { t } = useTranslation();
  const legals = ['land_footer_leg1','land_footer_leg2','land_footer_leg3','land_footer_leg4'];
  return (
    <footer style={{ background: '#050d18', borderTop: '1px solid rgba(255,255,255,.06)' }}>
      <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '3rem 1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '2rem', marginBottom: '2.5rem' }}>
          <div style={{ gridColumn: 'span 2' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ width: '2.5rem', height: '2.5rem', background: '#f59e0b', borderRadius: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldCheck size={18} style={{ color: '#0f2035' }} />
              </div>
              <div>
                <p style={{ color: '#fff', fontWeight: 700, fontSize: '1.0625rem' }}>OPIMS</p>
                <p style={{ color: '#60a5fa', fontSize: '0.6875rem' }}>Online Prisoners Information Management System</p>
              </div>
            </div>
            <p style={{ color: '#4b6a8a', fontSize: '0.875rem', lineHeight: 1.6, maxWidth: '22rem' }}>{t('land_footer_desc')}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem' }}>
              <div style={{ width: '0.5rem', height: '0.5rem', background: '#4ade80', borderRadius: '50%' }} />
              <span style={{ color: '#4ade80', fontSize: '0.75rem', fontWeight: 600 }}>{t('land_footer_status')}</span>
            </div>
            <div style={{ marginTop: '1rem' }}>
              <LangToggle style={{ background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.15)' }} />
            </div>
          </div>
          <div>
            <p style={{ color: '#fff', fontWeight: 600, fontSize: '0.875rem', marginBottom: '1rem' }}>{t('land_footer_links')}</p>
            {[['land_footer_l1','/login'],['land_footer_l2','/visit'],['land_footer_l3','/forgot-password']].map(([lk,to]) => (
              <Link key={lk} to={to} style={{ display: 'block', color: '#60a5fa', fontSize: '0.875rem', marginBottom: '0.5rem', textDecoration: 'none' }}>{t(lk)}</Link>
            ))}
          </div>
          <div>
            <p style={{ color: '#fff', fontWeight: 600, fontSize: '0.875rem', marginBottom: '1rem' }}>{t('land_footer_legal')}</p>
            {legals.map(lk => (
              <p key={lk} style={{ color: '#60a5fa', fontSize: '0.875rem', marginBottom: '0.5rem' }}>{t(lk)}</p>
            ))}
          </div>
        </div>
        <div style={{ borderTop: '1px solid rgba(255,255,255,.06)', paddingTop: '1.5rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <p style={{ color: '#4b6a8a', fontSize: '0.8125rem' }}>© {new Date().getFullYear()} {t('land_footer_copy')}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Globe size={14} style={{ color: '#4b6a8a' }} />
            <span style={{ color: '#4b6a8a', fontSize: '0.8125rem' }}>{t('land_footer_lang')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

// ─── Main ─────────────────────────────────────────────────────────────────────
const Landing = () => (
  <div style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
    <Navbar />
    <Hero />
    <ProblemSection />
    <Features />
    <HowItWorks />
    <Stats />
    <RolesSection />
    <Testimonials />
    <SecuritySection />
    <CTA />
    <Contact />
    <Footer />
  </div>
);

export default Landing;

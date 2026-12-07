import React, { useState, useEffect } from 'react';
import CompanyChatbot from './components/CompanyChatbot';


// Custom router hook matching path: /company/:companySlug/*
function parseLocation() {
  const pathname = window.location.pathname;
  const match = pathname.match(/^\/company\/([^/]+)(?:\/(.*))?$/);
  if (match) {
    const slug = match[1];
    const pathAfterSlug = match[2] || '';
    let view = 'home';
    let jobId = null;
    let shouldApply = false;

    if (pathAfterSlug === 'about') {
      view = 'about';
    } else if (pathAfterSlug === 'services') {
      view = 'services';
    } else if (pathAfterSlug === 'careers') {
      view = 'careers';
    } else if (pathAfterSlug === 'contact') {
      view = 'contact';
    } else if (pathAfterSlug.startsWith('jobs/')) {
      if (pathAfterSlug.endsWith('/apply')) {
        view = 'job-details';
        jobId = pathAfterSlug.substring(5, pathAfterSlug.length - 6);
        shouldApply = true;
      } else {
        view = 'job-details';
        jobId = pathAfterSlug.substring(5);
      }
    }
    return { slug, view, jobId, shouldApply };
  }

  // Fallback for root-level corporate URL routing
  const defaultSlug = 'vaultsphereai';
  if (pathname === '/' || pathname === '' || pathname === '/company' || pathname === '/company/' || pathname === '/login' || pathname === '/login/') {
    return { slug: defaultSlug, view: 'home', jobId: null, shouldApply: false };
  }
  if (pathname === '/about' || pathname === '/about/') {
    return { slug: defaultSlug, view: 'about', jobId: null, shouldApply: false };
  }
  if (pathname === '/services' || pathname === '/services/') {
    return { slug: defaultSlug, view: 'services', jobId: null, shouldApply: false };
  }
  if (pathname === '/careers' || pathname === '/careers/') {
    return { slug: defaultSlug, view: 'careers', jobId: null, shouldApply: false };
  }
  if (pathname === '/contact' || pathname === '/contact/') {
    return { slug: defaultSlug, view: 'contact', jobId: null, shouldApply: false };
  }
  const jobMatch = pathname.match(/^\/jobs\/([^/]+)/);
  if (jobMatch) {
    const jobId = jobMatch[1];
    if (jobId.endsWith('/apply')) {
      return { slug: defaultSlug, view: 'job-details', jobId: jobId.substring(0, jobId.length - 6), shouldApply: true };
    }
    return { slug: defaultSlug, view: 'job-details', jobId, shouldApply: false };
  }

  // Legacy / standalone careers portal route matching
  const standaloneApplyMatch = pathname.match(/^\/apply\/([^/]+)/);
  if (standaloneApplyMatch) {
    return { slug: defaultSlug, view: 'job-details', jobId: standaloneApplyMatch[1], shouldApply: true };
  }
  if (pathname === '/apply' || pathname === '/apply/') {
    return { slug: defaultSlug, view: 'careers', jobId: null, shouldApply: false };
  }

  const standaloneJobMatch = pathname.match(/^\/careers\/job\/([^/]+)/);
  if (standaloneJobMatch) {
    const jobId = standaloneJobMatch[1];
    if (jobId.endsWith('/apply')) {
      return { slug: defaultSlug, view: 'job-details', jobId: jobId.substring(0, jobId.length - 6), shouldApply: true };
    }
    return { slug: defaultSlug, view: 'job-details', jobId, shouldApply: false };
  }

  // /careers/:companySlug/jobs/:jobId/apply
  const standaloneCompanyJobApplyMatch = pathname.match(/^\/careers\/([^/]+)\/jobs\/([^/]+)\/apply/);
  if (standaloneCompanyJobApplyMatch) {
    return { slug: standaloneCompanyJobApplyMatch[1], view: 'job-details', jobId: standaloneCompanyJobApplyMatch[2], shouldApply: true };
  }

  // /careers/:companySlug/jobs/:jobId
  const standaloneCompanyJobMatch = pathname.match(/^\/careers\/([^/]+)\/jobs\/([^/]+)/);
  if (standaloneCompanyJobMatch) {
    return { slug: standaloneCompanyJobMatch[1], view: 'job-details', jobId: standaloneCompanyJobMatch[2], shouldApply: false };
  }

  // /careers/:companySlug
  const standaloneCareersMatch = pathname.match(/^\/careers\/([^/]+)/);
  if (standaloneCareersMatch) {
    return { slug: standaloneCareersMatch[1], view: 'careers', jobId: null, shouldApply: false };
  }

  return { slug: null, view: null, jobId: null, shouldApply: false };
}

const GLOBAL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Outfit:wght@400;500;600;700;800;900&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  /* ── Kill recruiter-theme body orbs on company page ── */
  body::before, body::after { display: none !important; opacity: 0 !important; }

  :root {
    --cp: #2563eb;
    --cp-rgb: 37,99,235;
    --cs: #0b0f19;
    --cp-hover: #3b82f6;
    --bg-dark: #070913;
    --bg-card: rgba(13, 18, 33, 0.45);
    --bg-card-hover: rgba(20, 27, 48, 0.7);
    --border-color: rgba(255, 255, 255, 0.05);
    --border-hover: rgba(var(--cp-rgb), 0.3);
    --text-main: #f8fafc;
    --text-muted: #94a3b8;
    --text-dark: #64748b;
  }

  /* ── Scrollbar ── */
  ::-webkit-scrollbar { width: 8px; }
  ::-webkit-scrollbar-track { background: #070913; }
  ::-webkit-scrollbar-thumb { background: rgba(var(--cp-rgb), 0.25); border-radius: 99px; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(var(--cp-rgb), 0.5); }

  /* ── Suppress body orbs ── */
  .cw body::before,
  .cw body::after,
  body:has(.cw)::before,
  body:has(.cw)::after {
    display: none !important;
    opacity: 0 !important;
  }

  /* ── Wrapper ── */
  .cw {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    color: var(--text-main);
    background: var(--bg-dark);
    -webkit-font-smoothing: antialiased;
    position: relative;
    isolation: isolate;
    overflow-x: hidden;
  }

  /* ── Ambient Glowing Tech Background ── */
  .cw::before {
    content: '';
    position: fixed;
    inset: 0;
    background:
      radial-gradient(circle 800px at 15% 15%, rgba(var(--cp-rgb), 0.12) 0%, transparent 80%),
      radial-gradient(circle 600px at 85% 85%, rgba(139, 92, 246, 0.08) 0%, transparent 80%),
      linear-gradient(180deg, #070913 0%, #030408 100%);
    pointer-events: none;
    z-index: -1;
  }

  /* ── HEADER ── */
  .ch {
    position: sticky;
    top: 0;
    z-index: 200;
    background: rgba(7, 9, 19, 0.65);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    box-shadow: 0 4px 30px rgba(0, 0, 0, 0.4);
    transition: all 0.3s;
  }
  .ch-inner {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 32px;
    height: 76px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 32px;
  }
  .ch-logo {
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    flex-shrink: 0;
    text-decoration: none;
  }
  .ch-logo-mark {
    width: 40px;
    height: 40px;
    background: linear-gradient(135deg, var(--cp) 0%, #3b82f6 100%);
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Outfit', sans-serif;
    font-weight: 900;
    font-size: 18px;
    color: white;
    flex-shrink: 0;
    box-shadow: 0 4px 14px rgba(var(--cp-rgb),0.35);
  }
  .ch-logo-img {
    height: 38px;
    max-width: 140px;
    object-fit: contain;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .ch-logo-name {
    font-family: 'Outfit', sans-serif;
    font-weight: 800;
    font-size: 22px;
    color: #ffffff;
    letter-spacing: -0.5px;
  }
  .ch-nav {
    display: flex;
    align-items: center;
    gap: 4px;
    flex: 1;
    justify-content: center;
  }
  .ch-nav-btn {
    background: none;
    border: none;
    padding: 8px 16px;
    font-family: 'Inter', sans-serif;
    font-weight: 600;
    font-size: 14.5px;
    color: var(--text-muted);
    cursor: pointer;
    border-radius: 10px;
    transition: all 0.2s ease;
    position: relative;
    outline: none;
    box-shadow: none;
    letter-spacing: -0.1px;
  }
  .ch-nav-btn:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.05);
  }
  .ch-nav-btn.active {
    color: #ffffff;
    background: rgba(var(--cp-rgb), 0.15);
    border: 1px solid rgba(var(--cp-rgb), 0.25);
    font-weight: 700;
  }
  .ch-cta {
    background: linear-gradient(135deg, var(--cp) 0%, var(--cp-hover) 100%);
    color: white;
    border: none;
    font-family: 'Inter', sans-serif;
    font-weight: 700;
    font-size: 13.5px;
    padding: 10px 22px;
    border-radius: 12px;
    cursor: pointer;
    transition: all 0.25s cubic-bezier(0.16,1,0.3,1);
    box-shadow: 0 4px 14px rgba(var(--cp-rgb),0.3);
    white-space: nowrap;
    outline: none;
    flex-shrink: 0;
    letter-spacing: -0.1px;
  }
  .ch-cta:hover {
    box-shadow: 0 0 20px rgba(var(--cp-rgb), 0.5);
    transform: translateY(-1px);
  }
  .ch-login-btn {
    background: rgba(255, 255, 255, 0.05);
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.08);
    font-family: 'Inter', sans-serif;
    font-weight: 700;
    font-size: 13.5px;
    padding: 10px 22px;
    border-radius: 12px;
    cursor: pointer;
    transition: all 0.2s ease;
    white-space: nowrap;
    outline: none;
    flex-shrink: 0;
    letter-spacing: -0.1px;
  }
  .ch-login-btn:hover {
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.2);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }

  /* ── MAIN ── */
  .cm { flex: 1; }

  /* ── PAGE SECTIONS ── */
  .page-section {
    max-width: 1200px;
    margin: 0 auto;
    padding: 80px 32px;
  }
  .page-section-wide {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 32px 80px;
  }

  /* ── PAGE TITLES ── */
  .page-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: rgba(var(--cp-rgb),0.12);
    color: #ffffff;
    border: 1px solid rgba(var(--cp-rgb),0.3);
    padding: 6px 16px;
    border-radius: 99px;
    font-size: 11.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    margin-bottom: 24px;
    box-shadow: 0 2px 10px rgba(var(--cp-rgb), 0.1);
  }
  .page-title {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(38px, 5vw, 56px);
    font-weight: 900;
    color: #ffffff;
    line-height: 1.1;
    letter-spacing: -1.5px;
    margin-bottom: 20px;
  }
  .page-title-grad {
    background: linear-gradient(135deg, #ffffff 0%, var(--cp-hover) 50%, #c084fc 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .page-subtitle {
    font-size: 17px;
    color: var(--text-muted);
    line-height: 1.65;
    max-width: 640px;
    font-weight: 400;
  }
  .page-subtitle.wide { max-width: 760px; }

  /* ── CARDS / GLASS PANELS ── */
  .card {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 24px;
    padding: 40px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
  }
  .card:hover {
    background: var(--bg-card-hover);
    box-shadow: 0 15px 40px rgba(var(--cp-rgb), 0.15);
    transform: translateY(-4px);
    border-color: var(--border-hover);
  }
  .card-sm {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 20px;
    padding: 28px 32px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
  }
  .card-flat {
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid rgba(255, 255, 255, 0.05);
    border-radius: 20px;
    padding: 32px;
  }

  /* ── GRIDS ── */
  .g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
  .g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; }
  .g4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; }

  @media (max-width: 1024px) {
    .g4 { grid-template-columns: 1fr 1fr; }
    .g3 { grid-template-columns: 1fr 1fr; }
  }
  @media (max-width: 768px) {
    .g2, .g3, .g4 { grid-template-columns: 1fr; gap: 20px; }
  }

  /* ── BUTTONS ── */
  .btn-p {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: linear-gradient(135deg, var(--cp) 0%, var(--cp-hover) 100%);
    color: white;
    border: none;
    font-family: 'Inter', sans-serif;
    font-weight: 700;
    font-size: 14px;
    padding: 13px 28px;
    border-radius: 14px;
    cursor: pointer;
    transition: all 0.25s cubic-bezier(0.16,1,0.3,1);
    box-shadow: 0 4px 14px rgba(var(--cp-rgb),0.3);
    outline: none;
    letter-spacing: -0.1px;
    text-decoration: none;
  }
  .btn-p:hover {
    box-shadow: 0 0 25px rgba(var(--cp-rgb),0.45);
    transform: translateY(-2px);
  }
  .btn-p:active { transform: translateY(0); }
  .btn-p.lg { padding: 16px 36px; font-size: 15px; border-radius: 16px; }

  .btn-s {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: rgba(255, 255, 255, 0.05);
    color: var(--text-main);
    border: 1px solid rgba(255, 255, 255, 0.08);
    font-family: 'Inter', sans-serif;
    font-weight: 700;
    font-size: 14px;
    padding: 13px 28px;
    border-radius: 14px;
    cursor: pointer;
    transition: all 0.2s ease;
    outline: none;
    letter-spacing: -0.1px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }
  .btn-s:hover {
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.2);
    color: #ffffff;
  }
  .btn-s.lg { padding: 16px 36px; font-size: 15px; border-radius: 16px; }

  .btn-ghost {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: none;
    border: none;
    color: var(--text-muted);
    font-family: 'Inter', sans-serif;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
    padding: 0;
    outline: none;
    transition: color 0.15s;
  }
  .btn-ghost:hover { color: #ffffff; }

  /* ── FORMS ── */
  .field-label {
    display: block;
    font-size: 11px;
    font-weight: 800;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 1.5px;
    margin-bottom: 8px;
  }
  .field-input {
    width: 100%;
    box-sizing: border-box;
    background-color: rgba(13, 18, 33, 0.8);
    border: 1.5px solid rgba(255, 255, 255, 0.08);
    color: #ffffff;
    padding: 13px 16px;
    font-family: 'Inter', sans-serif;
    font-size: 14.5px;
    font-weight: 500;
    border-radius: 12px;
    transition: all 0.2s ease;
    outline: none;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }
  .field-input:focus {
    border-color: var(--cp);
    background-color: rgba(13, 18, 33, 0.95);
    box-shadow: 0 0 15px rgba(var(--cp-rgb),0.3);
  }
  .field-input::placeholder { color: var(--text-dark); }
  
  select.field-input {
    appearance: none;
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>");
    background-repeat: no-repeat;
    background-position: right 14px center;
    background-size: 16px;
    padding-right: 40px;
  }

  /* ── ICON BOX ── */
  .icon-box {
    width: 52px;
    height: 52px;
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(var(--cp-rgb),0.15);
    color: #ffffff;
    margin-bottom: 24px;
    flex-shrink: 0;
    border: 1px solid rgba(var(--cp-rgb),0.3);
  }
  .icon-box.teal { background: rgba(6,182,212,0.15); color: #22d3ee; border-color: rgba(6,182,212,0.3); }
  .icon-box.violet { background: rgba(139,92,246,0.15); color: #c084fc; border-color: rgba(139,92,246,0.3); }
  .icon-box.emerald { background: rgba(16,185,129,0.15); color: #34d399; border-color: rgba(16,185,129,0.3); }

  /* ── SECTION DIVIDER ── */
  .sdiv {
    border: none;
    border-top: 1px solid rgba(255, 255, 255, 0.06);
    margin: 0;
  }

  /* ── HERO SECTION ── */
  .hero-layout-grid {
    display: grid;
    grid-template-columns: 1.2fr 1fr;
    gap: 48px;
    align-items: center;
    padding: 30px 32px 80px;
    max-width: 1200px;
    margin: 0 auto;
  }
  @media (max-width: 991px) {
    .hero-layout-grid {
      grid-template-columns: 1fr;
      text-align: center;
      padding: 30px 24px 40px;
    }
  }

  .hero-content {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }
  @media (max-width: 991px) {
    .hero-content {
      align-items: center;
    }
  }

  .hero-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.06);
    padding: 7px 18px;
    border-radius: 99px;
    font-size: 11.5px;
    font-weight: 700;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 1.2px;
    margin-bottom: 28px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }
  .hero-badge-dot {
    width: 8px;
    height: 8px;
    background: var(--cp);
    border-radius: 50%;
    display: block;
    box-shadow: 0 0 10px var(--cp);
    animation: pulsedot 2s ease-in-out infinite;
  }
  @keyframes pulsedot {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.4; transform: scale(0.8); }
  }
  .hero-h1 {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(30px, 4vw, 48px);
    font-weight: 900;
    color: #ffffff;
    line-height: 1.15;
    letter-spacing: -1.2px;
    margin-bottom: 24px;
    text-align: left;
  }
  @media (max-width: 991px) {
    .hero-h1 {
      text-align: center;
    }
  }
  .hero-h1 em {
    font-style: normal;
    background: linear-gradient(135deg, var(--cp-hover) 0%, #c084fc 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .hero-sub {
    font-size: clamp(16px, 1.8vw, 19px);
    color: var(--text-muted);
    margin-bottom: 40px;
    line-height: 1.6;
    font-weight: 400;
    text-align: left;
  }
  @media (max-width: 991px) {
    .hero-sub {
      text-align: center;
      margin-left: auto;
      margin-right: auto;
    }
  }
  .hero-actions {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
  }

  /* ── Interactive Neural Graph ── */
  .hero-visual {
    display: flex;
    justify-content: center;
    align-items: center;
    position: relative;
    background: radial-gradient(circle at center, rgba(13, 18, 33, 0.95) 0%, rgba(7, 9, 19, 0.98) 100%);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 20px;
    padding: 20px;
    box-shadow: 
      0 12px 30px rgba(0, 0, 0, 0.35),
      inset 0 0 20px rgba(var(--cp-rgb), 0.15);
    overflow: hidden;
    max-width: 320px;
    width: 100%;
    margin: 0 auto;
    aspect-ratio: 1 / 1;
  }
  .hero-visual::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at center, rgba(var(--cp-rgb), 0.15) 0%, transparent 70%);
    pointer-events: none;
    z-index: 0;
  }
  .neural-svg {
    width: 100%;
    max-width: 260px;
    height: auto;
    filter: drop-shadow(0 0 20px rgba(var(--cp-rgb), 0.15));
    position: relative;
    z-index: 1;
  }
  .rotating-text {
    transform-origin: 200px 200px;
    animation: rotateCircleText 32s linear infinite;
    text-transform: uppercase;
    font-family: 'Outfit', sans-serif;
  }
  @keyframes rotateCircleText {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  .neural-node {
    fill: #0d1222;
    stroke: var(--cp);
    stroke-width: 2.5;
    transition: all 0.3s;
  }
  .neural-node-center {
    fill: #c084fc;
    stroke: #ffffff;
    stroke-width: 2;
    filter: drop-shadow(0 0 6px #c084fc);
  }
  .neural-node:hover {
    fill: var(--cp);
    cursor: pointer;
    filter: drop-shadow(0 0 10px var(--cp));
  }
  .neural-link {
    stroke: rgba(255, 255, 255, 0.08);
    stroke-width: 1.5;
    stroke-dasharray: 4, 4;
    animation: drawLine 30s linear infinite;
  }
  .neural-link-active {
    stroke: url(#grad-vaultsphere);
    stroke-width: 2;
    stroke-dasharray: 120;
    stroke-dashoffset: 120;
    animation: pulseLink 4s cubic-bezier(0.4, 0, 0.2, 1) infinite;
  }
  @keyframes pulseLink {
    0% { stroke-dashoffset: 120; opacity: 0.2; }
    50% { opacity: 0.9; }
    100% { stroke-dashoffset: -120; opacity: 0.2; }
  }

  /* ── STATS STRIP ── */
  .stats-strip {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 24px;
    margin-bottom: 64px;
  }
  .stat-item {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 20px;
    padding: 32px 28px;
    text-align: center;
    backdrop-filter: blur(20px);
    transition: all 0.3s ease;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  }
  .stat-item:hover {
    transform: translateY(-4px);
    background: var(--bg-card-hover);
    box-shadow: 0 10px 30px rgba(var(--cp-rgb), 0.15);
    border-color: var(--border-hover);
  }
  .stat-num {
    font-family: 'Outfit', sans-serif;
    font-size: 44px;
    font-weight: 900;
    color: #ffffff;
    display: block;
    letter-spacing: -1.5px;
    line-height: 1;
    margin-bottom: 8px;
    background: linear-gradient(135deg, #ffffff 0%, var(--cp-hover) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .stat-lbl {
    font-size: 11.5px;
    font-weight: 700;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 1.5px;
  }

  /* ── PROP CARD ── */
  .prop-grid {
    display: grid;
    grid-template-columns: 1.2fr 1fr;
    gap: 56px;
    align-items: center;
  }
  @media (max-width: 991px) {
    .prop-grid {
      grid-template-columns: 1fr;
      gap: 40px;
    }
  }
  .prop-h2 {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(28px, 3.5vw, 42px);
    font-weight: 900;
    color: #ffffff;
    letter-spacing: -1px;
    line-height: 1.1;
    margin-bottom: 20px;
  }
  .prop-desc {
    font-size: 15.5px;
    color: var(--text-muted);
    line-height: 1.72;
    margin-bottom: 32px;
  }
  .check-list { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 16px; }
  .check-item {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    font-size: 15px;
    font-weight: 600;
    color: var(--text-muted);
  }
  .check-icon {
    width: 22px;
    height: 22px;
    background: rgba(56, 189, 248, 0.15);
    color: #38bdf8;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-top: 1px;
    font-size: 11px;
    font-weight: 900;
    border: 1px solid rgba(16,185,129,0.3);
  }
  .banner-frame {
    aspect-ratio: 4/3;
    border-radius: 20px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.06);
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
    background: #0d1222;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .banner-frame img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .banner-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 32px;
    text-align: center;
    color: var(--text-dark);
  }

  /* ── SERVICE CARD ── */
  .svc-card {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 22px;
    padding: 36px 32px;
    transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
    backdrop-filter: blur(20px);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.2);
  }
  .svc-card:hover {
    transform: translateY(-6px);
    background: var(--bg-card-hover);
    border-color: var(--border-hover);
    box-shadow: 0 20px 48px rgba(var(--cp-rgb), 0.15);
  }
  .svc-title {
    font-family: 'Outfit', sans-serif;
    font-size: 18.5px;
    font-weight: 800;
    color: #ffffff;
    margin: 0 0 10px;
    letter-spacing: -0.2px;
  }
  .svc-desc {
    font-size: 14px;
    color: var(--text-muted);
    line-height: 1.65;
    margin: 0;
  }

  /* ── CAREERS / FILTERS ── */
  .search-bar {
    background: rgba(13, 18, 33, 0.55);
    border: 1px solid rgba(255, 255, 255, 0.05);
    border-radius: 18px;
    padding: 20px 24px;
    display: flex;
    gap: 16px;
    margin-bottom: 36px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.25);
    backdrop-filter: blur(20px);
    flex-wrap: wrap;
  }
  .search-input-wrap { position: relative; flex: 1; min-width: 200px; }
  .search-icon {
    position: absolute;
    left: 14px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--text-dark);
    pointer-events: none;
  }
  .search-input-wrap .field-input { padding-left: 16px; }

  /* ── JOB CARD ── */
  .job-row {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 20px;
    padding: 28px 36px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
    backdrop-filter: blur(20px);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  }
  @media (max-width: 768px) {
    .job-row {
      flex-direction: column;
      align-items: flex-start;
      padding: 24px;
    }
  }
  .job-row:hover {
    transform: translateY(-3px);
    background: var(--bg-card-hover);
    border-color: var(--border-hover);
    box-shadow: 0 14px 40px rgba(var(--cp-rgb), 0.15);
  }
  .job-title {
    font-family: 'Outfit', sans-serif;
    font-size: 20px;
    font-weight: 800;
    color: #ffffff;
    margin: 0 0 6px;
    letter-spacing: -0.3px;
  }
  .job-meta {
    font-size: 13.5px;
    color: var(--text-muted);
    font-weight: 500;
    margin-bottom: 12px;
  }
  .skill-pill {
    display: inline-flex;
    padding: 4px 11px;
    border-radius: 8px;
    font-size: 11px;
    font-weight: 700;
    background: rgba(var(--cp-rgb),0.12);
    color: #ffffff;
    border: 1px solid rgba(var(--cp-rgb),0.25);
  }
  .type-badge {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 6px;
    font-size: 10px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: var(--text-muted);
  }
  .job-salary {
    font-family: 'Outfit', sans-serif;
    font-size: 17px;
    font-weight: 800;
    color: #ffffff;
    letter-spacing: -0.3px;
    white-space: nowrap;
  }
  .job-view-btn {
    background: none;
    border: none;
    color: #ffffff;
    font-family: 'Inter', sans-serif;
    font-weight: 700;
    font-size: 13.5px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 5px;
    outline: none;
    padding: 0;
    transition: all 0.15s;
    white-space: nowrap;
  }
  .job-view-btn:hover { color: var(--cp-hover); gap: 8px; }

  /* ── JOB DETAIL ── */
  .back-btn {
    background: none;
    border: none;
    color: var(--text-muted);
    font-family: 'Inter', sans-serif;
    font-weight: 700;
    font-size: 13.5px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 36px;
    outline: none;
    padding: 0;
    transition: color 0.15s;
  }
  .back-btn:hover { color: #ffffff; }
  .jd-title {
    font-family: 'Outfit', sans-serif;
    font-size: clamp(28px, 4vw, 42px);
    font-weight: 900;
    color: #ffffff;
    letter-spacing: -1px;
    line-height: 1.15;
    margin: 0 0 16px;
  }
  .jd-meta-row {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
    color: var(--text-muted);
    font-size: 14.5px;
    font-weight: 600;
  }
  .jd-meta-item { display: flex; align-items: center; gap: 8px; }
  .sec-title {
    font-family: 'Outfit', sans-serif;
    font-size: 20px;
    font-weight: 800;
    color: #ffffff;
    margin: 0 0 16px;
    letter-spacing: -0.3px;
  }
  .sec-text {
    font-size: 15.5px;
    color: var(--text-muted);
    line-height: 1.78;
  }
  .bullet-list { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .bullet-list li {
    position: relative;
    padding-left: 24px;
    font-size: 15px;
    color: var(--text-muted);
    line-height: 1.65;
  }
  .bullet-list li::before {
    content: '';
    position: absolute;
    left: 6px;
    top: 9px;
    width: 6px;
    height: 6px;
    background: var(--cp);
    border-radius: 50%;
    box-shadow: 0 0 6px var(--cp);
  }

  /* ── APPLY FORM ── */
  .apply-card {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 24px;
    padding: 48px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    position: relative;
    overflow: hidden;
  }
  .apply-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 5px;
    height: 100%;
    background: linear-gradient(180deg, var(--cp) 0%, #c084fc 100%);
    border-radius: 24px 0 0 24px;
  }
  .upload-zone {
    border: 1.5px dashed rgba(255, 255, 255, 0.15);
    background: rgba(13, 18, 33, 0.45);
    border-radius: 14px;
    padding: 14px 20px;
    cursor: pointer;
    position: relative;
    transition: all 0.25s ease;
    display: flex;
    align-items: center;
    gap: 14px;
    text-align: left;
    border-color: rgba(var(--cp-rgb), 0.3);
  }
  .upload-zone:hover {
    border-color: var(--cp);
    background: rgba(var(--cp-rgb),0.06);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  }
  .upload-zone input[type="file"] {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
    z-index: 10;
  }
  .upload-icon {
    color: var(--cp);
    flex-shrink: 0;
    transition: transform 0.2s;
  }
  .upload-zone:hover .upload-icon {
    transform: translateY(-2px);
  }
  .upload-title {
    font-size: 14px;
    font-weight: 700;
    color: var(--text-main);
    margin: 0;
  }
  .upload-subtitle {
    font-size: 11.5px;
    color: var(--text-muted);
    margin: 2px 0 0;
    font-weight: 500;
  }
  .upload-btn-placeholder {
    font-size: 12.5px;
    background: rgba(255, 255, 255, 0.05);
    padding: 6px 14px;
    border-radius: 8px;
    color: var(--text-muted);
    font-weight: 600;
    border: 1px solid rgba(255, 255, 255, 0.08);
    flex-shrink: 0;
    transition: all 0.2s;
  }
  .upload-zone:hover .upload-btn-placeholder {
    background: rgba(var(--cp-rgb), 0.15);
    color: var(--cp);
    border-color: rgba(var(--cp-rgb), 0.25);
  }

  /* Selected file display card */
  .file-preview-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: rgba(var(--cp-rgb), 0.08);
    border: 1.5px solid rgba(var(--cp-rgb), 0.2);
    border-radius: 14px;
    padding: 14px 18px;
    margin-top: 4px;
    animation: fileCardIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  }
  @keyframes fileCardIn {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .file-preview-info {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }
  .file-preview-icon {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background: rgba(var(--cp-rgb), 0.15);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--cp);
    flex-shrink: 0;
  }
  .file-preview-details {
    display: flex;
    flex-direction: column;
    text-align: left;
    min-width: 0;
  }
  .file-preview-name {
    font-size: 14px;
    font-weight: 700;
    color: var(--text-main);
    max-width: 320px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .file-preview-size {
    font-size: 11.5px;
    color: var(--text-muted);
    font-weight: 500;
    margin-top: 2px;
  }
  .file-preview-remove {
    background: none;
    border: none;
    color: #ef4444;
    cursor: pointer;
    padding: 6px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
    flex-shrink: 0;
    margin-left: 8px;
  }
  .file-preview-remove:hover {
    background: rgba(239, 68, 68, 0.1);
    color: #f87171;
  }

  /* ── SUCCESS STATES ── */
  .success-box {
    background: rgba(16,185,129,0.06);
    border: 1.5px solid rgba(16,185,129,0.25);
    border-radius: 20px;
    padding: 48px 36px;
    text-align: center;
  }
  .success-icon {
    width: 60px;
    height: 60px;
    background: rgba(16,185,129,0.15);
    color: #34d399;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 20px;
    font-size: 24px;
    font-weight: 900;
    border: 1px solid rgba(16,185,129,0.3);
  }
  .success-title {
    font-family: 'Outfit', sans-serif;
    font-size: 24px;
    font-weight: 800;
    color: #34d399;
    margin: 0 0 12px;
  }
  .success-desc {
    font-size: 15px;
    color: var(--text-muted);
    line-height: 1.6;
    max-width: 440px;
    margin: 0 auto 28px;
  }

  /* ── CONTACT ── */
  .contact-info-item { display: flex; gap: 16px; align-items: flex-start; }
  .contact-icon {
    width: 42px;
    height: 42px;
    border-radius: 12px;
    background: rgba(var(--cp-rgb),0.12);
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border: 1px solid rgba(var(--cp-rgb),0.25);
  }

  /* ── FOOTER ── */
  .cf {
    background: rgba(7, 9, 19, 0.85);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-top: 1px solid rgba(255, 255, 255, 0.06);
    padding: 80px 32px 40px;
    margin-top: auto;
  }
  .cf-inner { max-width: 1200px; margin: 0 auto; }
  .cf-grid {
    display: grid;
    grid-template-columns: 1.4fr 1fr 1fr 1fr;
    gap: 56px;
    margin-bottom: 60px;
  }
  @media (max-width: 991px) {
    .cf-grid { grid-template-columns: 1fr 1fr; gap: 40px; }
  }
  @media (max-width: 600px) {
    .cf-grid { grid-template-columns: 1fr; gap: 32px; }
  }
  .cf-brand { font-family: 'Outfit', sans-serif; font-size: 20px; font-weight: 900; color: #ffffff; margin: 0 0 14px; }
  .cf-desc { font-size: 13.5px; color: var(--text-muted); line-height: 1.68; margin: 0; }
  .cf-col-title {
    font-size: 11px;
    font-weight: 800;
    color: #ffffff;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    margin: 0 0 20px;
  }
  .cf-links { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .cf-link-btn {
    background: none;
    border: none;
    color: var(--text-muted);
    font-family: 'Inter', sans-serif;
    font-weight: 600;
    font-size: 13.5px;
    cursor: pointer;
    padding: 0;
    text-align: left;
    transition: color 0.15s;
    outline: none;
  }
  .cf-link-btn:hover { color: #ffffff; }
  .cf-link-static { font-size: 13.5px; color: var(--text-muted); line-height: 1.5; }
  .cf-social { display: flex; gap: 14px; flex-wrap: wrap; }
  .cf-social-a {
    font-size: 13.5px;
    font-weight: 700;
    color: var(--text-muted);
    text-decoration: none;
    transition: color 0.15s;
  }
  .cf-social-a:hover { color: #ffffff; }
  .cf-bottom {
    border-top: 1px solid rgba(255, 255, 255, 0.06);
    padding-top: 32px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12.5px;
    color: var(--text-dark);
    font-weight: 600;
    flex-wrap: wrap;
    gap: 16px;
  }
  .cf-bottom-links { display: flex; gap: 20px; }
  .cf-bottom-a { color: var(--text-dark); text-decoration: none; transition: color 0.15s; }
  .cf-bottom-a:hover { color: #ffffff; }

  /* ── ANIMATIONS ── */
  @keyframes fadeSlideUp {
    from { opacity: 0; transform: translateY(20px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .anim-in { animation: fadeSlideUp 0.5s cubic-bezier(0.16,1,0.3,1) forwards; }
  .anim-in-d1 { animation-delay: 0.05s; }
  .anim-in-d2 { animation-delay: 0.1s; }
  .anim-in-d3 { animation-delay: 0.18s; }

  /* ── MISC ── */
  .logo-fallback {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: linear-gradient(135deg, var(--cp) 0%, #3b82f6 100%);
    color: white;
    font-family: 'Outfit', sans-serif;
    font-weight: 900;
    font-size: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 14px rgba(var(--cp-rgb),0.3);
  }
  .hover-lift { transition: all 0.3s cubic-bezier(0.16,1,0.3,1); }
  .hover-lift:hover { transform: translateY(-4px); }

  .err-alert {
    padding: 14px 18px;
    background: rgba(239, 68, 68, 0.1);
    border: 1px solid rgba(239, 68, 68, 0.3);
    border-radius: 12px;
    color: #fca5a5;
    font-size: 13.5px;
    font-weight: 600;
  }

  /* ── LOADING SKELETON ── */
  .skel {
    background: linear-gradient(90deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.02) 100%);
    background-size: 200% 100%;
    animation: skelshine 1.4s ease-in-out infinite;
    border-radius: 8px;
  }
  @keyframes skelshine {
    0% { background-position: 200% center; }
    100% { background-position: -200% center; }
  }

  /* ── INLINE SPACING ── */
  .mt-4 { margin-top: 4px; }
  .mt-6 { margin-top: 6px; }
  .mt-8 { margin-top: 8px; }
  .mt-12 { margin-top: 12px; }
  .mt-16 { margin-top: 16px; }
  .mt-20 { margin-top: 20px; }
  .mt-24 { margin-top: 24px; }
  .mt-32 { margin-top: 32px; }
  .mt-40 { margin-top: 40px; }
  .mt-48 { margin-top: 48px; }
  .mb-4 { margin-bottom: 4px; }
  .mb-8 { margin-bottom: 8px; }
  .mb-12 { margin-bottom: 12px; }
  .mb-16 { margin-bottom: 16px; }
  .mb-20 { margin-bottom: 20px; }
  .mb-24 { margin-bottom: 24px; }
  .mb-32 { margin-bottom: 32px; }
  .mb-40 { margin-bottom: 40px; }
  .mb-48 { margin-bottom: 48px; }
  .mb-56 { margin-bottom: 56px; }
  .mb-64 { margin-bottom: 64px; }
  .gap-8 { gap: 8px; }
  .gap-10 { gap: 10px; }
  .gap-12 { gap: 12px; }
  .gap-16 { gap: 16px; }
  .gap-20 { gap: 20px; }
  .gap-24 { gap: 24px; }
  .gap-32 { gap: 32px; }
  .gap-40 { gap: 40px; }
  .gap-48 { gap: 48px; }
  .flex { display: flex; }
  .flex-col { flex-direction: column; }
  .items-center { align-items: center; }
  .items-start { align-items: flex-start; }
  .justify-between { justify-content: space-between; }
  .justify-center { justify-content: center; }
  .flex-wrap { flex-wrap: wrap; }
  .flex-1 { flex: 1; }
  .flex-shrink-0 { flex-shrink: 0; }
  .w-full { width: 100%; }
  .text-center { text-align: center; }

  /* ── Light Theme Overrides ── */
  .theme-light {
    --bg-dark: #f0f9ff;
    --bg-card: rgba(255, 255, 255, 0.7);
    --bg-card-hover: rgba(255, 255, 255, 0.95);
    --border-color: rgba(37, 99, 235, 0.08);
    --border-hover: rgba(37, 99, 235, 0.25);
    --text-main: #0f172a;
    --text-muted: #475569;
    --text-dark: #64748b;
    --title-color: #0f172a;
    --skill-bg: rgba(37, 99, 235, 0.05);
    --skill-border: rgba(37, 99, 235, 0.15);
  }

  .cw.theme-light {
    color: var(--text-main);
    background: transparent !important;
  }

  /* Ambient glowing light waves background matching reference exactly */
  .cw.theme-light::before {
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 900' preserveAspectRatio='none'><style>.w{filter:drop-shadow(-6px 10px 14px rgba(0,0,0,0.025));}</style><rect width='100%' height='100%' fill='%23ffffff'/><path class='w' d='M -100 -100 C 150 150, 400 350, 800 480 C 1100 560, 1350 620, 1600 640 L 1600 -100 Z' fill='%23f9fafb'/><path class='w' d='M -100 -100 C 100 100, 350 280, 700 390 C 1000 460, 1300 510, 1600 520 L 1600 -100 Z' fill='%23fbfbfb'/><path class='w' d='M -100 -100 C 50 50, 250 200, 550 280 C 800 340, 1150 380, 1600 390 L 1600 -100 Z' fill='%23ffffff'/></svg>");
    background-size: cover;
    background-position: center;
    background-attachment: fixed;
  }

  /* Header overrides */
  .theme-light .ch {
    background: rgba(255, 255, 255, 0.7);
    border-bottom: 1px solid rgba(37, 99, 235, 0.08);
    box-shadow: 0 4px 30px rgba(15, 23, 42, 0.03);
  }
  .theme-light .ch-logo-name {
    color: #0f172a;
  }
  .theme-light .ch-nav-btn {
    color: var(--text-muted);
  }
  .theme-light .ch-nav-btn:hover {
    color: #0f172a;
    background: rgba(15, 23, 42, 0.05);
  }
  .theme-light .ch-nav-btn.active {
    color: var(--cp);
    background: rgba(37, 99, 235, 0.12);
    border-color: rgba(37, 99, 235, 0.25);
  }

  /* Text & Heading colors */
  .theme-light .hero-h1,
  .theme-light .page-title,
  .theme-light .prop-h2,
  .theme-light .svc-title,
  .theme-light .job-title,
  .theme-light .jd-title,
  .theme-light .sec-title,
  .theme-light .success-title {
    color: #0f172a;
  }

  /* Text gradient overrides */
  .theme-light .hero-h1 em,
  .theme-light .page-title-grad {
    background: linear-gradient(135deg, var(--cp) 0%, #7c3aed 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  /* Cards & stats */
  .theme-light .card,
  .theme-light .card-sm {
    box-shadow: 0 10px 30px rgba(15, 23, 42, 0.04);
  }
  .theme-light .card:hover,
  .theme-light .card-sm:hover {
    box-shadow: 0 15px 40px rgba(37, 99, 235, 0.08);
  }
  .theme-light .card-flat {
    background: rgba(15, 23, 42, 0.03);
    border-color: rgba(15, 23, 42, 0.08);
  }
  .theme-light .stat-item {
    box-shadow: 0 4px 20px rgba(15, 23, 42, 0.03);
  }
  .theme-light .stat-num {
    background: linear-gradient(135deg, #0f172a 0%, var(--cp) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }


  /* Form & search overrides */
  .theme-light .search-bar {
    background: rgba(255, 255, 255, 0.55);
    border-color: rgba(37, 99, 235, 0.08);
    box-shadow: 0 8px 32px rgba(15, 23, 42, 0.04);
  }
  .theme-light .field-input {
    background-color: rgba(255, 255, 255, 0.8);
    border-color: rgba(15, 23, 42, 0.1);
    color: #0f172a;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.02);
  }
  .theme-light .field-input:focus {
    background-color: #ffffff;
    border-color: var(--cp);
    box-shadow: 0 0 15px rgba(37, 99, 235, 0.15);
  }
  .theme-light .field-input::placeholder {
    color: #94a3b8;
  }
  .theme-light select.field-input {
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>");
    background-repeat: no-repeat;
    background-position: right 14px center;
    background-size: 16px;
  }

  /* Badges & Pills */
  .theme-light .hero-badge {
    background: rgba(37, 99, 235, 0.06);
    border-color: rgba(37, 99, 235, 0.12);
    color: var(--cp);
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.03);
  }
  .theme-light .page-eyebrow {
    background: rgba(37, 99, 235, 0.06);
    border-color: rgba(37, 99, 235, 0.15);
    color: var(--cp);
    box-shadow: 0 2px 10px rgba(37, 99, 235, 0.03);
  }
  .theme-light .type-badge {
    background: rgba(37, 99, 235, 0.06);
    border-color: rgba(37, 99, 235, 0.12);
    color: var(--cp);
  }
  .theme-light .skill-pill {
    background: rgba(37, 99, 235, 0.06);
    border-color: rgba(37, 99, 235, 0.15);
    color: var(--cp);
  }

  /* Lists & text elements */
  .theme-light .check-icon {
    background: rgba(56, 189, 248, 0.1);
    border-color: rgba(56, 189, 248, 0.2);
  }
  .theme-light .upload-zone {
    border-color: rgba(37, 99, 235, 0.25);
    background: rgba(255, 255, 255, 0.65);
  }
  .theme-light .upload-zone:hover {
    border-color: var(--cp);
    background: rgba(37, 99, 235, 0.04);
  }
  .theme-light .upload-btn-placeholder {
    background: rgba(15, 23, 42, 0.03);
    border-color: rgba(15, 23, 42, 0.06);
    color: #475569;
  }
  .theme-light .upload-zone:hover .upload-btn-placeholder {
    background: rgba(37, 99, 235, 0.06);
    color: var(--cp);
    border-color: rgba(37, 99, 235, 0.15);
  }
  .theme-light .file-preview-card {
    background: rgba(37, 99, 235, 0.05);
    border-color: rgba(37, 99, 235, 0.15);
  }
  .theme-light .file-preview-icon {
    background: rgba(37, 99, 235, 0.08);
    color: var(--cp);
  }
  .theme-light .success-box {
    background: rgba(16, 185, 129, 0.03);
    border-color: rgba(16, 185, 129, 0.15);
  }
  .theme-light .contact-icon {
    background: rgba(37, 99, 235, 0.06);
    border-color: rgba(37, 99, 235, 0.15);
    color: var(--cp);
  }

  /* Dark Footer for Light Theme */
  .theme-light .cf {
    background: #0b0f19;
    border-top: 1px solid rgba(255, 255, 255, 0.06);
    --text-main: #f8fafc;
    --text-muted: #94a3b8;
    --text-dark: #64748b;
  }
  .theme-light .cf-bottom {
    border-top-color: rgba(255, 255, 255, 0.06);
  }

  /* Secondary Buttons */
  .theme-light .btn-s {
    background: rgba(255, 255, 255, 0.6);
    border-color: rgba(37, 99, 235, 0.15);
    color: var(--text-main);
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.03);
  }
  .theme-light .btn-s:hover {
    background: rgba(255, 255, 255, 0.9);
    border-color: var(--cp);
    color: var(--cp);
  }
  .theme-light .btn-ghost:hover {
    color: var(--cp);
  }
  .theme-light .job-view-btn {
    color: var(--text-muted);
  }
  .theme-light .job-view-btn:hover {
    color: var(--cp);
  }
  .theme-light .back-btn:hover {
    color: var(--cp);
  }
  .theme-light .sdiv {
    border-top: 1px solid rgba(37, 99, 235, 0.08);
  }
  .theme-light::-webkit-scrollbar-track {
    background: #f0f9ff;
  }

  /* ── SUB NAV STRIP ── */
  .sub-nav-strip {
    background: rgba(13, 18, 33, 0.65);
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    z-index: 100;
    position: relative;
  }
  .sub-nav-inner {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 32px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 40px;
  }
  .sub-nav-item {
    font-family: 'Inter', sans-serif;
    font-weight: 600;
    font-size: 14px;
    color: var(--text-muted);
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 13px 0;
    transition: all 0.2s ease;
    border-bottom: 2px solid transparent;
    background: none;
    border: none;
    outline: none;
  }
  .sub-nav-item:hover {
    color: #ffffff;
  }
  .sub-nav-item.active {
    color: #ffffff;
    border-bottom: 2px solid #ffffff;
  }
  .sub-nav-dropdown {
    position: absolute;
    top: 46px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(15, 22, 42, 0.95);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 16px;
    padding: 18px;
    width: 320px;
    box-shadow: 0 20px 40px rgba(0,0,0,0.5);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    display: flex;
    flex-direction: column;
    gap: 12px;
    z-index: 150;
    animation: dropdownFadeIn 0.2s cubic-bezier(0.16,1,0.3,1);
  }
  @keyframes dropdownFadeIn {
    from { opacity: 0; transform: translate(-50%, 8px); }
    to { opacity: 1; transform: translate(-50%, 0); }
  }
  .sub-nav-dropdown-title {
    font-size: 11px;
    font-weight: 800;
    color: #ffffff;
    text-transform: uppercase;
    letter-spacing: 1.2px;
    margin-bottom: 4px;
    opacity: 0.6;
  }
  .sub-nav-dropdown-link {
    font-size: 13px;
    color: var(--text-muted);
    text-decoration: none;
    transition: all 0.15s;
    display: block;
    padding: 6px 8px;
    border-radius: 8px;
  }
  .sub-nav-dropdown-link:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.04);
    transform: translateX(4px);
  }
  .sub-nav-dropdown-desc {
    font-size: 11px;
    color: var(--text-dark);
    line-height: 1.35;
    margin-top: 2px;
  }

  /* Sub nav light theme overrides */
  .theme-light .sub-nav-strip {
    background: rgba(255, 255, 255, 0.85);
    border-bottom: 1px solid rgba(37, 99, 235, 0.08);
  }
  .theme-light .sub-nav-item {
    color: #475569;
  }
  .theme-light .sub-nav-item:hover,
  .theme-light .sub-nav-item.active {
    color: var(--cp);
  }
  .theme-light .sub-nav-item.active {
    border-bottom-color: var(--cp);
  }
  .theme-light .sub-nav-dropdown {
    background: rgba(255, 255, 255, 0.98);
    border-color: rgba(37, 99, 235, 0.12);
    box-shadow: 0 20px 40px rgba(15, 23, 42, 0.08);
  }
  .theme-light .sub-nav-dropdown-title {
    color: var(--cp);
  }
  .theme-light .sub-nav-dropdown-link {
    color: #475569;
  }
  .theme-light .sub-nav-dropdown-link:hover {
    color: var(--cp);
    background: rgba(37, 99, 235, 0.05);
  }
  .theme-light .sub-nav-dropdown-desc {
    color: #64748b;
  }

  /* ── Collapsible Filters & Sidebar ── */
  .careers-layout-grid {
    display: grid;
    grid-template-columns: 2.8fr 1.2fr;
    gap: 40px;
    align-items: start;
    margin-top: 36px;
  }
  @media (max-width: 991px) {
    .careers-layout-grid {
      grid-template-columns: 1fr;
    }
  }

  .filter-sidebar {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 24px;
    padding: 28px 24px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
    backdrop-filter: blur(12px);
  }
  .theme-light .filter-sidebar {
    background: rgba(255, 255, 255, 0.7);
    border-color: rgba(37, 99, 235, 0.08);
    box-shadow: 0 8px 32px rgba(15, 23, 42, 0.03);
  }

  .filter-title {
    font-family: 'Outfit', sans-serif;
    font-size: 13.5px;
    font-weight: 800;
    color: var(--title-color, #ffffff);
    text-transform: uppercase;
    letter-spacing: 1.5px;
    margin-bottom: 20px;
    border-bottom: 1.5px solid var(--border-color);
    padding-bottom: 12px;
  }

  .sidebar-search-wrap {
    display: flex;
    align-items: center;
    position: relative;
    margin-bottom: 20px;
  }
  .sidebar-search-input {
    width: 100%;
    padding: 12px 52px 12px 18px;
    background: rgba(0, 0, 0, 0.25);
    border: 1.5px solid var(--border-color);
    border-radius: 99px;
    color: var(--text-main);
    font-family: inherit;
    font-size: 14px;
    outline: none;
    transition: all 0.25s;
  }
  .theme-light .sidebar-search-input {
    background: rgba(255, 255, 255, 0.85);
    color: #0f172a;
  }
  .sidebar-search-input:focus {
    border-color: var(--cp);
    box-shadow: 0 0 12px rgba(var(--cp-rgb), 0.15);
  }
  .sidebar-search-btn {
    position: absolute;
    right: 4px;
    top: 4px;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: #0076c6;
    border: none;
    color: white;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }
  .sidebar-search-btn:hover {
    background: #008be9;
    transform: scale(1.05);
  }

  .filter-group {
    border-bottom: 1px solid var(--border-color);
    padding: 18px 0;
  }
  .filter-group:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
  .filter-group-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    font-weight: 800;
    color: var(--title-color, #ffffff);
    text-transform: uppercase;
    letter-spacing: 1.2px;
    cursor: pointer;
    user-select: none;
  }
  .filter-group-header svg {
    transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .filter-group-content {
    margin-top: 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    animation: filterSlideIn 0.2s ease-out;
  }
  @keyframes filterSlideIn {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .filter-option {
    background: none;
    border: none;
    color: var(--text-muted);
    font-family: inherit;
    font-size: 13.5px;
    font-weight: 600;
    text-align: left;
    padding: 8px 14px;
    border-radius: 10px;
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
  }
  .filter-option:hover {
    color: var(--title-color, #ffffff);
    background: rgba(255, 255, 255, 0.04);
  }
  .theme-light .filter-option:hover {
    background: rgba(15, 23, 42, 0.04);
    color: var(--cp);
  }
  .filter-option.active {
    color: var(--cp);
    background: rgba(var(--cp-rgb), 0.1);
    font-weight: 700;
  }

  /* ── Premium Job Card List ── */
  .job-code {
    font-size: 12.5px;
    font-weight: 700;
    color: var(--text-dark);
    margin-bottom: 8px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .theme-light .job-code {
    color: #64748b;
  }
  .btn-learn-more {
    background: #0076c6;
    color: white !important;
    border: none;
    font-family: 'Inter', sans-serif;
    font-weight: 700;
    font-size: 13px;
    padding: 12px 28px;
    border-radius: 99px;
    cursor: pointer;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: 0 4px 12px rgba(0, 118, 198, 0.25);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    outline: none;
    text-decoration: none;
  }
  .btn-learn-more:hover {
    background: #008be9;
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(0, 118, 198, 0.4);
  }
  .btn-learn-more:active {
    transform: translateY(0);
  }
  
  .favorite-btn {
    background: none;
    border: none;
    color: var(--text-dark);
    cursor: pointer;
    padding: 8px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
    outline: none;
  }
  .favorite-btn:hover {
    background: rgba(255, 255, 255, 0.05);
    color: #ef4444;
  }
  .theme-light .favorite-btn:hover {
    background: rgba(15, 23, 42, 0.05);
  }
  .favorite-btn.active {
    color: #ef4444;
    animation: heartBeat 0.3s ease-out;
  }
  @keyframes heartBeat {
    0% { transform: scale(1); }
    50% { transform: scale(1.25); }
    100% { transform: scale(1); }
  }
`;

const SUB_NAV_DROPDOWNS = {
  solutions: {
    title: 'Solutions',
    items: [
      { label: 'Enterprise AI Sourcing', desc: 'Find talent using deep intelligence models.' },
      { label: 'High-Volume Screening', desc: 'Screen thousands of applicants in minutes.' },
      { label: 'Global Assessments', desc: 'Scalable sandbox tests and voice evaluation.' },
      { label: 'Custom Integrations', desc: 'Integrates directly with your active ATS.' }
    ]
  },
  products: {
    title: 'Products',
    items: [
      { label: 'AI Recruiter Agent', desc: 'Smarter bots that run initial interviews.' },
      { label: 'Coding Playground', desc: 'Interactive terminals for developer candidates.' },
      { label: 'Voice Screener Pro', desc: 'Automated speaking and communication tests.' },
      { label: 'Dashboard Console', desc: 'Complete recruitment control panel.' }
    ]
  },
  innovations: {
    title: 'Innovations',
    items: [
      { label: 'Deep Match Algorithmic Sourcing', desc: 'Next-gen semantic profile lookup.' },
      { label: 'Voice Tone & Grammar Model', desc: 'Evaluate communication capabilities using NLP.' },
      { label: 'Sandbox Execution Engine', desc: 'Run sandbox compiler rounds securely.' },
      { label: 'Predictive Success Scoring', desc: 'Forecast hire retention using analytics.' }
    ]
  },
  insights: {
    title: 'Insights',
    items: [
      { label: '2026 Sourcing Whitepaper', desc: 'Key insights for technical team acquisition.' },
      { label: 'Talent Acquisition Blog', desc: 'Tips and strategies for modern hiring.' },
      { label: 'Customer Stories', desc: 'How scaling startups use TalentAI.' },
      { label: 'API & Developer Center', desc: 'Integrate custom test suites.' }
    ]
  },
  about: {
    title: 'About',
    items: [
      { label: 'Our Mission & Vision', desc: 'Pioneering technology to empower global teams.', path: '/about' },
      { label: 'Executive Leadership', desc: 'Meet our founders and tech experts.', path: '/about#leadership' },
      { label: 'Press & Media Kit', desc: 'Official announcements and brand assets.', path: '/about#press' },
      { label: 'Global Offices', desc: 'Sourcing talent globally with remote teams.', path: '/about#offices' }
    ]
  },
  careers: {
    title: 'Careers',
    items: [
      { label: 'Open Opportunities', desc: 'Explore active listings and job scopes.', path: '/careers' },
      { label: 'Culture & Benefits', desc: 'Uncapped learning, remote setups, and healthcare.', path: '/careers#culture' },
      { label: 'Internship Programs', desc: 'Paving the future for graduate developers.', path: '/careers#interns' },
      { label: 'Employee Referral System', desc: 'Recommend top talent and secure rewards.', path: '/careers#referrals' }
    ]
  }
};

export default function AppCompany() {
  const [loc, setLoc] = useState(parseLocation());
  const [company, setCompany] = useState(null);
  const [loadingCompany, setLoadingCompany] = useState(true);
  const [errorCompany, setErrorCompany] = useState(null);
  const [activeSubNav, setActiveSubNav] = useState(null);
  const [logoError, setLogoError] = useState(false);

  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [jobsSearch, setJobsSearch] = useState('');
  const [jobsDepartment, setJobsDepartment] = useState('');
  const [jobsType, setJobsType] = useState('');
  const [jobsLocation, setJobsLocation] = useState('');
  const [jobsState, setJobsState] = useState('');
  const [jobsCity, setJobsCity] = useState('');
  const [jobsBusiness, setJobsBusiness] = useState('');

  const [selectedJob, setSelectedJob] = useState(null);
  const [loadingJobDetails, setLoadingJobDetails] = useState(false);
  const [applyForm, setApplyForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    linkedinUrl: '',
    address: '',
    experience: '',
    portfolioUrl: '',
    currentCompany: '',
    additionalDetails: '',
    resume: null
  });
  const [applying, setApplying] = useState(false);
  const [applySuccess, setApplySuccess] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState(null);
  const [applyError, setApplyError] = useState(null);

  const [showApplyForm, setShowApplyForm] = useState(loc.shouldApply || false);
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('talent_ai_favs') || '[]');
    } catch {
      return [];
    }
  });
  const [expandedFilters, setExpandedFilters] = useState({
    category: true,
    location: false,
    stateProvince: false,
    city: false,
    business: false,
    workplace: true
  });

  const toggleFavorite = (jobId) => {
    setFavorites(prev => {
      const next = prev.includes(jobId) ? prev.filter(id => id !== jobId) : [...prev, jobId];
      localStorage.setItem('talent_ai_favs', JSON.stringify(next));
      return next;
    });
  };

  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactSending, setContactSending] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);

  useEffect(() => {
    const h = () => {
      const parsed = parseLocation();
      setLoc(parsed);
      setApplySuccess(false);
      setApplyFeedback(null);
      setApplyError(null);
      setShowApplyForm(parsed.shouldApply || false);
    };
    window.addEventListener('popstate', h);
    return () => window.removeEventListener('popstate', h);
  }, []);

  const navigate = (path) => {
    window.history.pushState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (path.endsWith('/apply')) {
      setShowApplyForm(true);
    } else {
      setShowApplyForm(false);
    }
  };

  useEffect(() => {
    // If the path is a standalone layout, rewrite it to /company/:slug/... URL structure without reload
    const pathname = window.location.pathname;
    if (loc.slug && !pathname.startsWith('/company/')) {
      let targetPath = `/company/${loc.slug}`;
      if (loc.view === 'careers') {
        targetPath += '/careers';
      } else if (loc.view === 'job-details' && loc.jobId) {
        targetPath += `/jobs/${loc.jobId}`;
        if (loc.shouldApply) {
          targetPath += '/apply';
        }
      } else if (loc.view && loc.view !== 'home') {
        targetPath += `/${loc.view}`;
      }
      window.history.replaceState(null, '', targetPath);
    }
  }, [loc]);

  useEffect(() => {
    if (!loc.slug) { setErrorCompany('Invalid company link.'); setLoadingCompany(false); return; }
    
    let isMounted = true;
    let retryTimeout = null;
    let retryCount = 0;

    const loadCompany = () => {
      if (!isMounted) return;
      setLoadingCompany(true);
      setErrorCompany(null);
      
      fetch(`/api/public/company/${loc.slug}`)
        .then(r => { 
          if (!r.ok) {
            if (r.status === 404) {
              throw new Error('Company not found.');
            }
            throw new Error('Server booting up');
          }
          return r.json(); 
        })
        .then(data => {
          if (!isMounted) return;
          setCompany(data);
          setLogoError(false);
          setErrorCompany(null);
          setLoadingCompany(false);
          const p = data.primaryColor || data.brandColor || '#2563eb';
          document.documentElement.style.setProperty('--cp', p);
          const r2 = parseInt(p.slice(1, 3), 16) || 37;
          const g2 = parseInt(p.slice(3, 5), 16) || 99;
          const b2 = parseInt(p.slice(5, 7), 16) || 235;
          document.documentElement.style.setProperty('--cp-rgb', `${r2},${g2},${b2}`);
          document.documentElement.style.setProperty('--cp-hover', p);
        })
        .catch(e => {
          if (!isMounted) return;
          
          if (e.message !== 'Company not found.' && retryCount < 30) {
            retryCount++;
            setErrorCompany(`Connecting to backend server... (Attempt ${retryCount}/30)`);
            const delay = retryCount < 12 ? 400 : 1500;
            retryTimeout = setTimeout(loadCompany, delay);
          } else {
            setErrorCompany(e.message === 'Server booting up' ? 'Backend server unreachable. Please make sure the backend is running.' : e.message);
            setLoadingCompany(false);
          }
        });
    };

    loadCompany();

    return () => {
      isMounted = false;
      if (retryTimeout) clearTimeout(retryTimeout);
    };
  }, [loc.slug]);

  useEffect(() => {
    if (loc.view === 'careers' && loc.slug) fetchJobs();
  }, [loc.view, loc.slug, jobsSearch, jobsDepartment, jobsType]);

  useEffect(() => {
    if (loc.view === 'job-details' && loc.jobId && loc.slug) {
      setLoadingJobDetails(true);
      setSelectedJob(null);
      fetch(`/api/public/company/${loc.slug}/jobs/${loc.jobId}`)
        .then(r => { if (!r.ok) throw new Error('Job not found.'); return r.json(); })
        .then(d => { setSelectedJob(d); setLoadingJobDetails(false); })
        .catch(() => setLoadingJobDetails(false));
    }
  }, [loc.view, loc.jobId, loc.slug]);

  useEffect(() => {
    if (!company) return;
    let title = `${company.name} | Careers`;
    if (loc.view === 'home') title = `${company.name} | Home`;
    else if (loc.view === 'about') title = `About Us | ${company.name}`;
    else if (loc.view === 'services') title = `Services | ${company.name}`;
    else if (loc.view === 'careers') title = `Careers | ${company.name}`;
    else if (loc.view === 'contact') title = `Contact Us | ${company.name}`;
    else if (loc.view === 'job-details' && selectedJob) title = `${selectedJob.title} | ${company.name}`;
    document.title = title;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'description'; document.head.appendChild(meta); }
    meta.content = company.description || `Explore opportunities at ${company.name}.`;
  }, [company, loc.view, selectedJob]);

  const fetchJobs = () => {
    setLoadingJobs(true);
    fetch(`/api/public/company/${loc.slug}/jobs?search=${encodeURIComponent(jobsSearch)}&department=${encodeURIComponent(jobsDepartment)}&type=${encodeURIComponent(jobsType)}`)
      .then(r => r.json())
      .then(d => { setJobs(d.data || []); setLoadingJobs(false); })
      .catch(() => setLoadingJobs(false));
  };

  const handleApplySubmit = (e) => {
    e.preventDefault();
    if (!applyForm.fullName || !applyForm.email || !applyForm.resume) {
      setApplyError('Please fill in all required fields and attach your resume.');
      return;
    }
    setApplying(true);
    setApplyError(null);
    const fd = new FormData();
    fd.append('fullName', applyForm.fullName);
    fd.append('email', applyForm.email);
    fd.append('phone', applyForm.phone);
    fd.append('linkedinUrl', applyForm.linkedinUrl);
    fd.append('address', applyForm.address);
    fd.append('experience', applyForm.experience);
    fd.append('portfolioUrl', applyForm.portfolioUrl);
    fd.append('currentCompany', applyForm.currentCompany);
    fd.append('additionalDetails', applyForm.additionalDetails);
    fd.append('resume', applyForm.resume);
    fetch(`/api/public/jobs/${loc.jobId}/apply`, { method: 'POST', body: fd })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.message || 'Submission failed.'); return d; })
      .then(d => {
        setApplying(false);
        setApplySuccess(true);
        setApplyFeedback(d);
        setApplyForm({
          fullName: '',
          email: '',
          phone: '',
          linkedinUrl: '',
          address: '',
          experience: '',
          portfolioUrl: '',
          currentCompany: '',
          additionalDetails: '',
          resume: null
        });
      })
      .catch(e => { setApplying(false); setApplyError(e.message); });
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) return;
    setContactSending(true);
    setTimeout(() => { setContactSending(false); setContactSuccess(true); setContactForm({ name: '', email: '', message: '' }); }, 1200);
  };

  const filteredJobs = jobs.filter(job => {
    const jobLoc = (job.location || '').toLowerCase();

    if (jobsLocation && !jobLoc.includes(jobsLocation.toLowerCase())) {
      return false;
    }

    if (jobsState && !jobLoc.includes(jobsState.toLowerCase())) {
      return false;
    }

    if (jobsCity && !jobLoc.includes(jobsCity.toLowerCase())) {
      return false;
    }

    if (jobsBusiness) {
      const bizName = (job.companyRef?.name || job.company?.name || '').toLowerCase();
      if (!bizName.includes(jobsBusiness.toLowerCase())) {
        return false;
      }
    }

    return true;
  });

  // ─── Loading ───────────────────────────────────────────
  if (loadingCompany) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', fontFamily: 'Inter,sans-serif' }}>
        <style>{GLOBAL_STYLES}</style>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 52, height: 52, border: '4px solid rgba(37,99,235,0.1)', borderTopColor: '#2563eb', borderRadius: '50%', animation: 'spin 0.9s linear infinite', margin: '0 auto 20px' }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <p style={{ color: '#64748b', fontWeight: 600, fontSize: 15 }}>Loading company profile…</p>
        </div>
      </div>
    );
  }

  // ─── Error ─────────────────────────────────────────────
  if (errorCompany || !company) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', fontFamily: 'Inter,sans-serif', textAlign: 'center', padding: 24 }}>
        <style>{GLOBAL_STYLES}</style>
        <div style={{ width: 72, height: 72, background: '#fee2e2', color: '#ef4444', borderRadius: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, marginBottom: 24 }}>⚠️</div>
        <h1 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 32, fontWeight: 900, color: '#0f172a', margin: '0 0 12px' }}>Company Not Found</h1>
        <p style={{ color: '#64748b', maxWidth: 400, lineHeight: 1.6, fontSize: 15, margin: '0 0 32px' }}>This company profile could not be located. Please verify the link or log in to configure your company settings.</p>
        <button onClick={() => window.location.href = '/candidate-login'} style={{ background: '#0f172a', color: 'white', border: 'none', fontWeight: 700, fontSize: 14, padding: '13px 28px', borderRadius: 14, cursor: 'pointer' }}>Return to Platform</button>
      </div>
    );
  }

  const social = typeof company.socialLinks === 'string' ? JSON.parse(company.socialLinks || '{}') : (company.socialLinks || {});
  const isAICompany = company.slug === 'vaultsphereai' || company.industry?.toLowerCase().includes('intelligence') || company.industry?.toLowerCase().includes('ai');
  const isVaultSphere = company.slug === 'vaultsphereai';

  // ─── Render ────────────────────────────────────────────
  return (
    <div className={`cw ${isVaultSphere ? 'theme-light' : ''}`}>
      <style>{GLOBAL_STYLES}</style>

      {/* ─────────────────── HEADER ─────────────────── */}
      <header className="ch">
        <div className="ch-inner">
          <div className="ch-logo" onClick={() => navigate(`/company/${company.slug}`)}>
            {company.logo && !logoError ? (
              <img src={company.logo} alt={company.name} className="ch-logo-img" onError={() => setLogoError(true)} />
            ) : (
              <div className="logo-fallback">{company.name.charAt(0)}</div>
            )}
            <span className="ch-logo-name">{company.name}</span>
          </div>

          <nav className="ch-nav">
            {[
              { label: 'Home', view: 'home', path: `/company/${company.slug}` },
              { label: 'Services', view: 'services', path: `/company/${company.slug}/services` },
              { label: 'Contact', view: 'contact', path: `/company/${company.slug}/contact` },
            ].map(n => (
              <button
                key={n.view}
                id={`nav-${n.view}`}
                className={`ch-nav-btn${loc.view === n.view ? ' active' : ''}`}
                onClick={() => navigate(n.path)}
              >
                {n.label}
              </button>
            ))}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button id="nav-login-btn" className="ch-login-btn" onClick={() => window.location.href = '/candidate-login'}>
              Login
            </button>
            <button id="nav-join-cta" className="ch-cta" onClick={() => navigate(`/company/${company.slug}/careers`)}>
              Join Our Team ↗
            </button>
          </div>
        </div>
      </header>

      {/* ─── Corporate Sub-Navigation Strip ─── */}
      <div className="sub-nav-strip">
        <div className="sub-nav-inner" style={{ position: 'relative' }}>
          {Object.entries(SUB_NAV_DROPDOWNS).map(([key, dropdown]) => {
            const isActive = activeSubNav === key;
            return (
              <div key={key} style={{ position: 'relative' }}>
                <button
                  className={`sub-nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveSubNav(isActive ? null : key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    paddingBottom: '12px',
                    paddingTop: '12px',
                    height: '100%'
                  }}
                >
                  <span style={{ fontSize: '14.5px', fontWeight: '600' }}>{dropdown.title}</span>
                  <span style={{
                    fontSize: '9px',
                    marginLeft: '2px',
                    display: 'inline-block',
                    transform: isActive ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.2s',
                    opacity: 0.8
                  }}>
                    ▼
                  </span>
                </button>

                {isActive && (
                  <div className="sub-nav-dropdown">
                    <div className="sub-nav-dropdown-title">{dropdown.title} Details</div>
                    {dropdown.items.map((item, idx) => (
                      <a
                        key={idx}
                        href="#feature"
                        onClick={(e) => {
                          e.preventDefault();
                          setActiveSubNav(null);
                          if (item.path) {
                            navigate(`/company/${company.slug}${item.path}`);
                          }
                        }}
                        className="sub-nav-dropdown-link"
                      >
                        <div style={{ fontWeight: '750', fontSize: '13px', marginBottom: '3px', color: '#ffffff' }} className="sub-item-title">{item.label}</div>
                        <div className="sub-nav-dropdown-desc">{item.desc}</div>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ─────────────────── MAIN ─────────────────── */}
      <main className="cm">

        {/* ═══ VIEW: HOME ═══════════════════════════════════ */}
        {loc.view === 'home' && (
          <>
            {/* Hero */}
            <div className="hero-layout-grid anim-in">
              <div className="hero-content">
                <div className="hero-badge">
                  <span className="hero-badge-dot" />
                  Welcome to {company.name}
                </div>
                <h1 className="hero-h1">
                  Pioneering innovations in{' '}
                  <em>{company.industry || 'Technology'}</em>
                </h1>
                <p className="hero-sub">
                  {company.description || `We build products and solutions that redefine industries and empower people globally with cutting-edge technology.`}
                </p>
                <div className="hero-actions">
                  <button id="hero-explore-btn" className="btn-p lg" onClick={() => navigate(`/company/${company.slug}/careers`)}>
                    Explore Opportunities
                  </button>
                  <button id="hero-about-btn" className="btn-s lg" onClick={() => navigate(`/company/${company.slug}/about`)}>
                    Learn About Us
                  </button>
                </div>
              </div>
              <div className="hero-visual">
                <svg viewBox="0 0 400 400" className="neural-svg">
                  <defs>
                    <linearGradient id="grad-vaultsphere" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="var(--cp)" />
                      <stop offset="100%" stopColor="#c084fc" />
                    </linearGradient>
                    <path id="circle-text-path" d="M 200, 200 m -132, 0 a 132,132 0 1,1 264,0 a 132,132 0 1,1 -264,0" fill="none" />
                  </defs>

                  {/* Rotating Quote circular text */}
                  <text className="rotating-text" fill="rgba(255,255,255,0.22)" fontSize="9" fontWeight="700" letterSpacing="3.5px">
                    <textPath href="#circle-text-path">
                      • PIONEERING INNOVATIONS • SHAPING THE FUTURE • EMPOWERING TALENT • PIONEERING INNOVATIONS • SHAPING THE FUTURE • EMPOWERING TALENT
                    </textPath>
                  </text>

                  {/* Neural connections (animated links) */}
                  <line x1="200" y1="200" x2="80" y2="100" className="neural-link-active" />
                  <line x1="200" y1="200" x2="320" y2="100" className="neural-link" />
                  <line x1="200" y1="200" x2="80" y2="300" className="neural-link" />
                  <line x1="200" y1="200" x2="320" y2="300" className="neural-link-active" />

                  <line x1="80" y1="100" x2="320" y2="100" className="neural-link" />
                  <line x1="80" y1="100" x2="80" y2="300" className="neural-link-active" />
                  <line x1="320" y1="100" x2="320" y2="300" className="neural-link" />
                  <line x1="80" y1="300" x2="320" y2="300" className="neural-link-active" />

                  {/* Outer nodes */}
                  <circle cx="80" cy="100" r="10" className="neural-node" />
                  <circle cx="320" cy="100" r="10" className="neural-node" />
                  <circle cx="80" cy="300" r="10" className="neural-node" />
                  <circle cx="320" cy="300" r="10" className="neural-node" />

                  {/* Center central active node */}
                  <circle cx="200" cy="200" r="16" className="neural-node-center" />
                </svg>
              </div>
            </div>

            {/* Stats */}
            <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 32px' }}>
              <div className="stats-strip mb-64">
                <div className="stat-item anim-in anim-in-d1">
                  <span className="stat-num">{company.companySize || '50+'}</span>
                  <span className="stat-lbl">Team Members</span>
                </div>
                <div className="stat-item anim-in anim-in-d2">
                  <span className="stat-num" style={{ fontSize: 30, letterSpacing: -0.5 }}>{company.industry || 'AI Tech'}</span>
                  <span className="stat-lbl">Industry Focus</span>
                </div>
                <div className="stat-item anim-in anim-in-d3">
                  <span className="stat-num" style={{ color: '#38bdf8' }}>100%</span>
                  <span className="stat-lbl">Innovation Driven</span>
                </div>
              </div>

              {/* Proposition Card */}
              <div className="card mb-64" style={{ overflow: 'hidden' }}>
                <div className="prop-grid" style={{ padding: '12px 16px' }}>
                  <div>
                    <h2 className="prop-h2">Building robust systems to empower teams globally</h2>
                    <p className="prop-desc">
                      Every day, our specialists collaborate on solving complex computational and infrastructural problems. We operate in cross-functional environments with high transparency and deep ownership.
                    </p>
                    <ul className="check-list">
                      {[
                        'Pioneering product development standards',
                        'Commitment to security, scalability, and ethical design',
                        'Open, collaborative, and fully remote-friendly culture',
                      ].map((t, i) => (
                        <li key={i} className="check-item">
                          <span className="check-icon">✓</span>
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="banner-frame">
                      {company.banner ? (
                        <img src={company.banner} alt="Company banner" onError={e => { e.target.parentElement.innerHTML = '<div class="banner-placeholder"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/></svg><p style="color:#64748b;font-size:13px;margin:12px 0 0;font-weight:600">Company Banner</p></div>'; }} />
                      ) : (
                        <div className="banner-placeholder">
                          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                          </svg>
                          <p style={{ color: '#94a3b8', fontSize: 14, fontWeight: 600, marginTop: 14 }}>Company Banner</p>
                          <p style={{ color: '#cbd5e1', fontSize: 12.5, marginTop: 6 }}>Configure in Company Settings</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Why Join CTA Strip */}
              <div className="card text-center" style={{ padding: '64px 48px', background: 'linear-gradient(135deg, rgba(var(--cp-rgb),0.06) 0%, rgba(139,92,246,0.06) 100%)', border: '1px solid rgba(var(--cp-rgb),0.15)' }}>
                <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 36, fontWeight: 900, color: 'var(--title-color, #ffffff)', letterSpacing: -1, marginBottom: 16 }}>Ready to make an impact?</h2>
                <p style={{ fontSize: 17, color: 'var(--text-muted)', marginBottom: 36, lineHeight: 1.6, maxWidth: 520, margin: '0 auto 36px' }}>
                  Join a team of exceptional individuals working on problems that matter at global scale.
                </p>
                <button id="home-join-btn" className="btn-p lg" onClick={() => navigate(`/company/${company.slug}/careers`)}>
                  Browse Open Roles →
                </button>
              </div>
            </div>
          </>
        )}

        {/* ═══ VIEW: ABOUT ══════════════════════════════════ */}
        {loc.view === 'about' && (
          <section className="page-section anim-in">
            <div className="mb-16">
              <span className="page-eyebrow">Our Story</span>
            </div>
            <h1 className="page-title mb-20">About <span className="page-title-grad">{company.name}</span></h1>
            <p className="page-subtitle wide mb-56">
              {company.description || `${company.name} is a pioneer in its field. We focus on providing premium experiences, high reliability, and state-of-the-art results to our client base globally.`}
            </p>

            {/* Mission & Vision */}
            <div className="g2 mb-32">
              <div className="card">
                <div className="icon-box">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="svc-title mb-12">Our Mission</h3>
                <p className="svc-desc" style={{ fontSize: 15.5, lineHeight: 1.72 }}>
                  {company.mission || 'To deliver highly functional, high-quality systems that address modern structural problems, focusing on user experience, stability, and customer enablement at every level.'}
                </p>
              </div>

              <div className="card">
                <div className="icon-box teal">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
                <h3 className="svc-title mb-12">Our Vision</h3>
                <p className="svc-desc" style={{ fontSize: 15.5, lineHeight: 1.72 }}>
                  {company.vision || 'To lead the global paradigm shift towards highly automated, secure, and user-centric operations — serving as the benchmark for quality and engineering excellence.'}
                </p>
              </div>
            </div>

            {/* Values */}
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 30, fontWeight: 900, color: 'var(--title-color, #ffffff)', letterSpacing: -0.8, marginBottom: 32, borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 20 }}>Our Core Values</h2>
            <div className="g2 mb-48">
              {[
                { num: '01', title: 'Extreme Ownership', desc: 'Every team member holds complete end-to-end accountability for their outcomes and decisions.' },
                { num: '02', title: 'Continuous Iteration', desc: 'We build quickly, learn from failures, and continuously optimize our products and processes.' },
                { num: '03', title: 'Absolute Integrity', desc: 'Trust, communication safety, and honesty guide how we build technology and partnerships.' },
                { num: '04', title: 'Global Empathy', desc: 'We design experiences that respect and elevate users of all backgrounds and contexts worldwide.' },
              ].map((v) => (
                <div key={v.num} className="card" style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
                  <div style={{ width: 44, height: 44, background: 'rgba(var(--cp-rgb),0.12)', color: 'var(--text-main)', border: '1px solid rgba(var(--cp-rgb),0.3)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Outfit,sans-serif', fontWeight: 900, fontSize: 13, flexShrink: 0 }}>
                    {v.num}
                  </div>
                  <div>
                    <h4 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: 17, color: 'var(--title-color, #ffffff)', margin: '0 0 8px', letterSpacing: -0.2 }}>{v.title}</h4>
                    <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.65 }}>{v.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* HQ */}
            {company.address && (
              <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 32 }}>
                <div>
                  <h3 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: 20, color: 'var(--title-color, #ffffff)', margin: '0 0 8px' }}>Global Headquarters</h3>
                  <p style={{ fontSize: 15, color: 'var(--text-muted)', margin: 0 }}>{company.address}</p>
                </div>
                <a href={`https://maps.google.com/?q=${encodeURIComponent(company.address)}`} target="_blank" rel="noopener noreferrer" className="btn-p">
                  View on Map ↗
                </a>
              </div>
            )}
          </section>
        )}

        {/* ═══ VIEW: SERVICES ═══════════════════════════════ */}
        {loc.view === 'services' && (
          <section className="page-section anim-in">
            <div className="text-center mb-56">
              <span className="page-eyebrow">What We Do</span>
              <h1 className="page-title mb-20">Services & Solutions</h1>
              <p className="page-subtitle" style={{ margin: '0 auto' }}>
                We design, optimize, and deploy a robust suite of industry services tailored to meet complex computational requirements.
              </p>
            </div>

            <div className="g3">
              {(isAICompany ? [
                {
                  icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />,
                  cls: '',
                  title: 'Multimodal AI & NLP',
                  desc: 'Fine-tuning large-scale linguistic and multimodal systems to handle high-context reasoning and semantic domain knowledge mapping.',
                },
                {
                  icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />,
                  cls: 'teal',
                  title: 'Autonomous Agents',
                  desc: 'Developing autonomous agent protocols that use tool interfaces, execute sandboxed code scripts, and run validation test logic safely.',
                },
                {
                  icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />,
                  cls: 'violet',
                  title: 'Enterprise AI',
                  desc: 'Embedding secure APIs, managing low-latency retrieval pipelines, and configuring dedicated high-throughput infrastructure arrays.',
                },
                {
                  icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />,
                  cls: 'emerald',
                  title: 'Data Intelligence',
                  desc: 'Designing data pipelines, managing warehousing infrastructure, and enabling real-time analytics at petabyte scale.',
                },
                {
                  icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />,
                  cls: '',
                  title: 'Platform Engineering',
                  desc: 'Delivering high-fidelity platform APIs, managing systems integration, and setting up stable microservices pipelines securely.',
                },
                {
                  icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />,
                  cls: 'teal',
                  title: 'Technical Advisory',
                  desc: 'Analyzing infrastructure bottlenecks, structuring technology strategies, and establishing development frameworks for scale.',
                },
              ] : [
                {
                  icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />,
                  cls: '',
                  title: 'Technical Consulting',
                  desc: 'We analyze infrastructure bottlenecks, structure technology strategies, and establish development frameworks for scale.',
                },
                {
                  icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />,
                  cls: 'teal',
                  title: 'Engineering Execution',
                  desc: 'Delivering high-fidelity products, managing systems integration, and setting up stable microservices pipelines securely.',
                },
                {
                  icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />,
                  cls: 'violet',
                  title: 'SaaS Scale Support',
                  desc: 'Deploying continuous integration arrays, setting up logging telemetry, and running high-throughput distributed applications.',
                },
              ]).map((s, i) => (
                <div key={i} className="svc-card">
                  <div className={`icon-box ${s.cls}`}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">{s.icon}</svg>
                  </div>
                  <h3 className="svc-title">{s.title}</h3>
                  <p className="svc-desc">{s.desc}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ═══ VIEW: CAREERS ════════════════════════════════ */}
        {loc.view === 'careers' && (
          <section className="page-section anim-in">
            <div className="mb-20">
              <span className="page-eyebrow">We're Hiring</span>
            </div>
            <h1 className="page-title mb-20">Opportunities at <span className="page-title-grad">{company.name}</span></h1>
            <p className="page-subtitle mb-24">
              Join our mission. Work alongside exceptional professionals on challenging global systems that make a real difference.
            </p>

            <div className="careers-layout-grid">
              {/* Left Column: Job listings */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {loadingJobs ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {[1, 2, 3].map(n => (
                      <div key={n} className="job-row" style={{ opacity: 0.5 }}>
                        <div style={{ flex: 1 }}>
                          <div className="skel mb-12" style={{ height: 22, width: '45%' }} />
                          <div className="skel" style={{ height: 14, width: '28%' }} />
                        </div>
                        <div className="skel" style={{ height: 36, width: 100 }} />
                      </div>
                    ))}
                  </div>
                ) : filteredJobs.length === 0 ? (
                  <div className="card text-center" style={{ padding: '72px 32px' }}>
                    <h3 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: 22, color: 'var(--title-color, #ffffff)', margin: '0 0 10px' }}>No Positions Found</h3>
                    <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>Try adjusting your search filters or check back later for new openings.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {filteredJobs.map(job => {
                      const isFav = favorites.includes(job.id);
                      // Generate deterministic 7-digit job code starting with R
                      const jobCode = 'R' + (job.id.split('-').map(p => parseInt(p, 16)).filter(Boolean).reduce((a, b) => a + b, 0) % 900000 + 1000000);
                      return (
                        <div key={job.id} className="job-row">
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="job-code">{jobCode}</div>
                            <h3 className="job-title" style={{ margin: '0 0 8px' }}>{job.title}</h3>
                            <p className="job-location" style={{ margin: 0 }}>{job.location}</p>
                          </div>
                          <div className="job-row-right">
                            <button id={`job-view-${job.id}`} className="btn-learn-more" onClick={() => navigate(`/company/${company.slug}/jobs/${job.id}`)}>
                              Learn More
                            </button>
                            <button className={`favorite-btn ${isFav ? 'active' : ''}`} onClick={() => toggleFavorite(job.id)} title={isFav ? 'Remove from saved' : 'Save job'}>
                              <svg width="20" height="20" viewBox="0 0 24 24" fill={isFav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right Column: Sidebar filters */}
              <div className="filter-sidebar">
                <div className="filter-title">Filter Results</div>

                {/* Keyword search input wrap */}
                <div className="sidebar-search-wrap">
                  <input
                    type="text"
                    placeholder="Enter Keyword"
                    value={jobsSearch}
                    onChange={e => setJobsSearch(e.target.value)}
                    className="sidebar-search-input"
                  />
                  <button className="sidebar-search-btn">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
                    </svg>
                  </button>
                </div>
                <div className="filter-group">
                  <div className="filter-group-header" onClick={() => setExpandedFilters(f => ({ ...f, category: !f.category }))}>
                    Category
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ transform: expandedFilters.category ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                  {expandedFilters.category && (
                    <div className="filter-group-content">
                      {['', 'Research', 'Engineering', 'Design', 'Product', 'Business'].map(dept => (
                        <button
                          key={dept}
                          className={`filter-option ${jobsDepartment === dept ? 'active' : ''}`}
                          onClick={() => setJobsDepartment(dept)}
                        >
                          <span>{dept || 'All Categories'}</span>
                          {jobsDepartment === dept && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Collapsible Location filter block */}
                <div className="filter-group">
                  <div className="filter-group-header" onClick={() => setExpandedFilters(f => ({ ...f, location: !f.location }))}>
                    Location
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ transform: expandedFilters.location ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                  {expandedFilters.location && (
                    <div className="filter-group-content">
                      {['', 'Germany', 'United Kingdom', 'United States', 'India'].map(locOption => (
                        <button
                          key={locOption}
                          className={`filter-option ${jobsLocation === locOption ? 'active' : ''}`}
                          onClick={() => setJobsLocation(locOption)}
                        >
                          <span>{locOption || 'All Locations'}</span>
                          {jobsLocation === locOption && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Collapsible State / Province filter block */}
                <div className="filter-group">
                  <div className="filter-group-header" onClick={() => setExpandedFilters(f => ({ ...f, stateProvince: !f.stateProvince }))}>
                    State / Province
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ transform: expandedFilters.stateProvince ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                  {expandedFilters.stateProvince && (
                    <div className="filter-group-content">
                      {['', 'Frankfurt', 'London', 'California', 'Karnataka'].map(stateOption => (
                        <button
                          key={stateOption}
                          className={`filter-option ${jobsState === stateOption ? 'active' : ''}`}
                          onClick={() => setJobsState(stateOption)}
                        >
                          <span>{stateOption || 'All States'}</span>
                          {jobsState === stateOption && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Collapsible City filter block */}
                <div className="filter-group">
                  <div className="filter-group-header" onClick={() => setExpandedFilters(f => ({ ...f, city: !f.city }))}>
                    City
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ transform: expandedFilters.city ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                  {expandedFilters.city && (
                    <div className="filter-group-content">
                      {['', 'Frankfurt am Main', 'Frankfurt/Main', 'Bournemouth', 'San Francisco', 'Bangalore'].map(cityOption => (
                        <button
                          key={cityOption}
                          className={`filter-option ${jobsCity === cityOption ? 'active' : ''}`}
                          onClick={() => setJobsCity(cityOption)}
                        >
                          <span>{cityOption || 'All Cities'}</span>
                          {jobsCity === cityOption && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Collapsible Business filter block */}
                <div className="filter-group">
                  <div className="filter-group-header" onClick={() => setExpandedFilters(f => ({ ...f, business: !f.business }))}>
                    Business
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ transform: expandedFilters.business ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                  {expandedFilters.business && (
                    <div className="filter-group-content">
                      {['', 'VaultSphereAI', 'TalentAI'].map(bizOption => (
                        <button
                          key={bizOption}
                          className={`filter-option ${jobsBusiness === bizOption ? 'active' : ''}`}
                          onClick={() => setJobsBusiness(bizOption)}
                        >
                          <span>{bizOption || 'All Businesses'}</span>
                          {jobsBusiness === bizOption && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Collapsible Remote / Workplace filter block */}
                <div className="filter-group">
                  <div className="filter-group-header" onClick={() => setExpandedFilters(f => ({ ...f, workplace: !f.workplace }))}>
                    Remote / Workplace
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ transform: expandedFilters.workplace ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                  {expandedFilters.workplace && (
                    <div className="filter-group-content">
                      {['', 'Full-time', 'Part-time', 'Contract', 'Internship'].map(type => (
                        <button
                          key={type}
                          className={`filter-option ${jobsType === type ? 'active' : ''}`}
                          onClick={() => setJobsType(type)}
                        >
                          <span>{type || 'All Types'}</span>
                          {jobsType === type && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ═══ VIEW: JOB DETAILS ════════════════════════════ */}
        {loc.view === 'job-details' && (
          <section className="page-section anim-in">
            <button id="back-to-careers" className="back-btn" onClick={() => navigate(`/company/${company.slug}/careers`)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
              Back to Open Positions
            </button>

            {loadingJobDetails ? (
              <div className="card">
                <div className="skel mb-24" style={{ height: 40, width: '55%' }} />
                <div className="skel mb-40" style={{ height: 18, width: '35%' }} />
                <div className="skel" style={{ height: 120 }} />
              </div>
            ) : !selectedJob ? (
              <div className="card text-center" style={{ padding: 64 }}>
                <h3 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 22, marginBottom: 8 }}>Position Unavailable</h3>
                <p style={{ color: '#64748b', margin: 0 }}>This listing is no longer accepting applications.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                {/* Header */}
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20, marginBottom: 20 }}>
                    <h1 className="jd-title">{selectedJob.title}</h1>
                    <span className="type-badge" style={{ fontSize: 11, padding: '4px 12px', flexShrink: 0 }}>{selectedJob.type}</span>
                  </div>
                  <div className="jd-meta-row">
                    <span className="jd-meta-item">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                      {selectedJob.department}
                    </span>
                    <span className="jd-meta-item">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      {selectedJob.location}
                    </span>
                  </div>
                </div>

                {/* Body */}
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
                  <div>
                    <h3 className="sec-title">Position Summary</h3>
                    <p className="sec-text" style={{ whiteSpace: 'pre-line' }}>{selectedJob.description}</p>
                  </div>
                  {selectedJob.responsibilities && (
                    <div>
                      <h3 className="sec-title">Key Responsibilities</h3>
                      <ul className="bullet-list">
                        {(Array.isArray(selectedJob.responsibilities) ? selectedJob.responsibilities : JSON.parse(selectedJob.responsibilities || '[]')).map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {selectedJob.skills && (
                    <div>
                      <h3 className="sec-title">Required Skills</h3>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                        {(Array.isArray(selectedJob.skills) ? selectedJob.skills : JSON.parse(selectedJob.skills || '[]')).map((s, i) => (
                          <span key={i} style={{ padding: '8px 16px', background: 'var(--skill-bg, rgba(255,255,255,0.03))', border: '1px solid var(--skill-border, rgba(255,255,255,0.08))', borderRadius: 10, fontSize: 13, fontWeight: 700, color: 'var(--title-color, #ffffff)' }}>{s}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Apply Action Block */}
                {!showApplyForm ? (
                  <div className="card text-center" style={{ padding: '48px 36px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                    <h3 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 20, fontWeight: 800, margin: 0 }}>Interested in this role?</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: 14.5, margin: 0, maxWidth: 480, lineHeight: 1.6 }}>
                      Submit your profile, address details, and resume directly to our hiring team. We review all applications within 48 hours.
                    </p>
                    <button id="job-details-apply-btn" className="btn-p lg" onClick={() => { setShowApplyForm(true); setTimeout(() => document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth' }), 50); }} style={{ padding: '14px 48px', marginTop: 8 }}>
                      Apply Now →
                    </button>
                  </div>
                ) : (
                  <div id="apply" className="apply-card anim-in">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
                      <div>
                        <h2 className="sec-title" style={{ fontSize: 22, margin: 0 }}>Apply for this Position</h2>
                        <p style={{ fontSize: 13.5, color: 'var(--text-muted)', margin: '4px 0 0' }}>{selectedJob.title}</p>
                      </div>
                      <button className="btn-ghost" onClick={() => setShowApplyForm(false)} style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                        ← Back to Details
                      </button>
                    </div>

                    {applySuccess ? (
                      <div className="success-box">
                        <div className="success-icon">✓</div>
                        <h3 className="success-title">Application Submitted!</h3>
                        <p className="success-desc">
                          Thank you for applying. Our recruiting team will review your profile and get in touch via email with next steps.
                        </p>
                        <button id="apply-another-btn" onClick={() => { setApplySuccess(false); setApplyFeedback(null); }} className="btn-ghost mt-32">
                          Submit another application
                        </button>
                      </div>
                    ) : (
                      <form id="apply-form" onSubmit={handleApplySubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        {applyError && <div className="err-alert">⚠️ {applyError}</div>}

                        <div className="g2">
                          <div>
                            <label className="field-label" htmlFor="apply-name">Full Name <span style={{ color: '#ef4444' }}>*</span></label>
                            <input id="apply-name" type="text" required placeholder="John Doe" value={applyForm.fullName} onChange={e => setApplyForm({ ...applyForm, fullName: e.target.value })} className="field-input" />
                          </div>
                          <div>
                            <label className="field-label" htmlFor="apply-email">Email Address <span style={{ color: '#ef4444' }}>*</span></label>
                            <input id="apply-email" type="email" required placeholder="john@example.com" value={applyForm.email} onChange={e => setApplyForm({ ...applyForm, email: e.target.value })} className="field-input" />
                          </div>
                        </div>

                        <div className="g2">
                          <div>
                            <label className="field-label" htmlFor="apply-phone">Phone Number</label>
                            <input id="apply-phone" type="tel" placeholder="+1 (555) 000-0000" value={applyForm.phone} onChange={e => setApplyForm({ ...applyForm, phone: e.target.value })} className="field-input" />
                          </div>
                          <div>
                            <label className="field-label" htmlFor="apply-linkedin">LinkedIn Profile</label>
                            <input id="apply-linkedin" type="url" placeholder="https://linkedin.com/in/username" value={applyForm.linkedinUrl} onChange={e => setApplyForm({ ...applyForm, linkedinUrl: e.target.value })} className="field-input" />
                          </div>
                        </div>

                        <div className="g2">
                          <div>
                            <label className="field-label" htmlFor="apply-address">Current Address</label>
                            <input id="apply-address" type="text" placeholder="Bangalore, Karnataka, India" value={applyForm.address} onChange={e => setApplyForm({ ...applyForm, address: e.target.value })} className="field-input" />
                          </div>
                          <div>
                            <label className="field-label" htmlFor="apply-portfolio">Portfolio Website</label>
                            <input id="apply-portfolio" type="url" placeholder="https://myportfolio.com" value={applyForm.portfolioUrl} onChange={e => setApplyForm({ ...applyForm, portfolioUrl: e.target.value })} className="field-input" />
                          </div>
                        </div>

                        <div className="g2">
                          <div>
                            <label className="field-label" htmlFor="apply-company">Current / Previous Company</label>
                            <input id="apply-company" type="text" placeholder="e.g. Google, Microsoft, Freelancer" value={applyForm.currentCompany} onChange={e => setApplyForm({ ...applyForm, currentCompany: e.target.value })} className="field-input" />
                          </div>
                          <div>
                            <label className="field-label" htmlFor="apply-experience">Years of Experience</label>
                            <select id="apply-experience" value={applyForm.experience} onChange={e => setApplyForm({ ...applyForm, experience: e.target.value })} className="field-input" style={{ cursor: 'pointer' }}>
                              <option value="">Select experience level</option>
                              <option value="Entry Level (< 1 year)">Entry Level (&lt; 1 year)</option>
                              <option value="1-2 years">1-2 years</option>
                              <option value="3-5 years">3-5 years</option>
                              <option value="5-8 years">5-8 years</option>
                              <option value="8+ years">8+ years</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="field-label" htmlFor="apply-details">Additional Details / Message</label>
                          <textarea id="apply-details" rows="3" placeholder="Tell us why you are a great fit for this position..." value={applyForm.additionalDetails} onChange={e => setApplyForm({ ...applyForm, additionalDetails: e.target.value })} className="field-input" style={{ resize: 'vertical', minHeight: '80px', fontFamily: 'inherit' }} />
                        </div>

                        <div>
                          <label className="field-label">Resume / CV <span style={{ color: '#ef4444' }}>*</span></label>
                          {!applyForm.resume ? (
                            <div className="upload-zone">
                              <input type="file" id="apply-resume" required accept=".pdf,.doc,.docx,.txt" onChange={e => setApplyForm({ ...applyForm, resume: e.target.files[0] })} />
                              <svg className="upload-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
                              </svg>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p className="upload-title">Upload Resume / CV</p>
                                <p className="upload-subtitle">PDF, Word, or Text up to 10MB</p>
                              </div>
                              <span className="upload-btn-placeholder">Browse</span>
                            </div>
                          ) : (
                            <div className="file-preview-card">
                              <div className="file-preview-info">
                                <div className="file-preview-icon">
                                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                                  </svg>
                                </div>
                                <div className="file-preview-details">
                                  <span className="file-preview-name">{applyForm.resume.name}</span>
                                  <span className="file-preview-size">{(applyForm.resume.size / 1024 / 1024).toFixed(2)} MB</span>
                                </div>
                              </div>
                              <button type="button" className="file-preview-remove" onClick={() => setApplyForm({ ...applyForm, resume: null })} title="Remove file">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          )}
                        </div>

                        <button id="apply-submit-btn" type="submit" disabled={applying} className="btn-p" style={{ width: '100%', padding: '16px', fontSize: 15, borderRadius: 14, marginTop: 4 }}>
                          {applying ? (
                            <span style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' }}>
                              <span style={{ width: 16, height: 16, border: '2.5px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
                              Processing & Submitting…
                            </span>
                          ) : 'Submit Application'}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ═══ VIEW: CONTACT ════════════════════════════════ */}
        {loc.view === 'contact' && (
          <section className="page-section anim-in">
            <div className="mb-20">
              <span className="page-eyebrow">Get In Touch</span>
            </div>
            <h1 className="page-title mb-20">Let's Start a Conversation</h1>
            <p className="page-subtitle mb-56">
              Have questions about our services, platform integrations, or open careers? Write to us directly and we'll respond promptly.
            </p>

            <div className="g2" style={{ gap: 40, alignItems: 'stretch' }}>
              {/* Info panel */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                  <h3 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: 18, color: 'var(--title-color, #ffffff)', margin: 0, paddingBottom: 16, borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }}>Corporate Contact</h3>

                  {company.email && (
                    <div className="contact-info-item">
                      <div className="contact-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                      </div>
                      <div>
                        <p style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.2px', margin: '0 0 4px' }}>Email</p>
                        <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--title-color, #ffffff)', margin: 0 }}>{company.email}</p>
                      </div>
                    </div>
                  )}

                  {company.phone && (
                    <div className="contact-info-item">
                      <div className="contact-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.94.725l.548 2.2a1 1 0 01-.321.988l-1.305.98a10.582 10.582 0 004.872 4.872l.98-1.305a1 1 0 01.988-.321l2.2.548a1 1 0 01.725.94V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                      </div>
                      <div>
                        <p style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.2px', margin: '0 0 4px' }}>Phone</p>
                        <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--title-color, #ffffff)', margin: 0 }}>{company.phone}</p>
                      </div>
                    </div>
                  )}

                  {company.address && (
                    <div className="contact-info-item">
                      <div className="contact-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      </div>
                      <div>
                        <p style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.2px', margin: '0 0 4px' }}>Headquarters</p>
                        <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--title-color, #ffffff)', margin: 0, lineHeight: 1.5 }}>{company.address}</p>
                      </div>
                    </div>
                  )}

                  {company.website && (
                    <div className="contact-info-item">
                      <div className="contact-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9" /></svg>
                      </div>
                      <div>
                        <p style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.2px', margin: '0 0 4px' }}>Website</p>
                        <a href={company.website} target="_blank" rel="noopener noreferrer" style={{ fontSize: 15, fontWeight: 700, color: 'var(--cp)', textDecoration: 'none' }}>{company.website}</a>
                      </div>
                    </div>
                  )}
                </div>

                <div className="card-flat">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <span style={{ fontSize: 20 }}>🤖</span>
                    <h4 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: 15, color: 'var(--title-color, #ffffff)', margin: 0 }}>AI-Powered ATS</h4>
                  </div>
                  <p style={{ fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.65, margin: 0 }}>
                    Applications submitted through this career page automatically propagate to the recruiter's AI-powered candidate dashboard.
                  </p>
                </div>
              </div>

              {/* Message form */}
              <div className="card">
                <h3 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: 18, color: 'var(--title-color, #ffffff)', margin: '0 0 28px', paddingBottom: 16, borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }}>Send a Message</h3>

                {contactSuccess ? (
                  <div className="success-box">
                    <div className="success-icon">✓</div>
                    <h3 className="success-title" style={{ fontSize: 20 }}>Message Sent!</h3>
                    <p className="success-desc" style={{ fontSize: 14 }}>We've received your message and will respond within 1–2 business days.</p>
                    <button id="contact-reset-btn" onClick={() => setContactSuccess(false)} className="btn-s" style={{ padding: '10px 24px', fontSize: 13 }}>Send another message</button>
                  </div>
                ) : (
                  <form id="contact-form" onSubmit={handleContactSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                    <div>
                      <label className="field-label" htmlFor="contact-name">Full Name</label>
                      <input id="contact-name" type="text" required placeholder="Jane Doe" value={contactForm.name} onChange={e => setContactForm({ ...contactForm, name: e.target.value })} className="field-input" />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="contact-email">Email Address</label>
                      <input id="contact-email" type="email" required placeholder="jane@example.com" value={contactForm.email} onChange={e => setContactForm({ ...contactForm, email: e.target.value })} className="field-input" />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="contact-message">Message</label>
                      <textarea id="contact-message" rows={5} required placeholder="Describe your inquiry…" value={contactForm.message} onChange={e => setContactForm({ ...contactForm, message: e.target.value })} className="field-input" style={{ resize: 'none', height: 130 }} />
                    </div>
                    <button id="contact-submit-btn" type="submit" disabled={contactSending} className="btn-p" style={{ width: '100%', padding: '14px', marginTop: 4 }}>
                      {contactSending ? 'Sending…' : 'Send Message →'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ─────────────────── FOOTER ─────────────────── */}
      <footer className="cf">
        <div className="cf-inner">
          <div className="cf-grid">
            <div>
              <p className="cf-brand">{company.name}</p>
              <p className="cf-desc">{company.description?.substring(0, 130) || `Building a better future through innovation and collaboration.`}</p>
            </div>

            <div>
              <p className="cf-col-title">Navigate</p>
              <ul className="cf-links">
                {[
                  { label: 'Home', path: `/company/${company.slug}` },
                  { label: 'About Us', path: `/company/${company.slug}/about` },
                  { label: 'Services', path: `/company/${company.slug}/services` },
                  { label: 'Open Roles', path: `/company/${company.slug}/careers` },
                  { label: 'Contact', path: `/company/${company.slug}/contact` },
                ].map(l => (
                  <li key={l.label}><button className="cf-link-btn" onClick={() => navigate(l.path)}>{l.label}</button></li>
                ))}
              </ul>
            </div>

            <div>
              <p className="cf-col-title">Contact</p>
              <ul className="cf-links">
                {company.email && <li><span className="cf-link-static">{company.email}</span></li>}
                {company.phone && <li><span className="cf-link-static">{company.phone}</span></li>}
                {company.address && <li><span className="cf-link-static" style={{ lineHeight: 1.5 }}>{company.address}</span></li>}
                {!company.email && !company.phone && !company.address && (
                  <li><span className="cf-link-static" style={{ fontStyle: 'italic', opacity: 0.6 }}>No contact configured</span></li>
                )}
              </ul>
            </div>

            <div>
              <p className="cf-col-title">Social</p>
              <div className="cf-social">
                {social.twitter && <a href={social.twitter} target="_blank" rel="noopener noreferrer" className="cf-social-a">Twitter</a>}
                {social.linkedin && <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className="cf-social-a">LinkedIn</a>}
                {social.github && <a href={social.github} target="_blank" rel="noopener noreferrer" className="cf-social-a">GitHub</a>}
                {social.instagram && <a href={social.instagram} target="_blank" rel="noopener noreferrer" className="cf-social-a">Instagram</a>}
                {!social.twitter && !social.linkedin && !social.github && !social.instagram && (
                  <span className="cf-link-static" style={{ fontStyle: 'italic', opacity: 0.6 }}>Not configured</span>
                )}
              </div>
            </div>
          </div>

          <div className="cf-bottom">
            <span>© {new Date().getFullYear()} {company.name}. All rights reserved. Powered by Talent-AI.</span>
          </div>
        </div>
      </footer>
      <CompanyChatbot company={company} jobs={jobs} />
    </div>
  );
}

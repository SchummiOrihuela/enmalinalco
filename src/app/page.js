"use client";

import { memo, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { registrarPaso } from "@/lib/embudo";
import { K_CORREO, mensajeAcceso } from "@/lib/acceso";
import { CATEGORIAS, slugDeCategoria } from "@/lib/categorias";
import { createClient } from "@/lib/supabaseBrowser";
import { ojoJaguarSVG } from "@/app/components/OjoJaguar";
import { PLANS, FOUNDERS, DIAS_GRACIA, precioFundador, fmtPrecio } from "@/lib/plans";
import { espacioEvento, aplicarEventos } from "@/lib/eventosLanding";
import { GIROS } from "@/lib/demanda";

// La ventana de demanda se descarga hasta que alguien la abre.
const DemandaGiro = dynamic(() => import("@/app/components/DemandaGiro"), { ssr: false });

// Giros del directorio, en su mismo orden; cada uno abre la ventana de demanda.
const DEMANDA_CHIPS = CATEGORIAS.map((c) => `<button type="button" data-demanda="${c.slug}" aria-haspopup="dialog">${GIROS[c.slug]?.nombre || c.nombre}</button>`).join('');

// Fotos del inicio: versiones ligeras (≤720 px) en /img/landing, con el mismo nombre de archivo.
const fotoLanding = (ruta) => '/img/landing/' + ruta.split('/').pop();

// Tarjetas de categoría del inicio, generadas desde la fuente única de verdad.
const CAT_CARDS = CATEGORIAS.map((c, i) => `
      <a href="/categoria/${c.slug}" class="ccard${i === 0 ? ' ccard-wide' : ''}" role="listitem" style="background:${c.color}">
        <img class="ccard-bg" src="${fotoLanding(c.foto)}" alt="" width="360" height="340" loading="lazy" onerror="this.remove()">
        <div class="ccard-body">
          <div class="ccard-icon">
            <svg viewBox="0 0 24 24">${c.svg}</svg>
          </div>
          <div class="ccard-name">${c.nombre}</div>
          <div class="ccard-n">${c.hint}</div>
        </div>
      </a>`).join('');

// Accesos rápidos del buscador: solo los más buscados; las 15 categorías van justo abajo.
const POPULARES = ['restaurantes', 'hospedaje', 'balnearios', 'ecoturismo', 'salud'];
const PILLS = POPULARES.map((slug) => CATEGORIAS.find((c) => c.slug === slug)).filter(Boolean).map((c) => `
      <button class="pill" role="listitem">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${c.svg}</svg>
        ${c.nombre}
      </button>`).join('');

// Tarjetas de planes: salen de PLANS (misma fuente que /dashboard), nada escrito a mano aquí.
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
const PLAN_CARDS = Object.entries(PLANS).map(([tier, p]) => {
  const beneficios = p.benefits.map((b) => {
    if (!b.startsWith('Ojo de Jaguar')) return `<li>${CHECK}<span>${b}</span></li>`;
    const [titulo, ...resto] = b.split(':');
    return `<li class="oj-feat">${ojoJaguarSVG(16, 'oj-' + tier)}<span><strong>${titulo}</strong>:${resto.join(':')}</span></li>`;
  }).join('');
  const precio = FOUNDERS.active
    ? `<div class="plan-amt">$${fmtPrecio(precioFundador(tier))}<small>/mes</small></div>
          <div class="plan-per">${FOUNDERS.mesesDescuento} meses, luego $${p.price}</div>`
    : `<div class="plan-amt">$${p.price}<small>/mes</small></div>`;
  return `
      <div class="pcrd${tier === 'cuauhtli' ? ' star' : ''}" tabindex="0" data-tier="${tier}">
        <div class="plan-top">
          <div>
            <div class="plan-name">${p.name}${tier === 'cuauhtli' ? ' <span class="plan-badge">Más popular</span>' : ''}</div>
            <div class="plan-sub">${p.tagline}</div>
          </div>
          <div class="plan-price"><div class="p-mes">${precio}</div><div class="p-anio">
            <div class="plan-amt">$${fmtPrecio(p.priceAnual)}<small>/año</small></div>
            <div class="plan-per">Te ahorras $${fmtPrecio(p.price * 12 - p.priceAnual)}</div>
          </div></div>
        </div>
        <ul class="plan-feats">${beneficios}</ul>
        <span class="plan-cta">Elegir ${p.name} →</span>
      </div>`;
}).join('');

// Tarjeta de temporada en Destacados. Para un evento nuevo: cambia `hasta` y `evento`; `fijo` se queda.
const ESPACIO_TEMPORADA = espacioEvento({
  hasta: '2026-12-24',
  evento: `<a href="/historias/posadas-navidenas-malinalco" class="pcard-sm" style="text-decoration:none;color:inherit">
          <div class="pcard-sm-img">
            <img src="/img/landing/posadas-navidenas-malinalco.webp" alt="Posadas y Navidad en Malinalco — del 16 al 24 de diciembre" width="260" height="200" loading="lazy">
          </div>
          <div class="pcard-sm-body">
            <div class="pcard-sm-cat">Evento · Diciembre</div>
            <div class="pcard-sm-name">Posadas y Navidad</div>
            <div class="pcard-sm-sub">Del 16 al 24 de diciembre: ponche, piñatas y el pueblo iluminado</div>
          </div>
        </a>`,
  fijo: `<a href="/historias/que-hacer-malinalco" class="pcard-sm" style="text-decoration:none;color:inherit">
          <div class="pcard-sm-img">
            <img src="/img/landing/que-hacer-malinalco.webp" alt="Qué hacer en Malinalco" width="260" height="200" loading="lazy">
          </div>
          <div class="pcard-sm-body">
            <div class="pcard-sm-cat">Guía del pueblo</div>
            <div class="pcard-sm-name">Qué hacer en Malinalco</div>
            <div class="pcard-sm-sub">Los planes que valen la pena, en un solo lugar</div>
          </div>
        </a>`,
});

const STYLE = `
.hero-owner{display:inline-block;margin-top:14px;font-size:14px;color:rgba(242,237,227,.85);text-decoration:none}
.hero-owner strong{color:#DCB24A}
.hero-owner:hover strong{text-decoration:underline}
.live-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:18px;margin-top:24px}
.live-card{display:block;border-radius:14px;overflow:hidden;text-decoration:none;color:inherit;background:rgba(242,237,227,.04);border:1px solid rgba(242,237,227,.12);transition:transform .25s,border-color .25s}
.live-card:hover{transform:translateY(-3px);border-color:rgba(220,178,74,.55)}
.live-card img,.live-ph{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:rgba(242,237,227,.06)}
.live-body{padding:14px 16px}
.live-cat{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#DCB24A}
.live-name{font-family:var(--display);font-size:22px;margin-top:4px}
.ojpill{display:inline-flex;align-items:center;gap:8px;padding:7px 14px 7px 9px;border-radius:999px;cursor:pointer;font:inherit;font-size:14px;font-weight:700;color:#1F1A12;border:0;
  background:linear-gradient(180deg,#F0D77A,#DCB24A);animation:ojPill 2.8s ease-in-out infinite;white-space:nowrap}
.ojpill:hover{filter:brightness(1.06)}
nav.dnav a,.hcta{white-space:nowrap}
@media(max-width:1280px){#hdr nav.dnav{gap:var(--s5)}#hdr .hdr-inner{gap:var(--s5)}}
@media(max-width:1160px){nav.dnav{display:none!important}.hbg{display:flex!important}}
.ojpill-eye{display:inline-flex;width:20px;height:20px;animation:ojEye 2.6s ease-in-out infinite}.ojpill-eye svg{width:100%;height:100%}
@keyframes ojPill{0%,100%{box-shadow:0 0 0 0 rgba(231,200,106,.55)}55%{box-shadow:0 0 0 9px rgba(231,200,106,0)}}
@media(max-width:640px){.ojpill{padding:6px 10px 6px 7px;font-size:12.5px}.ojpill-t{display:none}.ojpill-eye{width:22px;height:22px}}
.hero-owner a{color:inherit;text-decoration:none}.hero-owner a:hover strong{text-decoration:underline}
.hero-owner-sep{opacity:.5;margin:0 4px}
.hero-oj{display:inline-flex;align-items:center;gap:5px;vertical-align:middle}.hero-oj svg{width:15px;height:15px;animation:ojEye 2.6s ease-in-out infinite}
.ojm{position:fixed;inset:0;z-index:700;display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:5vh 16px;
  background:rgba(6,12,8,.78);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}
.ojm[hidden]{display:none}
.ojm-close{position:fixed;top:14px;right:14px;z-index:702;width:44px;height:44px;border-radius:50%;cursor:pointer;font-size:19px;color:#F6F0E0;
  border:1px solid rgba(246,240,224,.3);background:rgba(8,16,10,.75);box-shadow:0 6px 20px rgba(0,0,0,.4)}
.ojm-box{box-sizing:border-box;width:100%;max-width:1120px;animation:ojmIn .38s cubic-bezier(.2,.7,.3,1)}
@keyframes ojmIn{from{opacity:0;transform:translateY(22px) scale(.985)}to{opacity:1;transform:none}}
.ojm-eyebrow{margin:0 0 6px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#DCB24A;font-weight:700}
.ojm-title{margin:0;font-family:var(--display);font-weight:400;font-size:clamp(24px,4.4vw,38px);color:#F6F0E0;line-height:1.15}
.ojm-title em{color:#8FD3A0}
.ojm .gj{margin-top:20px}
.ojm-cta{display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:center;margin:22px 0 6px}
.ojm-go{padding:13px 24px;border-radius:999px;font-weight:800;color:#1F1A12;text-decoration:none;background:linear-gradient(180deg,#F0D77A,#DCB24A);box-shadow:0 10px 30px rgba(220,178,74,.3)}
.ojm-back{padding:12px 20px;border-radius:999px;cursor:pointer;font:inherit;font-weight:700;color:#F6F0E0;background:transparent;border:1px solid rgba(246,240,224,.3)}
@media(max-width:640px){.ojm{padding:0}.ojm-box{padding:60px 12px 24px;min-height:100%;background:#13211A;animation:ojmUp .4s cubic-bezier(.2,.7,.3,1)}.ojm .gj{border-radius:16px}}
@keyframes ojmUp{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){.ojpill,.ojpill-eye,.hero-oj svg,.ojm-box{animation:none}}
.gj{margin-top:30px;display:grid;grid-template-columns:.78fr 1.5fr;border-radius:22px;overflow:hidden;border:1px solid rgba(220,178,74,.45);animation:gjGlow 3.6s ease-in-out infinite;color:#F3EEE2}
@keyframes gjGlow{0%,100%{box-shadow:0 0 0 0 rgba(220,178,74,0),0 30px 80px rgba(0,0,0,.45)}50%{box-shadow:0 0 0 5px rgba(220,178,74,.1),0 0 60px rgba(220,178,74,.25),0 30px 80px rgba(0,0,0,.45)}}
.gj-g{position:relative;padding:26px 24px 60px;background:#ECEDEF;color:#3c4043;font-family:Arial,Helvetica,sans-serif}
.gj-gh{display:flex;align-items:center;gap:8px;font-size:13px;color:#5f6368;font-weight:700;margin-bottom:16px}
.gj-gl{width:22px;height:22px;border-radius:50%;background:conic-gradient(#4285F4 0 25%,#34A853 0 50%,#FBBC05 0 75%,#EA4335 0)}
.gj-gk{background:#fff;border:1px solid #dadce0;border-radius:10px;padding:14px 16px;margin-bottom:10px}
.gj-gk .n{font-size:28px;color:#202124}.gj-gk .l{font-size:12.5px;color:#5f6368}
.gj-gc{background:#fff;border:1px solid #dadce0;border-radius:10px;padding:12px 16px 8px;margin-bottom:10px}.gj-gc svg{width:100%;height:54px;display:block}.gj-gcl{font-size:12.5px;color:#5f6368;margin-bottom:4px}
.gj-gno{list-style:none;margin:14px 0 0;padding:0;font-size:12.5px;color:#9aa0a6;line-height:1.9}
.gj-gq{margin-top:18px;font-size:13px;color:#80868b;font-style:italic;line-height:1.5}
.gj-gx{position:absolute;bottom:22px;left:24px;right:24px;text-align:center;font-size:12px;font-weight:700;color:#9aa0a6;letter-spacing:.08em;text-transform:uppercase}
.gj-j{position:relative;padding:26px 26px 22px;background:radial-gradient(600px 260px at 90% -10%,rgba(220,178,74,.26),transparent 68%),linear-gradient(160deg,#203A26 0%,#10190F 100%)}
.gj-vs{position:absolute;left:-26px;top:50%;transform:translateY(-50%);width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(180deg,#F0D77A,#DCB24A);color:#1F1A12;font-weight:900;font-size:15px;box-shadow:0 0 0 6px rgba(16,25,15,.9),0 0 30px rgba(220,178,74,.5);z-index:2}
.gj-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.gj-jh{display:flex;align-items:center;gap:10px}
.gj-eye{display:inline-flex;width:40px;height:40px;filter:drop-shadow(0 3px 12px rgba(220,178,74,.6));animation:ojEye 2.6s ease-in-out infinite}.gj-eye svg{width:100%;height:100%}
.gj-pill{display:inline-block;font-size:10px;letter-spacing:.18em;text-transform:uppercase;font-weight:800;color:#1F1A12;background:linear-gradient(180deg,#F0D77A,#DCB24A);padding:3px 10px;border-radius:999px}
.gj-jt{font-family:'Fraunces',var(--display);font-size:clamp(20px,4.6vw,24px);font-weight:700;margin-top:4px;background:linear-gradient(90deg,#F6E7B0,#E7C86A,#F6E7B0);-webkit-background-clip:text;background-clip:text;color:transparent}
.gj-muestra{font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;padding:4px 10px;border-radius:999px;border:1px dashed rgba(220,178,74,.6);color:#DCB24A}
.gj-money{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}
.gj-bx{border-radius:14px;padding:12px 14px;background:rgba(242,237,227,.05);border:1px solid rgba(220,178,74,.25)}
.gj-bx .n{font-family:'Fraunces',var(--display);font-size:30px;line-height:1;color:#9EDBAE}.gj-bx.r .n{color:#F0A890}
.gj-bx .l{font-size:12.5px;opacity:.85;margin-top:4px;line-height:1.4}.gj-bx strong{color:#F0D77A}
.gj-viz{display:grid;grid-template-columns:1.2fr 1fr;gap:10px;margin-bottom:6px}
.gj-card{border-radius:14px;padding:12px 14px;background:rgba(242,237,227,.04);border:1px solid rgba(242,237,227,.1)}
.gj-h{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#DCB24A;font-weight:800;margin-bottom:6px}
.gj-tend{display:flex;align-items:flex-end;gap:2px;height:96px;padding-top:30px}
.gj-tend i{flex:1;height:10%;border-radius:2px 2px 0 0;background:linear-gradient(180deg,#E7C86A,#3A6B47);position:relative;opacity:.85}
.gj-tend i.pk{opacity:1;background:linear-gradient(180deg,#F0D77A,#B98A16);box-shadow:0 0 12px rgba(240,215,122,.45)}
.gj-tend i b{position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%);white-space:nowrap;font-size:9.5px;font-weight:800;color:#F0D77A;text-align:center;line-height:1.15}
.gj-tend i b small{display:block;font-weight:500;font-size:9px;color:rgba(243,238,226,.6)}
.gj-ax{display:flex;justify-content:space-between;font-size:10px;opacity:.5;margin-top:4px}
.gj-heat{display:grid;grid-template-columns:14px repeat(12,1fr);gap:2px;align-items:center;font-size:9px}
.gj-heat em{font-style:normal;opacity:.55}
.gj-heat span{height:9px;border-radius:2px;background:rgba(246,240,224,.06)}
.gj-heat .h1{background:rgba(231,200,106,.3)}.gj-heat .h2{background:rgba(231,200,106,.5)}.gj-heat .h3{background:rgba(231,200,106,.75)}.gj-heat .h4{background:#F0D77A;box-shadow:0 0 8px rgba(240,215,122,.6)}
.gj-best{font-size:12.5px;margin-top:6px}.gj-best strong{color:#F6E7B0}
.gj-it{display:flex;gap:12px;padding:12px 0;border-top:1px solid rgba(220,178,74,.15);font-size:13.5px;line-height:1.45}
.gj-it strong{color:#F6E7B0}
.gj-do{display:block;color:#CFE9D5;font-weight:600;margin-top:2px}.gj-do em{font-style:normal;color:#9EDBAE}
.gj-tag{flex-shrink:0;width:88px;height:fit-content;text-align:center;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:4px 0;border-radius:7px;border:1px solid}
.gj-tag.fb{color:#9DB8FF;border-color:rgba(120,150,255,.45);background:rgba(66,103,178,.18)}
.gj-tag.wa{color:#8FD3A0;border-color:rgba(111,184,128,.45);background:rgba(37,211,102,.12)}
.gj-tag.hi{color:#E7C86A;border-color:rgba(220,178,74,.5);background:rgba(220,178,74,.12)}
.gj-post{margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(0,0,0,.25);border:1px solid rgba(220,178,74,.3);font-size:12.5px;line-height:1.5;color:rgba(243,238,226,.85)}
.gj-post-h{display:block;font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#E7C86A;margin-bottom:4px}
.gj-copy{display:block;margin-top:8px;cursor:pointer;border:0;border-radius:999px;padding:7px 14px;font:inherit;font-weight:800;font-size:12.5px;color:#1F1A12;background:linear-gradient(180deg,#F0D77A,#DCB24A)}
.gj-fin{margin-top:6px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:11px 14px;border-radius:12px;background:rgba(111,184,128,.12);border:1px solid rgba(111,184,128,.4);font-size:13.5px}
.gj-ok{color:#8FD3A0;font-weight:900}.gj-fin strong{color:#F6E7B0}
@media(max-width:820px){.gj{grid-template-columns:1fr}.gj-g{padding-bottom:44px}.gj-gx{position:static;margin-top:10px}.gj-j{padding-top:40px}.gj-vs{left:50%;top:-26px;transform:translateX(-50%)}.gj-viz,.gj-money{grid-template-columns:1fr}}
@media(max-width:480px){.gj-it{flex-direction:column;gap:6px}.gj-tag{width:auto;padding:4px 10px;align-self:flex-start}.gj-j{padding:30px 18px 18px}}
@media(prefers-reduced-motion:reduce){.gj,.gj-eye{animation:none}}
@keyframes ojEye{0%,100%{transform:scale(1);filter:drop-shadow(0 3px 10px rgba(220,178,74,.45))}50%{transform:scale(1.12);filter:drop-shadow(0 4px 18px rgba(231,200,106,.95))}}
.live-all{display:inline-block;margin-top:22px;color:#DCB24A;font-weight:600;text-decoration:none}

/* ═══════════════════════════════════════════
   DESIGN TOKENS
   Palette: Pergamino · Selva · Terracota · Oro
   Type: Cormorant Garamond (display) · Plus Jakarta Sans (body)
   Signature: Grain texture + marquee + staggered hero
═══════════════════════════════════════════ */
:root {
  --display: 'Cormorant Garamond', Georgia, serif;
  --body:    'Plus Jakarta Sans', system-ui, sans-serif;

  /* Palette */
  --ink:       #1B1409;
  --parch:     #F3EEE4;
  --surf:      #F9F7F2;
  --selva:     #1C3B28;
  --verde:     #7CB689;
  --verde-lt:  #A8D6B0;
  --terra:     #DE6A3E;
  --oro:       #DCB24A;
  --fog:       rgba(27,20,9,.07);
  /* Neutros cálidos: dan respiro entre las franjas verdes */
  --espresso:  #221C13;   /* café oscuro para franjas (marquee, footer) */
  --stone:     #ECE6D9;   /* neutro cálido claro (rítmo entre secciones) */
  --cafe-soft: #EBE1D0;   /* café suave tipo latte (respiro antes del Directorio) */

  /* Type scale */
  --t-2xs: clamp(.65rem,  .62rem + .15vw, .75rem);
  --t-xs:  clamp(.75rem,  .7rem  + .25vw, .875rem);
  --t-sm:  clamp(.875rem, .82rem + .275vw,1rem);
  --t-md:  clamp(1rem,    .95rem + .25vw, 1.125rem);
  --t-lg:  clamp(1.15rem, 1rem   + .75vw, 1.6rem);
  --t-xl:  clamp(1.5rem,  1.1rem + 2vw,   3rem);
  --t-2xl: clamp(2rem,    1.2rem + 4vw,   5.5rem);
  --t-hero:clamp(3.5rem,  .5rem  + 9vw,   9.5rem);

  /* Spacing */
  --s1:.25rem; --s2:.5rem;  --s3:.75rem; --s4:1rem;
  --s5:1.25rem;--s6:1.5rem; --s8:2rem;   --s10:2.5rem;
  --s12:3rem;  --s16:4rem;  --s20:5rem;  --s24:6rem;

  /* Misc */
  --r-sm:.375rem; --r-md:.625rem; --r-lg:1rem; --r-xl:1.5rem; --r-full:9999px;
  --ease: cubic-bezier(.16,1,.3,1);
  --ease-out: cubic-bezier(0,0,.3,1);
  --dur:240ms; --dur-lg:520ms;
  --sh-sm: 0 1px 4px rgba(27,20,9,.06),0 4px 16px rgba(27,20,9,.05);
  --sh-md: 0 4px 16px rgba(27,20,9,.09),0 12px 40px rgba(27,20,9,.07);
  --sh-lg: 0 8px 32px rgba(27,20,9,.12),0 32px 80px rgba(27,20,9,.10);
  --max:1280px;
  --hh:68px;
}

*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{overflow-x:clip;scroll-behavior:smooth;scroll-padding-top:var(--hh);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
body{font-family:var(--body);background:var(--parch);color:var(--ink);min-height:100dvh;overflow-x:hidden;line-height:1.65}
img{display:block;max-width:100%;height:auto}
ul{list-style:none}
a{text-decoration:none;color:inherit}
button{cursor:pointer;background:none;border:none;font:inherit;color:inherit}
h1,h2,h3,h4{text-wrap:balance;line-height:1.1}
p{text-wrap:pretty}
::selection{background:rgba(58,107,71,.18)}
:focus-visible{outline:2px solid var(--verde);outline-offset:3px;border-radius:var(--r-sm)}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}

/* ─── GRAIN TEXTURE ─── */
body::after{
  content:'';position:fixed;inset:-200px;
  width:calc(100% + 400px);height:calc(100% + 400px);
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)'/%3E%3C/svg%3E");
  opacity:.028;pointer-events:none;z-index:9000;
  animation:grain-shift 7s steps(9) infinite;
}
@keyframes grain-shift{
  0%,100%{transform:translate(0,0)}10%{transform:translate(-2%,-1%)}
  20%{transform:translate(2%,1%)}30%{transform:translate(-1%,2%)}
  40%{transform:translate(1%,-2%)}50%{transform:translate(-2%,1%)}
  60%{transform:translate(2%,-1%)}70%{transform:translate(-1%,-2%)}
  80%{transform:translate(1%,2%)}90%{transform:translate(-2%,2%)}
}

/* ─── PROGRESS BAR ─── */
#prog{position:fixed;top:0;left:0;z-index:9999;height:2px;width:0;
  background:linear-gradient(90deg,var(--verde),var(--terra),var(--oro));
  transition:width .08s linear;border-radius:0 var(--r-full) var(--r-full) 0;
}

/* ─── CUSTOM CURSOR (desktop) ─── */
@media(hover:hover) and (pointer:fine){
  body{cursor:none}
  a,button{cursor:none}
  #cdot{position:fixed;top:0;left:0;width:8px;height:8px;
    background:var(--verde);border-radius:50%;
    transform:translate(-50%,-50%);pointer-events:none;z-index:9998;
    transition:width .2s var(--ease),height .2s var(--ease),background .2s,opacity .2s;
  }
  #cring{position:fixed;top:0;left:0;width:34px;height:34px;
    border:1.5px solid var(--verde);border-radius:50%;opacity:.35;
    transform:translate(-50%,-50%);pointer-events:none;z-index:9997;
    transition:width .32s var(--ease),height .32s var(--ease),border-color .2s,opacity .3s;
  }
  #cdot.hov{width:14px;height:14px;background:var(--terra)}
  #cring.hov{width:54px;height:54px;border-color:var(--terra);opacity:.2}
}

/* ─── HEADER ─── */
header{
  position:fixed;top:0;left:0;right:0;height:var(--hh);z-index:100;
  display:flex;align-items:center;
  padding-inline:clamp(var(--s6),4vw,var(--s16));
  transition:background var(--dur-lg) var(--ease),box-shadow var(--dur),height var(--dur);
}
header.scrolled{
  background:rgba(243,238,228,.93);
  backdrop-filter:blur(20px) saturate(1.4);
  -webkit-backdrop-filter:blur(20px) saturate(1.4);
  box-shadow:0 1px 0 rgba(27,20,9,.07),0 4px 24px rgba(27,20,9,.06);
  height:60px;
}
.hdr-inner{max-width:var(--max);width:100%;margin-inline:auto;
  display:flex;align-items:center;justify-content:space-between;gap:var(--s8)}

.logo{display:flex;align-items:center;gap:10px;flex-shrink:0}
.logo-mark{width:32px;height:32px;flex-shrink:0}
.logo-name{
  font-family:var(--display);font-size:1.38rem;font-weight:600;
  letter-spacing:-.015em;line-height:1;color:var(--ink);
  transition:color var(--dur);
}
.logo-name em{color:var(--verde-lt);font-style:italic;font-weight:600}
.on-hero header:not(.scrolled){background:rgba(28,44,30,.92);backdrop-filter:blur(20px) saturate(1.4);-webkit-backdrop-filter:blur(20px) saturate(1.4);box-shadow:0 4px 24px rgba(0,0,0,.18)}
.on-hero header:not(.scrolled) .logo-name{color:#F2EDE3}
.on-hero header:not(.scrolled) .logo-name em{color:var(--verde-lt)}

nav.dnav{display:flex;gap:var(--s10)}
nav.dnav a{font-size:var(--t-sm);font-weight:500;color:var(--oro);opacity:.82;
  position:relative;padding-block:2px;transition:opacity var(--dur)}
nav.dnav a::after{content:'';position:absolute;bottom:-2px;left:0;right:0;
  height:1px;background:var(--verde);transform:scaleX(0);transform-origin:left;
  transition:transform var(--dur) var(--ease)}
nav.dnav a:hover{opacity:1}
nav.dnav a:hover::after{transform:scaleX(1)}
.on-hero header:not(.scrolled) nav.dnav a{color:#EBC66A;opacity:.92}

.hcta{display:inline-flex;align-items:center;gap:var(--s2);
  padding:9px 20px;background:var(--ink);color:var(--parch);
  font-size:var(--t-sm);font-weight:600;border-radius:var(--r-full);
  transition:transform var(--dur) var(--ease),box-shadow var(--dur),background var(--dur)}
.hcta:hover{transform:translateY(-1px);box-shadow:0 6px 20px rgba(27,20,9,.25)}
.on-hero header:not(.scrolled) .hcta{background:rgba(242,237,227,.15);
  border:1px solid rgba(242,237,227,.3);color:#F2EDE3;backdrop-filter:blur(6px)}
.on-hero header:not(.scrolled) .hcta:hover{background:rgba(242,237,227,.25)}

/* Hamburger */
.hbg{display:none;flex-direction:column;gap:5px;
  width:42px;height:42px;align-items:center;justify-content:center;
  border-radius:var(--r-md);transition:background var(--dur)}
.hbg:hover{background:var(--fog)}
.hbg span{display:block;width:20px;height:1.5px;background:currentColor;border-radius:2px;
  transition:transform .3s var(--ease),opacity .2s}
.hbg.open span:nth-child(1){transform:translateY(6.5px) rotate(45deg)}
.hbg.open span:nth-child(2){opacity:0;transform:scaleX(0)}
.hbg.open span:nth-child(3){transform:translateY(-6.5px) rotate(-45deg)}
.on-hero header:not(.scrolled) .hbg{color:#F2EDE3}

/* Mobile nav */
.mnav{position:fixed;inset:0;top:var(--hh);background:var(--surf);z-index:99;
  padding:var(--s8) clamp(var(--s6),6vw,var(--s12));
  display:flex;flex-direction:column;
  transform:translateX(110%);visibility:hidden;overflow-y:auto;
  transition:transform .4s var(--ease),visibility 0s .4s;
  border-top:1px solid rgba(27,20,9,.06)}
.mnav.open{transform:translateX(0);visibility:visible;transition:transform .4s var(--ease)}
.mnav a{font-family:var(--display);font-size:var(--t-xl);font-weight:400;
  color:var(--ink);padding-block:var(--s3);
  border-bottom:1px solid rgba(27,20,9,.07);
  display:flex;justify-content:space-between;align-items:center;
  transition:color var(--dur)}
.mnav a:hover{color:var(--verde)}
.mnav .mnav-cta{margin-top:var(--s8);justify-content:center;font-family:var(--body);
  font-size:var(--t-md);font-weight:700;color:#1F1A12;border:0;border-radius:var(--r-full);
  padding:15px 24px;background:linear-gradient(180deg,#F0D77A,#DCB24A)}

/* ─── HERO ─── */
.hero{position:relative;min-height:100dvh;display:flex;
  flex-direction:column;justify-content:flex-end;overflow:hidden}
.hero-bg{position:absolute;inset:0;overflow:hidden}
.hero-bg img{width:100%;height:100%;object-fit:cover;object-position:center 35%;
  transform:scale(1.08);will-change:transform;transition:transform .12s linear}
.hero-bg::after{content:'';position:absolute;inset:0;
  background:
    linear-gradient(to top,rgba(12,22,15,.95) 0%,rgba(12,22,15,.5) 45%,rgba(12,22,15,.12) 100%),
    linear-gradient(to right,rgba(12,22,15,.35) 0%,transparent 55%)}
.hero-content{position:relative;z-index:1;width:100%;max-width:var(--max);
  margin-inline:auto;padding:calc(var(--hh) + var(--s20)) clamp(var(--s6),5vw,var(--s16)) var(--s16)}
.hero-content::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;
  background:radial-gradient(115% 85% at 22% 82%,rgba(16,19,17,.5) 0%,rgba(16,19,17,.28) 42%,transparent 74%)}

.hero-eyebrow{display:inline-flex;align-items:center;gap:var(--s3);
  font-size:var(--t-2xs);font-weight:700;text-transform:uppercase;letter-spacing:.18em;
  color:rgba(242,237,227,.8);margin-bottom:var(--s8);
  opacity:0;transform:translateY(12px);transition:opacity .6s ease .15s,transform .6s var(--ease) .15s}
.hero-eyebrow::before{content:'';display:block;width:28px;height:1px;background:rgba(242,237,227,.55)}
.hero-eyebrow.in{opacity:1;transform:translateY(0)}

.hero-h1{font-family:var(--display);font-size:var(--t-hero);font-weight:400;
  letter-spacing:-.025em;line-height:.92;color:#F2EDE3;
  margin-bottom:var(--s8);overflow:visible}
.hero-h1 .line{display:block;overflow:hidden}
.hero-h1 .word{display:inline-block;
  transform:translateY(105%);opacity:0;
  transition:transform .95s var(--ease),opacity .8s ease}
.hero-h1 .w2{color:var(--verde-lt);font-style:italic;margin-left:.08em}
.hero-h1 .w3{display:block;font-size:.52em;opacity:.55;
  font-style:normal;color:#F2EDE3;letter-spacing:-.01em;margin-top:.1em}
.hero-h1.in .word{transform:translateY(0);opacity:1}
.hero-h1.in .w2{transition-delay:.12s}
.hero-h1.in .w3{transition-delay:.24s}

.hero-sub{font-size:clamp(1rem,.85rem + .75vw,1.25rem);
  color:rgba(242,237,227,.62);max-width:48ch;line-height:1.65;
  margin-bottom:var(--s10);
  opacity:0;transform:translateY(18px);
  transition:opacity .85s ease .5s,transform .85s var(--ease) .5s}
.hero-sub.in{opacity:1;transform:translateY(0)}

.hero-btns{display:flex;flex-wrap:wrap;gap:var(--s4);margin-bottom:var(--s16);
  opacity:0;transform:translateY(16px);
  transition:opacity .8s ease .65s,transform .8s var(--ease) .65s}
.hero-btns.in{opacity:1;transform:translateY(0)}
.btn-h-p,.btn-h-s{display:inline-flex;align-items:center;gap:var(--s2);
  padding:14px 28px;font-size:var(--t-sm);font-weight:600;border-radius:var(--r-full);
  transition:transform var(--dur) var(--ease),box-shadow var(--dur)}
.btn-h-p{background:#F2EDE3;color:var(--selva)}
.btn-h-p:hover{transform:translateY(-2px);box-shadow:0 8px 32px rgba(242,237,227,.25)}
.btn-h-s{background:var(--verde);border:1px solid rgba(242,237,227,.14);
  color:#F2EDE3;backdrop-filter:blur(8px)}
.btn-h-s:hover{background:var(--verde-lt);color:var(--selva);transform:translateY(-2px);
  box-shadow:0 8px 32px rgba(46,90,62,.35)}

.hero-stats{display:flex;flex-wrap:wrap;gap:var(--s10);
  padding-top:var(--s8);border-top:1px solid rgba(242,237,227,.1);
}
.hero-stats.in{opacity:1;transform:translateY(0)}
.hstat-val{font-family:'Fraunces',var(--display);font-size:clamp(1.6rem,1.3rem + 1.5vw,2.8rem);
  font-weight:500;color:#F2EDE3;line-height:1;display:flex;align-items:baseline;gap:.05em;font-variant-numeric:lining-nums}
.hstat-val sup{font-size:.55em;color:var(--oro);font-style:italic;margin-left:.06em}
.hstat-lbl{font-size:var(--t-2xs);color:rgba(242,237,227,.4);
  text-transform:uppercase;letter-spacing:.12em;margin-top:var(--s1)}

.scroll-cue{position:absolute;bottom:var(--s8);right:clamp(var(--s6),5vw,var(--s16));
  z-index:2;display:flex;flex-direction:column;align-items:center;gap:var(--s2);
  opacity:.45}
.sc-line{width:1px;height:44px;background:rgba(242,237,227,.25);
  position:relative;overflow:hidden}
.sc-line::after{content:'';position:absolute;top:-100%;width:100%;height:100%;
  background:rgba(242,237,227,.7);animation:sc-drop 2.2s ease infinite}
@keyframes sc-drop{0%{top:-100%}60%,100%{top:200%}}
.sc-txt{font-size:.6rem;letter-spacing:.18em;text-transform:uppercase;
  color:rgba(242,237,227,.4);writing-mode:vertical-rl}

/* ─── SEARCH ─── */
.search-sec{background:var(--cafe-soft);padding-block:clamp(var(--s12),6vw,var(--s20))}
.search-wrap{max-width:780px;margin-inline:auto;
  padding-inline:clamp(var(--s6),5vw,var(--s16));text-align:center}
.search-hed{font-family:var(--display);font-size:var(--t-xl);font-weight:400;
  margin-bottom:var(--s8);line-height:1.15;color:var(--ink)}
.search-hed em{color:var(--verde);font-style:italic}
.sbar{display:flex;background:var(--surf);
  border:1.5px solid rgba(27,20,9,.1);border-radius:var(--r-full);
  padding:var(--s2) var(--s2) var(--s2) var(--s6);gap:var(--s2);
  align-items:center;
  box-shadow:0 2px 16px rgba(27,20,9,.05),0 8px 40px rgba(27,20,9,.04);
  transition:border-color var(--dur),box-shadow var(--dur)}
.sbar:focus-within{border-color:var(--verde);
  box-shadow:0 2px 16px rgba(58,107,71,.1),0 0 0 4px rgba(58,107,71,.06)}
.sbar input{flex:1;min-width:0;border:none;outline:none;background:transparent;
  font:inherit;font-size:var(--t-md);color:var(--ink)}
.sbar input::placeholder{color:rgba(240,232,212,.34)}
.sbtn{display:inline-flex;align-items:center;gap:var(--s2);
  padding:11px 22px;background:var(--ink);color:var(--parch);
  font-size:var(--t-sm);font-weight:600;border-radius:var(--r-full);flex-shrink:0;
  transition:background var(--dur),transform var(--dur) var(--ease)}
.sbtn:hover{background:var(--selva);transform:scale(1.02)}
.pills{display:flex;flex-wrap:wrap;gap:var(--s2);margin-top:var(--s4);justify-content:center}
.pill{display:inline-flex;align-items:center;gap:6px;padding:5px 14px;
  border:1px solid rgba(184,140,50,.5);border-radius:var(--r-full);
  font-size:var(--t-2xs);font-weight:600;color:rgba(27,20,9,.62);
  transition:all var(--dur) var(--ease);cursor:pointer}
.pill:hover{background:var(--verde);color:#fff;border-color:transparent}
.pill svg{width:11px;height:11px;flex-shrink:0}

/* ─── SECTION SHARED ─── */
.sec{padding-block:clamp(var(--s12),7vw,var(--s24))}
.inner{max-width:var(--max);margin-inline:auto;padding-inline:clamp(var(--s6),5vw,var(--s16))}
.eyebrow{display:inline-flex;align-items:center;gap:var(--s3);
  font-size:var(--t-2xs);font-weight:700;text-transform:uppercase;letter-spacing:.14em;
  color:rgba(27,20,9,.38);margin-bottom:var(--s4)}
.eyebrow::before{content:'';display:block;width:18px;height:1px;background:currentColor;opacity:.7}
.sec-h{font-family:var(--display);font-size:var(--t-xl);font-weight:400;
  letter-spacing:-.02em;margin-bottom:var(--s3);color:var(--ink)}
.sec-h em{font-style:italic;color:var(--verde)}
.sec-p{font-size:var(--t-md);color:rgba(27,20,9,.5);max-width:52ch;
  margin-bottom:clamp(var(--s6),3vw,var(--s10))}

/* ─── CATEGORIES (H-SCROLL) ─── */
.cat-sec{background:var(--surf)}
.cat-hdr{display:flex;justify-content:space-between;align-items:flex-end;
  margin-bottom:clamp(var(--s8),4vw,var(--s12))}
.see-all{display:flex;align-items:center;gap:var(--s2);font-size:var(--t-sm);
  font-weight:600;color:var(--verde);transition:gap var(--dur)}
.see-all:hover{gap:var(--s3)}
.see-all svg{width:14px;height:14px}

.cat-scroller-wrap{
  position:relative;
  padding-left:calc(max(0px,(100vw - var(--max)) / 2) + clamp(var(--s6),5vw,var(--s16)));
}
.cat-scroller-wrap::after{
  content:'';position:absolute;top:0;right:0;bottom:0;
  width:80px;
  background:linear-gradient(to right,transparent,var(--surf));
  pointer-events:none;z-index:1;
}
.cat-scroll{display:flex;gap:var(--s4);overflow-x:auto;
  scroll-snap-type:x mandatory;scrollbar-width:none;
  -webkit-overflow-scrolling:touch;padding-bottom:4px}
.cat-scroll::-webkit-scrollbar{display:none}

.ccard{flex:0 0 240px;height:340px;border-radius:var(--r-xl);overflow:hidden;
  position:relative;scroll-snap-align:start;cursor:pointer;
  background:var(--selva)}
.ccard-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;
  transition:transform .65s var(--ease),filter .4s}
.ccard:hover .ccard-bg{transform:scale(1.07)}
.ccard::after{content:'';position:absolute;inset:0;
  background:linear-gradient(to top,rgba(10,20,14,.85) 0%,rgba(10,20,14,.15) 55%,transparent 100%);
  transition:opacity .4s}
.ccard:hover::after{opacity:.9}
.ccard-body{position:absolute;bottom:0;left:0;right:0;padding:var(--s6);z-index:1}
.ccard-icon{width:34px;height:34px;margin-bottom:var(--s2);
  background:rgba(242,237,227,.12);border-radius:var(--r-sm);
  display:flex;align-items:center;justify-content:center;
  backdrop-filter:blur(6px);transition:background .3s}
.ccard:hover .ccard-icon{background:rgba(130,201,148,.2)}
.ccard-icon svg{width:15px;height:15px;stroke:#F2EDE3;fill:none;
  stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ccard-name{font-family:var(--display);font-size:1.45rem;font-weight:400;
  color:#F2EDE3;line-height:1.05;margin-bottom:var(--s1)}
.ccard-n{font-size:var(--t-2xs);color:rgba(242,237,227,.45);
  text-transform:uppercase;letter-spacing:.1em}
.ccard-wide{flex:0 0 360px;height:340px}

/* Vista expandida: todas las categorías en cuadrícula */
.cat-scroller-wrap.is-grid::after{opacity:0}
.cat-scroll.is-grid{display:grid;overflow:visible;scroll-snap-type:none;
  grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}
.cat-scroll.is-grid .ccard,
.cat-scroll.is-grid .ccard-wide{flex:none;width:auto;height:300px}
.see-all .sa-less{display:none}
.see-all.is-open .sa-more{display:none}
.see-all.is-open .sa-less{display:inline}
.see-all.is-open svg{transform:rotate(90deg)}
.see-all svg{transition:transform var(--dur)}

/* ─── FEATURED EDITORIAL ─── */
.feat-sec{background:var(--parch)}
.feat-grid{display:grid;grid-template-columns:3fr 2fr;
  gap:var(--s4);align-items:stretch}
.pcard{position:relative;border-radius:var(--r-xl);overflow:hidden;
  cursor:pointer;background:var(--selva)}
.pcard img{width:100%;height:100%;object-fit:cover;
  transition:transform .7s var(--ease);display:block}
.pcard:hover img{transform:scale(1.05)}
.pcard-ov{position:absolute;inset:0;
  background:linear-gradient(to top,rgba(10,18,12,.9) 0%,rgba(10,18,12,.15) 60%,transparent 100%);
  padding:var(--s6);display:flex;flex-direction:column;justify-content:flex-end;
  transition:background .4s}
.ptag{display:inline-flex;align-items:center;gap:4px;
  padding:3px 11px;background:rgba(191,80,40,.85);border-radius:var(--r-full);
  font-size:.62rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;
  color:#fff;width:fit-content;margin-bottom:var(--s3)}
.pname{font-family:var(--display);
  font-size:clamp(1.1rem,.9rem + 1.5vw,2rem);
  color:#F2EDE3;line-height:1.05;margin-bottom:var(--s2)}
.pdesc{font-size:var(--t-sm);color:rgba(242,237,227,.6);line-height:1.5;
  margin-bottom:var(--s4);display:-webkit-box;-webkit-line-clamp:2;
  -webkit-box-orient:vertical;overflow:hidden}
.pmeta{display:flex;gap:var(--s4);align-items:center}
.pstars{color:var(--oro);font-size:.7rem;letter-spacing:2px}
.prev{font-size:var(--t-xs);color:rgba(242,237,227,.4)}

/* Hero vertical card */
.pcard-big{grid-row:auto}
.pcard-big img{position:absolute;inset:0}

/* Horizontal small card */
.pcard-sm{display:flex;border-radius:var(--r-lg);overflow:hidden;
  background:#F5ECD7;border:1px solid rgba(40,30,16,.08);
  transition:box-shadow var(--dur) var(--ease),transform var(--dur) var(--ease)}
.pcard-sm:hover{box-shadow:var(--sh-md);transform:translateY(-2px)}
.pcard-sm-img{width:130px;flex-shrink:0;overflow:hidden;position:relative}
.pcard-sm-img img{width:100%;height:100%;object-fit:cover;
  transition:transform .5s var(--ease)}
.pcard-sm:hover .pcard-sm-img img{transform:scale(1.07)}
.pcard-sm-body{padding:var(--s4);flex:1;display:flex;flex-direction:column;
  justify-content:center;gap:4px}
.pcard-sm-cat{font-size:.65rem;font-weight:700;text-transform:uppercase;
  letter-spacing:.1em;color:var(--terra)}
.pcard-sm-name{font-family:var(--display);font-size:1.05rem;color:#241C12;line-height:1.2}
.pcard-sm-sub{font-size:var(--t-2xs);color:rgba(40,30,16,.55)}

/* ─── NUMBERS BAND ─── */
.nums-band{background:var(--selva);padding-block:clamp(var(--s12),6vw,var(--s20));
  position:relative;overflow:hidden}
.nums-band::before{content:'MALINALCO';position:absolute;top:50%;left:50%;
  transform:translate(-50%,-50%);font-family:var(--display);
  font-size:clamp(5rem,16vw,14rem);color:rgba(255,255,255,.025);
  white-space:nowrap;pointer-events:none;letter-spacing:-.03em;
  line-height:1;user-select:none}
.nums-grid{display:grid;grid-template-columns:repeat(4,1fr);
  gap:var(--s6);max-width:var(--max);margin-inline:auto;
  padding-inline:clamp(var(--s6),5vw,var(--s16))}
.nitem{text-align:center}
.nval{font-family:var(--display);font-size:clamp(2.5rem,2rem + 2.5vw,5rem);
  font-weight:400;color:#F2EDE3;line-height:1;margin-bottom:var(--s2)}
.nval-suf{color:var(--oro)}
.nlbl{font-size:var(--t-xs);color:rgba(242,237,227,.4);
  text-transform:uppercase;letter-spacing:.1em;line-height:1.5}

/* ─── DEMANDA POR GIRO (la ventana trae su propio CSS) ─── */
.dem-sec{background:#1B1409;border-bottom:1px solid rgba(242,237,227,.08)}
.dem-in{max-width:var(--max);margin-inline:auto;padding:clamp(var(--s12),7vw,var(--s20)) clamp(var(--s6),5vw,var(--s16))}
.dem-in .sec-h{max-width:20ch}
.dem-p{margin-top:var(--s4);max-width:52ch;font-size:var(--t-md);line-height:1.6;color:rgba(242,237,227,.78)}
.dem-bus{display:block;width:100%;max-width:460px;margin-top:var(--s6);text-align:left;cursor:pointer}
.dem-caja{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 18px;border-radius:999px;background:#fff;color:#202124;font-family:Arial,Helvetica,sans-serif;font-size:16px}
.dem-pie{display:block;margin:9px 0 0 18px;font-size:13px;color:rgba(242,237,227,.75)}.dem-pie b{color:var(--verde-lt)}
.dem-chips{display:flex;flex-wrap:wrap;gap:var(--s2);margin-top:var(--s6)}
.dem-chips button{min-height:44px;padding:0 18px;border-radius:var(--r-full);border:1px solid rgba(220,178,74,.5);
  font-size:var(--t-sm);font-weight:600;color:#F2EDE3;cursor:pointer;transition:background var(--dur),color var(--dur)}
.dem-chips button:hover{background:#DCB24A;color:#1F1A12}
.dem-todo{min-height:44px;margin-top:var(--s4);font-size:var(--t-sm);font-weight:600;color:#DCB24A;text-decoration:underline;text-underline-offset:4px;cursor:pointer}
@media(max-width:768px){.dem-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-inline:calc(-1*var(--s6));padding-inline:var(--s6)}.dem-chips button{flex:none}}

/* ─── B2B + PRICING ─── */
.b2b-sec{background:#1B1409;position:relative;overflow:hidden}
.b2b-sec::before{content:'';position:absolute;top:-10%;right:-5%;
  width:55%;height:120%;
  background:radial-gradient(ellipse at 80% 50%,rgba(220,178,74,.10) 0%,transparent 65%);
  pointer-events:none}
.b2b-inner{max-width:var(--max);margin-inline:auto;
  padding:clamp(var(--s16),9vw,var(--s24)) clamp(var(--s6),5vw,var(--s16));
  display:grid;grid-template-columns:1fr 1fr;gap:clamp(var(--s12),6vw,var(--s20));
  align-items:center}
.b2b-text .eyebrow{color:rgba(197,155,28,.65)}
.b2b-text .eyebrow::before{background:rgba(197,155,28,.5);opacity:1}
.b2b-text .sec-h{color:#F2EDE3;margin-bottom:var(--s4)}
.b2b-text .sec-p{color:rgba(242,237,227,.62);margin-bottom:var(--s8);
  max-width:46ch;text-wrap:balance;line-height:1.7}
.b2b-power{margin:calc(-1 * var(--s4)) 0 var(--s6);padding:var(--s4) var(--s5);border-radius:14px;
  background:linear-gradient(135deg,rgba(220,178,74,.14),rgba(28,59,40,.28));
  border:1px solid rgba(220,178,74,.32);border-left:4px solid var(--oro);
  font-size:var(--t-md);line-height:1.6;color:rgba(242,237,227,.92);max-width:56ch}
.b2b-power strong{color:#E6D08A;font-weight:700}
.b2b-power a{white-space:nowrap;font-weight:600;color:var(--verde-lt)}
.b2b-cta{display:inline-flex;align-items:center;gap:var(--s2);
  padding:13px 26px;background:var(--verde);color:#fff;
  font-size:var(--t-sm);font-weight:700;border-radius:var(--r-full);
  transition:transform var(--dur) var(--ease),box-shadow var(--dur),background var(--dur)}
.b2b-cta:hover{transform:translateY(-2px);background:var(--verde-lt);color:var(--selva);box-shadow:0 8px 28px rgba(58,107,71,.32)}

/* Pricing cards */
.pcards{display:flex;flex-direction:column;gap:var(--s3)}
.pcrd{background:rgba(242,237,227,.04);border:1px solid rgba(242,237,227,.07);
  border-radius:var(--r-xl);padding:var(--s6) var(--s6);
  display:flex;justify-content:space-between;align-items:center;gap:var(--s4);
  transition:background var(--dur),border-color var(--dur),box-shadow var(--dur),transform var(--dur) var(--ease);
  transform-origin:center;will-change:transform;
  cursor:pointer}
.pcrd:hover{background:rgba(242,237,227,.07);border-color:rgba(242,237,227,.14);
  transform:translateY(-6px) scale(1.025);
  box-shadow:0 18px 48px rgba(0,0,0,.28)}
.pcrd.star{background:rgba(58,107,71,.18);border-color:rgba(58,107,71,.38)}
.pcrd.star:hover{background:rgba(58,107,71,.26)}
.plan-badge{font-size:.58rem;font-weight:700;text-transform:uppercase;
  letter-spacing:.12em;color:var(--verde-lt);background:rgba(130,201,148,.12);
  padding:3px 8px;border-radius:var(--r-full);display:inline-block;vertical-align:middle;
  font-family:var(--body);font-style:normal;white-space:nowrap}
.plan-name{font-family:var(--display);font-size:1.34rem;font-style:italic;
  font-weight:400;color:#F2EDE3;line-height:1.1;margin-bottom:3px}
.plan-sub{font-size:var(--t-xs);line-height:1.4;color:rgba(242,237,227,.65)}
.plan-price{text-align:right;flex-shrink:0}
.plan-amt{font-family:'Fraunces',var(--display);font-size:1.7rem;font-weight:500;
  color:#F2EDE3;white-space:nowrap;line-height:1.1;font-variant-numeric:lining-nums}
.plan-per{font-size:var(--t-2xs);color:#E7C86A;margin-top:3px}
.b2b-libres{margin:0 0 var(--s6);font-size:var(--t-sm);line-height:1.8;color:rgba(242,237,227,.72)}
.libre-chip{display:inline-block;padding:1px 10px;margin:2px 2px;border-radius:999px;border:1px dashed rgba(220,178,74,.5);color:#E6D08A;font-size:var(--t-2xs);white-space:nowrap}
.plan-cta{display:block;padding:11px 16px;border-radius:999px;font-size:14px;font-weight:700;text-align:center;background:rgba(242,237,227,.08);border:1px solid rgba(242,237,227,.22);color:#F6F0E0}
.pcrd.star .plan-cta{background:linear-gradient(180deg,#E7C86A,#DCB24A);color:#25201A;border-color:transparent}
.pcrd:hover .plan-cta{border-color:rgba(220,178,74,.6)}
/* Tarjeta de plan: nombre y precio en el mismo renglón, beneficios y botón a todo lo ancho */
.pcrd{flex-direction:column;align-items:stretch}
.plan-top{display:flex;justify-content:space-between;align-items:flex-start;gap:var(--s4)}
.plan-amt small{font-family:var(--body);font-size:var(--t-2xs);font-weight:400;color:rgba(242,237,227,.6);margin-left:2px}
.pcrd .plan-feats li{font-size:var(--t-sm);line-height:1.45}
.pcrd .plan-feats li>svg{margin-top:5px}
.plan-feats{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px}
.plan-feats li{display:flex;gap:7px;align-items:flex-start;
  font-size:var(--t-2xs);color:rgba(242,237,227,.62);line-height:1.35}
.plan-feats svg{width:11px;height:11px;flex-shrink:0;margin-top:2px;color:var(--verde-lt)}
.pcrd.star .plan-feats li{color:rgba(242,237,227,.78)}
.plan-feats li.oj-feat{color:#E6D08A;font-weight:600}
.plan-feats li.oj-feat strong{color:#F0DC9A;font-weight:800}
.plan-feats li.oj-feat svg{width:16px;height:16px;margin-top:0;align-self:flex-start;animation:ojEye 2.6s ease-in-out infinite}
.plan-feats li.oj-feat span{flex:1;min-width:0}
.pcrd.star .plan-feats li.oj-feat{color:#E6D08A}

/* Pulsos elegantes de la landing (card popular, CTA y "Malinalco" del título) */
@keyframes starGlow{
  0%,100%{box-shadow:0 0 0 0 rgba(130,201,148,0)}
  50%{box-shadow:0 0 0 4px rgba(130,201,148,.18),0 12px 36px rgba(58,107,71,.28)}
}
.pcrd.star{animation:starGlow 3s ease-in-out infinite}
.pcrd.star:hover{animation:none}
@keyframes ctaGlow{
  0%,100%{box-shadow:0 0 0 0 rgba(58,107,71,0)}
  50%{box-shadow:0 0 0 4px rgba(130,201,148,.22),0 10px 30px rgba(58,107,71,.35)}
}
.b2b-cta{animation:ctaGlow 2.6s ease-in-out infinite}
.b2b-cta:hover{animation:none}
@keyframes maliGlow{
  0%,100%{text-shadow:0 0 0 rgba(130,201,148,0)}
  50%{text-shadow:0 0 18px rgba(130,201,148,.55)}
}
.mali-pulse{animation:maliGlow 3s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){
  .pcrd.star,.b2b-cta,.mali-pulse{animation:none}
}

/* Mensual / anual: las tarjetas traen los dos precios y aquí se muestra uno */
.pcards[data-periodo=mensual] .p-anio,.pcards[data-periodo=anual] .p-mes{display:none}
.per-sw{display:flex;gap:6px;padding:5px;border-radius:999px;background:rgba(242,237,227,.06);border:1px solid rgba(242,237,227,.18)}
.per-sw button{flex:1 1 0;min-height:44px;padding:8px 12px;border-radius:999px;font-size:var(--t-sm);font-weight:700;color:rgba(242,237,227,.8);white-space:nowrap}
.per-sw button[data-periodo=anual]{flex-grow:1.7}
.per-sw b{margin-left:6px;font-weight:700;color:#E7C86A}
.per-sw button[aria-pressed=true]{background:#F2EDE3;color:#25201A}
.per-sw button[aria-pressed=true] b{color:#7A5A0E}
.b2b-baja{margin-top:var(--s2);padding:var(--s4) var(--s5);border-radius:var(--r-lg);border:1px solid rgba(130,201,148,.3);
  font-size:var(--t-sm);line-height:1.55;color:rgba(242,237,227,.78)}
.b2b-baja strong{color:var(--verde-lt)}
.b2b-baja span{white-space:nowrap;opacity:.75}

/* Banner Fundadores (gancho de lanzamiento) */
.founders{display:flex;gap:var(--s4);align-items:center;
  background:linear-gradient(135deg,rgba(200,150,60,.14),rgba(58,107,71,.14));
  border:1px solid rgba(200,150,60,.28);border-radius:var(--r-xl);
  padding:var(--s4) var(--s5)}
.founders-mark{flex-shrink:0;font-size:1.3rem;line-height:1.2}
.founders-copy{font-size:var(--t-sm);color:rgba(242,237,227,.78);line-height:1.5}
.founders-copy strong{color:#E7C86A;font-weight:700}

/* ─── Modal "Cómo funciona" ─── */
.hiw-overlay{position:fixed;inset:0;z-index:600;display:none;align-items:center;justify-content:center;
  padding:var(--s5);background:rgba(10,12,8,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.hiw-overlay:not([hidden]){display:flex}
.hiw-box{position:relative;width:100%;max-width:520px;max-height:90vh;overflow-y:auto;
  background:var(--surf);border:1px solid rgba(242,237,227,.1);border-radius:var(--r-xl);
  padding:var(--s10) var(--s8) var(--s8);box-shadow:0 24px 80px rgba(0,0,0,.5);
  animation:hiw-in .32s var(--ease)}
@keyframes hiw-in{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:none}}
.hiw-close{position:absolute;top:var(--s4);right:var(--s4);width:34px;height:34px;border-radius:50%;
  display:flex;align-items:center;justify-content:center;color:rgba(240,232,212,.6);
  border:1px solid rgba(242,237,227,.12);transition:color var(--dur),border-color var(--dur)}
.hiw-close:hover{color:var(--ink);border-color:rgba(242,237,227,.3)}
.hiw-eyebrow{font-size:var(--t-2xs);font-weight:700;text-transform:uppercase;letter-spacing:.14em;
  color:var(--oro);margin-bottom:var(--s2)}
.hiw-title{font-family:var(--display);font-size:var(--t-lg);font-weight:400;color:var(--ink);
  margin-bottom:var(--s6);line-height:1.15}
.hiw-title em{font-style:italic;color:var(--verde)}
.hiw-sub{font-size:var(--t-sm);line-height:1.65;color:var(--ink);opacity:.62;margin:0 0 var(--s6)}
.if-error{margin-top:var(--s3);font-size:var(--t-xs);color:var(--terra);text-align:center}
.hiw-steps{display:flex;flex-direction:column;gap:var(--s5);margin-bottom:var(--s6)}
.hiw-steps li{display:flex;gap:var(--s4);align-items:flex-start}
.hiw-extra{margin:4px 0 18px;font-size:14px;line-height:1.55;opacity:.85}
.hiw-baja{margin:0 0 var(--s4);padding:var(--s4);border-radius:var(--r-lg);border:1px solid rgba(130,201,148,.3);
  font-size:14px;line-height:1.55;color:rgba(240,232,212,.75)}
.hiw-baja strong{color:var(--verde-lt)}
.hiw-mail{display:block;padding:14px 0 0;text-align:center;font-size:14px;color:rgba(240,232,212,.75);text-decoration:underline}
.hiw-num{flex-shrink:0;width:30px;height:30px;border-radius:50%;background:var(--verde);
  color:#fff;font-weight:700;font-size:var(--t-sm);display:flex;align-items:center;justify-content:center}
.hiw-steps li div{display:flex;flex-direction:column;gap:2px}
.hiw-steps strong{font-size:var(--t-md);font-weight:600;color:var(--ink)}
.hiw-steps span{font-size:var(--t-sm);color:rgba(240,232,212,.62);line-height:1.5}
.hiw-hl{color:var(--oro);font-weight:600}
.hiw-cta{display:inline-flex;align-items:center;justify-content:center;gap:var(--s2);width:100%;
  padding:14px 26px;background:var(--verde);color:#fff;font-size:var(--t-sm);font-weight:700;
  border-radius:var(--r-full);transition:background var(--dur),transform var(--dur) var(--ease)}
.hiw-cta:hover{background:var(--verde-lt);color:var(--selva);transform:translateY(-2px)}
body.hiw-open{overflow:hidden}

/* ─── Modales de documentos y contacto ─── */
.doc-body{font-size:var(--t-sm);line-height:1.65;color:rgba(240,232,212,.72)}
.doc-body h4{font-size:var(--t-sm);font-weight:700;color:var(--ink);margin:var(--s5) 0 var(--s1)}
.doc-body h4:first-of-type{margin-top:0}
.doc-body p{margin-bottom:var(--s3)}
.doc-body strong{color:var(--ink);font-weight:600}
.doc-body a{color:var(--verde-lt);text-decoration:underline;text-underline-offset:2px}
.doc-updated{margin-top:var(--s6);font-size:var(--t-2xs);color:rgba(240,232,212,.42)}
.art-modal-img{width:calc(100% + var(--s8) + var(--s8));
  margin:calc(var(--s10) * -1) calc(var(--s8) * -1) var(--s5);
  height:190px;object-fit:cover;object-position:center;display:block;
  border-radius:var(--r-xl) var(--r-xl) 0 0}
.art-meta{font-size:var(--t-2xs);text-transform:uppercase;letter-spacing:.1em;
  color:rgba(240,232,212,.5);margin-bottom:var(--s6)}
.art-meta b{color:var(--oro);font-weight:700}
.cform{display:flex;flex-direction:column;gap:var(--s4)}
.cf-field{display:flex;flex-direction:column;gap:6px}
.cf-field label{font-size:var(--t-2xs);font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:rgba(240,232,212,.55)}
.cf-field input,.cf-field select,.cf-field textarea{width:100%;padding:12px 14px;background:rgba(242,237,227,.04);
  border:1px solid rgba(242,237,227,.14);border-radius:12px;color:var(--ink);font-size:var(--t-sm);
  font-family:inherit;transition:border-color var(--dur)}
.cf-field textarea{resize:vertical;min-height:88px}
.cf-field input::placeholder,.cf-field textarea::placeholder{color:rgba(240,232,212,.32)}
.cf-field input:focus,.cf-field select:focus,.cf-field textarea:focus{outline:none;border-color:var(--verde-lt)}
.cf-field select{appearance:none;-webkit-appearance:none;cursor:pointer}
.cform .hiw-cta{margin-top:var(--s1)}
.cf-alt{margin-top:var(--s4);text-align:center;font-size:var(--t-2xs);color:rgba(240,232,212,.5)}
.cf-alt a{color:var(--verde-lt)}
.ft-contact{display:flex;flex-direction:column;gap:var(--s2);margin-top:var(--s1)}
.ft-contact a{display:inline-flex;align-items:center;gap:8px;font-size:var(--t-sm);color:rgba(240,232,212,.72);transition:color var(--dur)}
.ft-contact a:hover{color:var(--verde-lt)}
.ft-contact svg{width:15px;height:15px;flex-shrink:0;color:var(--verde-lt)}

/* ─── ARTICLES ─── */
.art-sec{background:var(--parch)}
.art-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:var(--s5)}
.acard{background:#F5ECD7;border-radius:var(--r-xl);overflow:hidden;cursor:pointer;
  text-decoration:none;color:inherit;
  border:1px solid rgba(40,30,16,.08);
  transition:transform var(--dur) var(--ease),box-shadow var(--dur)}
.art-all{display:flex;justify-content:center;margin-top:var(--s8)}
.art-all a{display:inline-flex;align-items:center;gap:8px;padding:13px 28px;
  border-radius:9999px;background:var(--selva);color:#F5ECD7;font-weight:700;
  font-size:.95rem;text-decoration:none;transition:transform var(--dur) var(--ease),box-shadow var(--dur)}
.art-all a:hover{transform:translateY(-2px);box-shadow:var(--sh-lg)}
.acard:focus-visible{outline:2px solid var(--oro);outline-offset:3px}
.acard:hover{transform:translateY(-5px);box-shadow:var(--sh-lg)}
.acard-img{aspect-ratio:16/9;overflow:hidden;background:var(--selva)}
.acard-img img{width:100%;height:100%;object-fit:cover;
  transition:transform .6s var(--ease)}
.acard:hover .acard-img img{transform:scale(1.07)}
.acard-body{padding:var(--s6)}
.atag{font-size:.65rem;font-weight:700;text-transform:uppercase;
  letter-spacing:.12em;color:#2E5A3E;margin-bottom:var(--s2)}
.atitle{font-family:var(--display);font-size:1.15rem;line-height:1.2;
  color:#241C12;margin-bottom:var(--s3)}
.aexc{font-size:var(--t-sm);color:rgba(40,30,16,.6);line-height:1.6;
  margin-bottom:var(--s4);display:-webkit-box;-webkit-line-clamp:2;
  -webkit-box-orient:vertical;overflow:hidden}
.afoot{display:flex;justify-content:space-between;align-items:center;
  padding-top:var(--s4);border-top:1px solid rgba(40,30,16,.1)}
.adate{font-size:var(--t-xs);color:rgba(40,30,16,.5)}
.aread{font-size:var(--t-xs);font-weight:700;color:#2E5A3E;
  display:flex;align-items:center;gap:4px;transition:gap var(--dur)}
.acard:hover .aread{gap:8px}
.aread svg{width:12px;height:12px}

/* ─── FOOTER ─── */
footer{background:var(--espresso);padding-block:clamp(var(--s12),7vw,var(--s20));
  border-top:1px solid rgba(220,178,74,.10)}
.ft-inner{max-width:var(--max);margin-inline:auto;
  padding-inline:clamp(var(--s6),5vw,var(--s16))}
.ft-top{display:grid;grid-template-columns:2.2fr 1fr 1fr 1fr;
  gap:clamp(var(--s8),5vw,var(--s16));padding-bottom:var(--s12);
  border-bottom:1px solid rgba(242,237,227,.07)}
.ft-brand p{font-size:var(--t-sm);color:rgba(242,237,227,.38);
  margin-top:var(--s4);line-height:1.75;max-width:30ch}
.ft-col h5{font-size:var(--t-2xs);font-weight:700;text-transform:uppercase;
  letter-spacing:.14em;color:var(--oro);margin-bottom:var(--s5)}
.ft-col a{display:block;font-size:var(--t-sm);color:rgba(242,237,227,.45);
  margin-bottom:var(--s3);transition:color var(--dur)}
.ft-col a:hover{color:rgba(242,237,227,.9)}
.ft-col a.ft-gold{color:var(--oro)}
.ft-col a.ft-gold:hover{color:#EBC66A}
.ft-bot{display:flex;justify-content:space-between;flex-wrap:wrap;gap:var(--s4);
  padding-top:var(--s8)}
.ft-bot p{font-size:var(--t-xs);color:rgba(242,237,227,.42)}
.ft-bot p:last-child{color:rgba(242,237,227,.78);font-weight:500}
.ft-heart{color:var(--terra)}

/* ─── THEME TOGGLE ─── */
#ttog{position:fixed;bottom:var(--s6);right:var(--s6);z-index:500;
  width:44px;height:44px;display:flex;align-items:center;justify-content:center;
  background:var(--surf);border:1px solid rgba(27,20,9,.1);border-radius:var(--r-full);
  box-shadow:0 4px 16px rgba(27,20,9,.1);
  transition:transform var(--dur) var(--ease),box-shadow var(--dur),background var(--dur)}
#ttog:hover{transform:scale(1.1) rotate(14deg);box-shadow:0 8px 24px rgba(27,20,9,.14)}
[data-theme=dark] #ttog{background:#252015;border-color:rgba(242,237,227,.1)}
#ttog svg{width:18px;height:18px;color:var(--ink);transition:color var(--dur)}
[data-theme=dark] #ttog svg{color:#F2EDE3}

/* ─── DARK MODE ─── */
[data-theme=dark] body{background:#1F3623;color:#F0E8D4}
[data-theme=dark]{
  --parch:#1F3623; --surf:#294634; --ink:#F0E8D4; --fog:rgba(240,232,212,.06);
  --selva:#23271F; --cafe-soft:#3B342B
}
[data-theme=dark] header.scrolled{background:rgba(28,44,30,.92)}
[data-theme=dark] .sbar{background:rgba(255,255,255,.04);border-color:rgba(242,237,227,.08)}
[data-theme=dark] .sbar input{color:#F0E8D4}
[data-theme=dark] .sbtn{background:#F0E8D4;color:#1F3623}
[data-theme=dark] .pill{border-color:rgba(220,178,74,.55);color:rgba(255,255,255,.9)}
[data-theme=dark] .pcard-sm{background:#F5ECD7;border-color:rgba(40,30,16,.08)}
[data-theme=dark] .pcard-sm-name{color:#241C12}
[data-theme=dark] .acard{background:#F5ECD7;border-color:rgba(40,30,16,.08)}
[data-theme=dark] .atitle{color:#241C12}
[data-theme=dark] .afoot{border-top-color:rgba(40,30,16,.1)}
[data-theme=dark] .search-hed{color:#F0E8D4}
[data-theme=dark] .sec-h{color:#F0E8D4}
[data-theme=dark] .sec-p{color:rgba(240,232,212,.7)}
[data-theme=dark] .eyebrow{color:rgba(240,232,212,.6)}
[data-theme=dark] .cat-sec{background:#294634}
[data-theme=dark] .cat-scroller-wrap::after{background:linear-gradient(to right,transparent,#294634)}
[data-theme=dark] .feat-sec{background:#1F3623}
[data-theme=dark] .hcta{background:rgba(242,237,227,.1);border:1px solid rgba(242,237,227,.15);color:#F0E8D4}
[data-theme=dark] .logo-name{color:#F0E8D4}
[data-theme=dark] nav.dnav a{color:#EBC66A}
[data-theme=dark] .mnav{background:#294634}
[data-theme=dark] .mnav a:not(.mnav-cta){color:#F0E8D4;border-bottom-color:rgba(242,237,227,.07)}

/* ─── SCROLL REVEAL ─── */
.rv{opacity:0;transform:translateY(28px);
  transition:opacity .75s var(--ease),transform .75s var(--ease)}
.rv.in{opacity:1;transform:translateY(0)}
.rv-d1{transition-delay:.08s}
.rv-d2{transition-delay:.16s}
.rv-d3{transition-delay:.24s}
.rv-d4{transition-delay:.32s}

/* ─── FAQ ─── */
.faq-sec{background:var(--stone)}
.faq-list{max-width:60ch;margin:var(--s10) auto 0;
  display:flex;flex-direction:column;gap:var(--s3)}
.faq-item{border:1px solid var(--fog);border-radius:14px;
  background:var(--surf);overflow:visible;transform-origin:center;
  animation:faqBeat 2.2s ease-in-out infinite;
  transition:border-color var(--dur),background var(--dur),box-shadow var(--dur),transform .28s cubic-bezier(.2,.7,.3,1)}
.faq-item:nth-of-type(2n){animation-delay:.55s}
.faq-item:nth-of-type(3n){animation-delay:1.1s}
.faq-item:nth-of-type(4n){animation-delay:1.65s}
@keyframes faqBeat{
  0%{box-shadow:0 0 0 0 rgba(220,178,74,0),0 4px 16px rgba(0,0,0,.1);border-color:var(--fog);transform:scale(1)}
  45%{box-shadow:0 0 0 7px rgba(220,178,74,.16),0 10px 26px rgba(0,0,0,.14);border-color:rgba(220,178,74,.6);transform:scale(1.012)}
  70%{box-shadow:0 0 0 12px rgba(220,178,74,0),0 6px 20px rgba(0,0,0,.12);border-color:rgba(220,178,74,.4);transform:scale(1)}
  100%{box-shadow:0 0 0 0 rgba(220,178,74,0),0 4px 16px rgba(0,0,0,.1);border-color:var(--fog);transform:scale(1)}}
.faq-item:hover{animation:none;transform:scale(1.02);border-color:rgba(220,178,74,.55);
  box-shadow:0 10px 28px rgba(0,0,0,.14)}
.faq-item[open]{background:#F5ECD7;border-color:rgba(220,178,74,.72);
  box-shadow:0 6px 24px rgba(0,0,0,.14);animation:faqGold 1.5s cubic-bezier(.2,.7,.3,1)}
.faq-item[open]:hover{transform:scale(1.015)}
@keyframes faqGold{
  0%{box-shadow:0 0 0 0 rgba(220,178,74,.85),0 6px 24px rgba(0,0,0,.14);border-color:rgba(220,178,74,1)}
  22%{box-shadow:0 0 0 16px rgba(220,178,74,0),0 6px 24px rgba(0,0,0,.14);border-color:rgba(220,178,74,.85)}
  40%{box-shadow:0 0 0 0 rgba(220,178,74,.7),0 6px 24px rgba(0,0,0,.14);border-color:rgba(231,200,106,1)}
  62%{box-shadow:0 0 0 14px rgba(220,178,74,0),0 6px 24px rgba(0,0,0,.14);border-color:rgba(220,178,74,.85)}
  78%{box-shadow:0 0 0 0 rgba(220,178,74,.4),0 6px 24px rgba(0,0,0,.14)}
  100%{box-shadow:0 0 0 10px rgba(220,178,74,0),0 6px 24px rgba(0,0,0,.14);border-color:rgba(220,178,74,.72)}}
@media (prefers-reduced-motion:reduce){
  .faq-item:hover,.faq-item[open]:hover{transform:none}
  .faq-item,.faq-item[open]{animation:none}}
.faq-item[open] summary{color:#241C12}
.faq-item[open] summary:hover{color:#8A5E16}
.faq-item[open] summary .faq-ic{color:#B0842C}
.faq-item[open] .faq-a{color:rgba(40,30,16,.72)}
.faq-item[open] .faq-a a{color:#8A5E16}
.faq-item summary{list-style:none;cursor:pointer;
  display:flex;align-items:center;justify-content:space-between;gap:var(--s4);
  padding:var(--s5) var(--s6);font-family:var(--body);
  font-size:var(--t-md);font-weight:600;color:var(--ink);
  transition:color var(--dur)}
.faq-item summary::-webkit-details-marker{display:none}
.faq-item summary:hover{color:var(--oro)}
.faq-item summary .faq-ic{flex:none;width:20px;height:20px;color:var(--oro);
  transition:transform var(--dur) var(--ease)}
.faq-item[open] summary .faq-ic{transform:rotate(45deg)}
.faq-item .faq-a{padding:0 var(--s6) var(--s5);
  font-size:var(--t-sm);line-height:1.65;color:rgba(27,20,9,.62)}
.faq-item .faq-a a{color:var(--oro);text-decoration:underline;text-underline-offset:2px}
[data-theme=dark] .faq-sec{background:#1F3623}
[data-theme=dark] .faq-item summary{color:#F0E8D4}
[data-theme=dark] .faq-item .faq-a{color:rgba(240,232,212,.6)}
[data-theme=dark] .faq-item[open]{background:#F5ECD7}
[data-theme=dark] .faq-item[open] summary{color:#241C12}
[data-theme=dark] .faq-item[open] summary:hover{color:#8A5E16}
[data-theme=dark] .faq-item[open] .faq-a{color:rgba(40,30,16,.72)}

/* ─── VOLVER ARRIBA ─── */
.to-top{position:fixed;right:clamp(18px,4vw,34px);bottom:clamp(18px,4vw,34px);
  z-index:500;width:52px;height:52px;border-radius:50%;
  display:flex;align-items:center;justify-content:center;
  background:rgba(27,20,9,.55);backdrop-filter:blur(10px);
  border:1px solid rgba(220,178,74,.55);color:var(--oro);
  box-shadow:0 10px 30px rgba(0,0,0,.28);cursor:pointer;
  opacity:0;visibility:hidden;transform:translateY(14px) scale(.9);
  transition:opacity .35s var(--ease),transform .35s var(--ease),
    visibility .35s,background .3s,color .3s}
.to-top.show{opacity:1;visibility:visible;transform:translateY(0) scale(1)}
.to-top:hover{background:var(--oro);color:var(--ink);transform:translateY(-3px) scale(1.05)}
.to-top svg{width:20px;height:20px}
.to-top .tt-ring{position:absolute;inset:-4px;border-radius:50%;
  border:1px solid rgba(220,178,74,.18);animation:tt-pulse 2.8s var(--ease) infinite}
@keyframes tt-pulse{0%{transform:scale(.86);opacity:.7}70%{transform:scale(1.15);opacity:0}100%{opacity:0}}
@media(prefers-reduced-motion:reduce){.to-top .tt-ring{animation:none}}

/* ─── RESPONSIVE ─── */
@media(max-width:1024px){
  .feat-grid{grid-template-columns:1fr 1fr}
  .pcard-big{grid-row:auto;aspect-ratio:4/3}
  .nums-grid{grid-template-columns:repeat(2,1fr)}
  .b2b-inner{grid-template-columns:1fr}
  .ft-top{grid-template-columns:1fr 1fr}
}
@media(max-width:768px){
  nav.dnav,.hcta{display:none}
  .hbg{display:flex}
  .feat-grid{grid-template-columns:1fr}
  .pcard-big{aspect-ratio:4/3}
  .art-grid{grid-template-columns:1fr}
  .ft-top{grid-template-columns:1fr}
  .ccard{flex:0 0 200px;height:280px}
  .ccard-wide{flex:0 0 290px}
  #ttog{bottom:var(--s4);right:var(--s4)}
  .scroll-cue{display:none}
}
@media(max-width:480px){
  .hero-btns{flex-direction:column}
  .btn-h-p,.btn-h-s{width:100%;justify-content:center}
  .nums-grid{grid-template-columns:repeat(2,1fr);gap:var(--s8)}
  .hero-stats{gap:var(--s6)}
  .b2b-inner{padding-block:var(--s12)}
}
.oj-full{display:none}
@media(max-width:768px){
  /* Celular: ligero y tranquilo. Sin grano animado ni latidos continuos. */
  body::after{display:none}
  .faq-item,.gj,.pcrd.star,.b2b-cta,.mali-pulse,.to-top .tt-ring,.plan-feats li.oj-feat svg,.hero-oj svg,.gj-eye{animation:none}
  .rv{transform:none}
  .hero-content{padding-top:calc(var(--hh) + var(--s10));padding-bottom:var(--s8)}
  .hero-eyebrow{margin-bottom:var(--s5)}
  .hero-h1,.hero-sub{margin-bottom:var(--s6)}
  .hero-btns{margin-bottom:var(--s5);gap:var(--s3)}
  .hero-owner{margin-top:0;margin-bottom:var(--s5);line-height:2}
  .hero-stats{padding-top:var(--s5);gap:var(--s5) var(--s8)}
  .hero-owner-sep{display:none}.hero-owner a[data-oj-open]{display:block}
  .pcrd{padding:var(--s5)}
  .pcrd:hover{transform:none}
  .b2b-inner{gap:var(--s8)}
  .b2b-text .sec-p{margin-bottom:var(--s6)}
  .b2b-power{margin-top:0}
  .art-grid{gap:var(--s3)}
  .acard{display:flex;border-radius:var(--r-lg)}
  .acard-img{flex:0 0 116px;aspect-ratio:auto}
  .acard-body{flex:1;min-width:0;padding:var(--s4)}
  .acard .aexc,.acard .aread{display:none}
  .acard .atitle{margin-bottom:var(--s2)}
  .acard .afoot{padding-top:0;border-top:0}
  /* El ejemplo del Jaguar va resumido; completo en la ventana (#m-jaguar) */
  #ojo-ejemplo .gj-mas,#ojo-ejemplo .gj-gc,#ojo-ejemplo .gj-gq{display:none}
  .gj-g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:20px 16px 40px}
  .gj-g>:not(.gj-gk){grid-column:1/-1}
  .gj-gk{margin:0;padding:10px}.gj-gk .n{font-size:22px}.gj-gk .l{font-size:11px;line-height:1.3}
  .gj-gh,.gj-gno,.gj-gx{margin:0}
  .oj-full{display:block;width:100%;margin-top:var(--s5);padding:13px 20px;border-radius:var(--r-full);
    font-size:var(--t-sm);font-weight:700;color:#1F1A12;background:linear-gradient(180deg,#F0D77A,#DCB24A)}
  #ojo-ejemplo .live-all{display:block;text-align:center}
  .faq-list{margin-top:0}
  .faq-item summary{padding:var(--s4) var(--s5)}
  .ft-top{grid-template-columns:1fr 1fr}
  .ft-brand{grid-column:1/-1}
}
  `;

// memo: el script de la portada modifica este HTML; abrir la ventana no debe repintarlo.
const Portada = memo(function Portada() {
  return <div dangerouslySetInnerHTML={{ __html: MARKUP }} />;
});

const MARKUP = `<!-- Progress bar -->
<div id="prog"></div>
<!-- Custom cursor -->
<div id="cdot"></div>
<div id="cring"></div>

<!-- ═══════════════════════ HEADER ═══════════════════════ -->
<header id="hdr">
  <div class="hdr-inner">
    <a href="#" class="logo" aria-label="En Malinalco — Inicio">
      <svg class="logo-mark" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M2,16 C3,8.5 9,3.5 16,3.5 C23,3.5 29,8.5 30,16 Z" fill="#3F6B4B"/>
        <path d="M2,16 C3,8.5 9,3.5 16,3.5 C23,3.5 29,8.5 30,16" fill="none" stroke="#2E5A3E" stroke-width="0.6"/>
        <path d="M8,18.4 L24,18.4 L28,26.6 L4,26.6 Z" fill="#CBBBA0"/>
        <path d="M6.6,24.3 L25.4,24.3 M7.5,22 L24.5,22 M8.4,19.9 L23.6,19.9" stroke="#9A8A6E" stroke-width="0.7" stroke-linecap="round"/>
        <path d="M8,18.4 L4,26.6 M24,18.4 L28,26.6" stroke="#A99A7E" stroke-width="0.6"/>
        <rect x="7.6" y="12.9" width="16.8" height="5.6" fill="#BBAA8D"/>
        <rect x="9.4" y="14.2" width="2.4" height="4.3" fill="#33281D"/>
        <rect x="20.2" y="14.2" width="2.4" height="4.3" fill="#33281D"/>
        <path d="M14,18.5 L14,14.6 C14,13.6 14.9,13.1 16,13.1 C17.1,13.1 18,13.6 18,14.6 L18,18.5 Z" fill="#2A2016"/>
        <path d="M16,3.2 C18.4,6.8 22,10.6 25,12.9 L7,12.9 C10,10.6 13.6,6.8 16,3.2 Z" fill="#D9A94A"/>
        <path d="M8.8,11.6 Q16,8.8 23.2,11.6 M10.4,9.6 Q16,7.4 21.6,9.6 M12,7.7 Q16,6.2 20,7.7" stroke="#B0863A" stroke-width="0.55" fill="none"/>
        <circle cx="16" cy="3.4" r="0.7" fill="#B0863A"/>
      </svg>
      <span class="logo-name">en<em>malinalco</em></span>
    </a>

    <nav class="dnav" aria-label="Navegación principal">
      <a href="/directorio">Directorio</a>
      <a href="/mapa">Mapa</a>
      <a href="/historias">Historias</a>
      <a href="#" data-hiw-open aria-haspopup="dialog">¿Cómo funciona?</a>
      <a href="#" data-modal="m-ingresar">Ingresar</a>
    </nav>

    <div style="display:flex;align-items:center;gap:var(--s3)">
      <button type="button" class="ojpill" data-oj-open aria-haspopup="dialog" aria-label="Ver un ejemplo del reporte Ojo de Jaguar">
        <span class="ojpill-eye">${ojoJaguarSVG(20, 'ojpill')}</span><span class="ojpill-t">Ojo de Jaguar</span>
      </button>
      <a href="#negocios" class="hcta">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        Registra tu negocio
      </a>
      <button class="hbg" id="hbg" aria-label="Abrir menú" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    </div>
  </div>
</header>

<!-- Mobile nav -->
<nav class="mnav" id="mnav" aria-label="Menú móvil">
  <a href="/directorio">Directorio <span>→</span></a>
  <a href="/mapa">Mapa <span>→</span></a>
  <a href="/historias">Historias del pueblo <span>→</span></a>
  <a href="#" data-hiw-open>¿Cómo funciona? <span>→</span></a>
  <a href="#" data-oj-open>Ojo de Jaguar <span>→</span></a>
  <a href="#" data-modal="m-ingresar">Ingresar <span>→</span></a>
  <a href="#negocios" class="mnav-cta">Registra tu negocio</a>
</nav>

<!-- ═══════════════════════ HERO ═══════════════════════ -->
<section class="hero" id="hero" aria-label="Portada">
  <div class="hero-bg" id="hero-bg">
    <img src="/img/hero/portada.webp" srcset="/img/hero/portada-m.webp 1100w, /img/hero/portada.webp 1600w" sizes="(max-width:768px) 60vw, 100vw"
         alt="Vista panorámica de Malinalco, Pueblo Mágico del Estado de México"
         width="1920" height="1080" fetchpriority="high">
  </div>

  <div class="hero-content">
    <p class="hero-eyebrow" id="heyeb">
      <span>Pueblo Mágico</span> · Estado de México
    </p>

    <h1 class="hero-h1" id="hh1" aria-label="Descubre Malinalco de verdad">
      <span class="line">
        <span class="word">Descubre</span>
        <span class="word w2">Malinalco.</span>
      </span>
      <span class="word w3">La guía hecha por quienes vivimos aquí.</span>
    </h1>

    <p class="hero-sub" id="hsub">
      Restaurantes, hoteles, rutas y los rincones que solo conocen los locales. Todo lo que vale la pena, en un solo lugar.
    </p>

    <div class="hero-btns" id="hbtns">
      <a href="/directorio" class="btn-h-p">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        Explorar el directorio
      </a>
      <a href="#articulos" class="btn-h-s">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
        Historias del pueblo
      </a>
    </div>
    <p class="hero-owner">¿Tienes un negocio? <a href="#negocios"><strong>Regístralo aquí →</strong></a> <span class="hero-owner-sep">·</span> <a href="#" data-oj-open><strong class="hero-oj">${ojoJaguarSVG(15, 'ojhero')} Mira lo que verías</strong></a></p>

    <div class="hero-stats" id="hstats" aria-live="polite">
      <div class="hstat">
        <div class="hstat-val" id="hs-negocios">·</div>
        <div class="hstat-lbl">Negocios en el directorio</div>
      </div>
      <div class="hstat">
        <div class="hstat-val">${CATEGORIAS.length}</div>
        <div class="hstat-lbl">Categorías</div>
      </div>
      <div class="hstat">
        <div class="hstat-val" id="hs-visitas">·</div>
        <div class="hstat-lbl">Visitas en 30 días</div>
      </div>
      <div class="hstat" id="hs-cal-box">
        <div class="hstat-val"><span id="hs-cal">·</span><sup>/5</sup></div>
        <div class="hstat-lbl" id="hs-cal-lbl">Calificación promedio</div>
      </div>
    </div>
  </div>

  <div class="scroll-cue" aria-hidden="true">
    <div class="sc-line"></div>
    <span class="sc-txt">Explora</span>
  </div>
</section>

<!-- ═══════════════════════ SEARCH ═══════════════════════ -->
<div class="search-sec">
  <div class="search-wrap">
    <h2 class="search-hed rv">¿Qué quieres <em>descubrir</em> hoy?</h2>
    <div class="sbar">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="rgba(27,20,9,.35)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
      <input type="search" placeholder="¿Qué buscas?" aria-label="Buscar en Malinalco">
      <button class="sbtn">Buscar</button>
    </div>
    <div class="pills" role="list" aria-label="Búsquedas populares">${PILLS}
    </div>
  </div>
</div>

<!-- ═══════════════════════ CATEGORÍAS ═══════════════════════ -->
<section class="sec cat-sec" id="categorias">
  <div class="inner">
    <div class="cat-hdr rv">
      <div>
        <p class="eyebrow">Directorio</p>
        <h2 class="sec-h">Explora por <em>categoría</em></h2>
      </div>
      <a href="#" class="see-all" id="cat-seeall" role="button" aria-expanded="false">
        <span class="sa-more">Ver todo</span><span class="sa-less">Ver menos</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
      </a>
    </div>
  </div>

  <div class="cat-scroller-wrap inner" id="cat-wrap" style="padding-right:0;max-width:none">
    <div class="cat-scroll" id="cat-scroll" role="list" aria-label="Categorías del directorio">${CAT_CARDS}
    </div>
  </div>
</section>

<!-- ═══════════════════════ YA EN EL DIRECTORIO ═══════════════════════ -->
<section class="sec live-sec" id="en-directorio" hidden>
  <div class="inner">
    <p class="eyebrow">Ya en el directorio</p>
    <h2 class="sec-h">Negocios <em>reales</em>, listos para atenderte</h2>
    <div class="live-grid" id="live-grid"></div>
    <a href="/directorio" class="live-all">Ver todo el directorio →</a>
  </div>
</section>

<!-- ═══════════════════════ DESTACADOS ═══════════════════════ -->
<section class="sec feat-sec" id="destacados">
  <div class="inner">
    <p class="eyebrow rv">Lo mejor de Malinalco</p>
    <h2 class="sec-h rv rv-d1">Lugares <em>que amamos</em>, elegidos por locales</h2>
    <p class="sec-p rv rv-d2">Lo que le recomendamos a un amigo que viene por primera vez.</p>

    <div class="feat-grid">

      <!-- BIG CARD -->
      <a href="/historias/zona-arqueologica-malinalco" class="pcard pcard-big rv">
        <img src="/img/landing/big-zona-arqueologica.webp" alt="Cerro de los Ídolos — zona arqueológica de Malinalco" width="600" height="800" loading="lazy">
        <div class="pcard-ov">
          <span class="ptag">
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            Zona Arqueológica
          </span>
          <h3 class="pname">Cerro de los Ídolos</h3>
          <p class="pdesc">El templo monolítico tallado en la roca viva, único en Mesoamérica. Subir sus escalones es asomarse al Malinalco prehispánico.</p>
          <div class="pmeta">
            <span class="prev">Zona INAH · Guía disponible</span>
          </div>
        </div>
      </a>

      <!-- Small cards column -->
      <div style="display:flex;flex-direction:column;gap:var(--s4)">

        <div class="rv rv-d1">${ESPACIO_TEMPORADA}</div>

        <div class="pcard-sm rv rv-d1">
          <div class="pcard-sm-img">
            <img src="/img/landing/01-mercado-artesanal.webp" alt="Mercado Artesanal de Malinalco" width="260" height="200" loading="lazy">
          </div>
          <div class="pcard-sm-body">
            <div class="pcard-sm-cat">Artesanías</div>
            <div class="pcard-sm-name">Mercado Artesanal</div>
            <div class="pcard-sm-sub">Textiles, barro y dulces típicos</div>
          </div>
        </div>

        <div class="pcard-sm rv rv-d2">
          <div class="pcard-sm-img">
            <img src="/img/landing/02-parroquia.webp" alt="Parroquia del Divino Salvador — Malinalco" width="260" height="200" loading="lazy">
          </div>
          <div class="pcard-sm-body">
            <div class="pcard-sm-cat">Cultura</div>
            <div class="pcard-sm-name">Parroquia del Divino Salvador</div>
            <div class="pcard-sm-sub">Arquitectura virreinal en el corazón del pueblo</div>
          </div>
        </div>

        <div class="pcard-sm rv rv-d3">
          <div class="pcard-sm-img">
            <img src="/img/landing/03-museo-bichos.webp" alt="Museo Vivo Los Bichos — Malinalco" width="260" height="200" loading="lazy">
          </div>
          <div class="pcard-sm-body">
            <div class="pcard-sm-cat">Museo Vivo</div>
            <div class="pcard-sm-name">Los Bichos</div>
            <div class="pcard-sm-sub">Insectos y reptiles vivos de cerca</div>
          </div>
        </div>

        <div class="pcard-sm rv rv-d4">
          <div class="pcard-sm-img">
            <img src="/img/landing/04-criadero-truchas.webp" alt="Criadero de Truchas — Malinalco" width="260" height="200" loading="lazy">
          </div>
          <div class="pcard-sm-body">
            <div class="pcard-sm-cat">Naturaleza</div>
            <div class="pcard-sm-name">Criadero de Truchas</div>
            <div class="pcard-sm-sub">Pesca y trucha fresca entre montañas</div>
          </div>
        </div>

        <div class="pcard-sm rv rv-d4">
          <div class="pcard-sm-img">
            <img src="/img/landing/05-museo-schneider.webp" alt="Museo Universitario Dr. Luis Mario Schneider — Malinalco" width="260" height="200" loading="lazy">
          </div>
          <div class="pcard-sm-body">
            <div class="pcard-sm-cat">Cultura</div>
            <div class="pcard-sm-name">Museo Mario Schneider</div>
            <div class="pcard-sm-sub">Historia y arte de Malinalco</div>
          </div>
        </div>

      </div>
    </div>
  </div>
</section>


<!-- ═══════════════════════ DEMANDA POR GIRO ═══════════════════════ -->
<section class="dem-sec" id="demanda">
  <div class="dem-in">
    <p class="eyebrow">Para dueños de negocio</p>
    <h2 class="sec-h">¿Quieres ver cuántas veces te pudieron haber <em>buscado</em>?</h2>
    <p class="dem-p">¿Y los clientes que te estás perdiendo? Toca tu giro y mira lo que la gente teclea de verdad en Google y Bing.</p>
    <button type="button" class="dem-bus" data-demanda="balnearios" aria-haspopup="dialog">
      <span class="dem-caja"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5f6368" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>balnearios malinalco precios</span>
      <span class="dem-pie"><b>Búsqueda real</b> en Google · domingo 27 dic, 1 pm</span>
    </button>
    <div class="dem-chips">${DEMANDA_CHIPS}</div>
    <button type="button" class="dem-todo" data-demanda="pueblo" aria-haspopup="dialog">Ver todo lo que buscan de Malinalco</button>
  </div>
</section>

<!-- ═══════════════════════ B2B + PRICING ═══════════════════════ -->
<section class="b2b-sec" id="negocios">
  <div class="b2b-inner">

    <!-- Text side -->
    <div class="b2b-text">
      <p class="eyebrow rv">Para dueños de negocio</p>
      <h2 class="sec-h rv rv-d1">¿Tienes un negocio en <em class="mali-pulse" style="color:var(--verde-lt)">Malinalco</em>?</h2>
      <p class="sec-p rv rv-d2">Aparece justo cuando el visitante decide dónde comer, dormir y qué hacer, y recibe sus mensajes directo en tu WhatsApp.</p>

      <p class="b2b-power rv rv-d2">
        ${ojoJaguarSVG(20, 'ojp1')} <strong>Google cuenta las vistas; Ojo de Jaguar te dice qué hacer para vender más.</strong> Tu consultor con IA, incluido en tu plan. Nadie más en el pueblo lo tiene. <a href="#" data-oj-open>Ver un ejemplo →</a>
      </p>

      <p class="b2b-libres" id="b2b-libres" hidden></p>

      <button type="button" id="b2b-steps" data-hiw-open class="b2b-cta rv rv-d3" aria-haspopup="dialog">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
        ¿Cómo funciona?
      </button>
    </div>

    <!-- Pricing cards side -->
    <div class="pcards rv rv-d1" id="pcards" data-periodo="mensual">

      <div class="per-sw" role="group" aria-label="Forma de pago">
        <button type="button" data-periodo="mensual" aria-pressed="true">Mensual</button>
        <button type="button" data-periodo="anual" aria-pressed="false">Anual <b>2 meses gratis</b></button>
      </div>
      <div class="founders p-anio">
        <span class="founders-mark">📅</span>
        <p class="founders-copy"><strong>Pagas 10 meses y recibes 12</strong>, en un solo cobro.</p>
      </div>
      <div class="founders p-mes">
        <span class="founders-mark">🌵</span>
        <p class="founders-copy"><strong>Fundadores: ${FOUNDERS.descuento}% menos tus primeros ${FOUNDERS.mesesDescuento} meses</strong>, en el plan mensual que elijas. Solo para los primeros 50 negocios.</p>
      </div>
${PLAN_CARDS}

      <p class="b2b-baja">
        <strong>Cancelas tú mismo, cuando quieras.</strong> Entras a tu panel, tocas “Cancelar mi plan” y confirmas. Tu ficha sigue visible hasta terminar lo que ya pagaste. <span>Precios en MXN.</span>
      </p>
    </div>

  </div>
</section>

<!-- ═══════════════════════ MODAL "CÓMO FUNCIONA" ═══════════════════════ -->
<div class="hiw-overlay" id="hiw" role="dialog" aria-modal="true" aria-labelledby="hiw-title" hidden>
  <div class="hiw-box">
    <button type="button" class="hiw-close" id="hiw-close" aria-label="Cerrar">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
    </button>
    <p class="hiw-eyebrow">Anúnciate en enmalinalco.com</p>
    <h3 class="hiw-title" id="hiw-title">Es fácil, y tú tienes el control</h3>
    <ol class="hiw-steps">
      <li><span class="hiw-num">1</span><div><strong>Elige tu plan y escribe tu correo</strong><span>Te mandamos un enlace de acceso al instante (sin contraseñas). Tu cuenta se crea sola. Si no llega en un minuto, revisa spam.</span></div></li>
      <li><span class="hiw-num">2</span><div><strong>Arma tu ficha (unos 10 minutos)</strong><span>Al abrir el enlace entras a tu panel con una guía paso a paso: datos, WhatsApp y ubicación, fotos y horario. Desde tu celular o laptop.</span></div></li>
      <li><span class="hiw-num">3</span><div><strong>Activa tu plan con pago seguro</strong><span>Con tarjeta vía Stripe, como prefieras:</span><span><b class="hiw-hl">Mes a mes:</b> si eres de los primeros 50, 30% menos tus 3 primeros meses.</span><span><b class="hiw-hl">Todo el año:</b> pagas 10 meses y recibes 12.</span></div></li>
      <li><span class="hiw-num">4</span><div><strong>Visible al instante</strong><span>En cuanto se confirma el pago, tu ficha aparece en el directorio, tu categoría y el buscador. Sin revisión ni espera.</span></div></li>
    </ol>
    <div class="hiw-baja"><strong>¿Y si quiero cancelar?</strong> Entra a tu panel, toca “Cancelar mi plan” y confirma. No se te vuelve a cobrar y tu ficha sigue visible hasta terminar lo que ya pagaste. Si pagaste el año, los meses restantes no se reembolsan.</div>
    <p class="hiw-extra"><strong>Y después, cada semana:</strong> Con ${ojoJaguarSVG(16, 'ojp6')} <b class="hiw-hl">Ojo de Jaguar</b>, tu consultor con IA, sabes qué hacer para recibir más clientes.</p>
    <a href="#negocios" class="hiw-cta" id="hiw-planes">Ver planes y registrarme</a>
    <a href="mailto:soporte@enmalinalco.com?subject=Quiero%20anunciar%20mi%20negocio%20en%20enmalinalco.com" class="hiw-mail">¿Tienes alguna duda? Escríbenos un mail</a>
  </div>
</div>

<!-- Modal Contacto -->
<div class="ojm" id="m-jaguar" role="dialog" aria-modal="true" aria-labelledby="ojm-title" hidden>
  <button type="button" class="ojm-close" aria-label="Cerrar">✕</button>
  <div class="ojm-box">
    <div class="ojm-head">
      <p class="ojm-eyebrow">Para dueños de negocio · así se ve tu reporte</p>
      <h3 class="ojm-title" id="ojm-title">No solo apareces. <em>Sabes qué hacer</em> para vender más.</h3>
    </div>
    <div class="ojm-slot"></div>
    <div class="ojm-cta">
      <a href="#negocios" class="ojm-go" data-oj-close>Quiero mi reporte → ver planes</a>
      <button type="button" class="ojm-back" data-oj-close>Seguir explorando</button>
    </div>
  </div>
</div>

<div class="hiw-overlay" id="m-ingresar" role="dialog" aria-modal="true" aria-labelledby="mi-title" hidden>
  <div class="hiw-box">
    <button type="button" class="hiw-close" aria-label="Cerrar">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
    </button>
    <div id="ingresar-form">
      <p class="hiw-eyebrow">Qué gusto verte por aquí</p>
      <h3 class="hiw-title" id="mi-title">Bienvenido a <em>casa</em></h3>
      <p class="hiw-sub">Entra a tu panel para publicar y cuidar tu negocio. Escribe tu correo y te mandamos tu acceso, sin contraseñas que recordar. ¿Primera vez? Tu cuenta se crea sola.</p>
      <form class="cform" id="iform">
        <div class="cf-field">
          <label for="if-email">Tu correo</label>
          <input id="if-email" name="email" type="email" placeholder="tu@correo.com" autocomplete="email" required>
        </div>
        <button type="submit" class="hiw-cta" id="if-btn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 6 10-6"/></svg>
          Enviarme mi acceso
        </button>
        <p id="if-error" class="if-error" hidden></p>
      </form>
    </div>
    <div id="ingresar-ok" hidden style="text-align:center">
      <p class="hiw-eyebrow">Ya casi</p>
      <h3 class="hiw-title">Revisa tu <em>correo</em></h3>
      <p class="hiw-sub">Te acabamos de enviar tu acceso. Toca el botón del correo y entrarás directo a tu panel. Si no lo ves en un minuto, échale un ojo a la carpeta de spam.</p>
    </div>
  </div>
</div>

<!-- Modal Contacto -->
<div class="hiw-overlay" id="m-contacto" role="dialog" aria-modal="true" aria-labelledby="mc-title" hidden>
  <div class="hiw-box">
    <button type="button" class="hiw-close" aria-label="Cerrar">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
    </button>
    <p class="hiw-eyebrow">Con mucho gusto te ayudamos</p>
    <h3 class="hiw-title" id="mc-title">¿Platicamos?</h3>
    <form class="cform" id="cform">
      <div class="cf-field">
        <label for="cf-nombre">Tu nombre</label>
        <input id="cf-nombre" name="nombre" type="text" placeholder="¿Cómo te llamas?" required>
      </div>
      <div class="cf-field">
        <label for="cf-motivo">¿En qué te ayudamos?</label>
        <select id="cf-motivo" name="motivo">
          <option>Quiero anunciar mi negocio</option>
          <option>Sugerir un lugar o corregir información</option>
          <option>Soy visitante y tengo una duda</option>
          <option>Otro</option>
        </select>
      </div>
      <div class="cf-field">
        <label for="cf-msg">Tu mensaje</label>
        <textarea id="cf-msg" name="mensaje" placeholder="Cuéntanos en qué podemos apoyarte…" required></textarea>
      </div>
      <button type="submit" class="hiw-cta">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 6 10-6"/></svg>
        Enviar correo
      </button>
    </form>
  </div>
</div>

<!-- Modal Aviso de privacidad -->
<div class="hiw-overlay" id="m-privacidad" role="dialog" aria-modal="true" aria-labelledby="mp-title" hidden>
  <div class="hiw-box">
    <button type="button" class="hiw-close" aria-label="Cerrar">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
    </button>
    <p class="hiw-eyebrow">Tu confianza primero</p>
    <h3 class="hiw-title" id="mp-title">Aviso de privacidad</h3>
    <div class="doc-body">
      <p>En <strong>enmalinalco.com</strong> cuidamos tu información como cuidamos nuestro pueblo. Aquí te explicamos cómo, sin letras chiquitas.</p>
      <h4>Qué datos recogemos</h4>
      <p>Solo los que tú nos compartes: tu nombre y tu correo o WhatsApp cuando nos escribes, y los datos de tu establecimiento si registras un negocio. Nada que no nos hayas dado a propósito.</p>
      <h4>Para qué los usamos</h4>
      <p>Únicamente para responderte, publicar la ficha de tu negocio y mejorar la guía. Para nada más.</p>
      <h4>Lo que nunca hacemos</h4>
      <p>No vendemos, rentamos ni intercambiamos tu información con terceros. Punto.</p>
      <h4>Tú tienes el control</h4>
      <p>Puedes pedirnos acceder, corregir o eliminar tus datos cuando quieras. Solo escríbenos a <a href="mailto:soporte@enmalinalco.com">soporte@enmalinalco.com</a> y lo resolvemos.</p>
    </div>
  </div>
</div>

<!-- Modal Términos de uso -->
<div class="hiw-overlay" id="m-terminos" role="dialog" aria-modal="true" aria-labelledby="mt-title" hidden>
  <div class="hiw-box">
    <button type="button" class="hiw-close" aria-label="Cerrar">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
    </button>
    <p class="hiw-eyebrow">Claro y sin trampas</p>
    <h3 class="hiw-title" id="mt-title">Términos de uso</h3>
    <div class="doc-body">
      <p>Gracias por usar <strong>enmalinalco.com</strong>, la guía del pueblo hecha por locales. Al navegar el sitio aceptas estos términos, escritos claro.</p>
      <h4>Qué es esta guía</h4>
      <p>Un directorio informativo de negocios, lugares e historias de Malinalco. Trabajamos para que sea útil y confiable, aunque la información es orientativa.</p>
      <h4>Confirma antes de ir</h4>
      <p>Horarios, precios y disponibilidad pueden cambiar. Te recomendamos confirmar directamente con cada negocio antes de tu visita.</p>
      <h4>Los negocios son suyos</h4>
      <p>Cada establecimiento es responsable de la información de su ficha. enmalinalco.com no presta los servicios anunciados ni responde por ellos.</p>
      <h4>Planes, renovación y cancelación</h4>
      <p>Los planes para negocios se pagan por mes o por año y se renuevan solos hasta que canceles. Cancelas cuando quieras desde tu panel, sin penalización: no se te vuelve a cobrar y tu ficha sigue visible hasta terminar el periodo que ya pagaste. No hay reembolso por los días o meses restantes de ese periodo.</p>
      <h4>¿Dudas?</h4>
      <p>Escríbenos a <a href="mailto:soporte@enmalinalco.com">soporte@enmalinalco.com</a>. Con gusto te ayudamos.</p>
    </div>
  </div>
</div>

<!-- ═══════════════════════ ARTÍCULOS ═══════════════════════ -->
<section class="sec art-sec" id="articulos">
  <div class="inner">
    <p class="eyebrow rv">Antes de venir</p>
    <h2 class="sec-h rv rv-d1">Historias <em>del pueblo</em></h2>
    <p class="sec-p rv rv-d2">Guías escritas desde el pueblo para que aproveches tu visita.</p>

    <div class="art-grid">

      <a href="/historias/10-restaurantes-malinalco" class="acard rv" aria-label="Leer: 10 restaurantes en Malinalco">
        <div class="acard-img">
          <img src="/img/landing/10-restaurantes-malinalco.webp" alt="Ruta gastronómica en Malinalco" width="600" height="338" loading="lazy">
        </div>
        <div class="acard-body">
          <div class="atag">Gastronomía</div>
          <h3 class="atitle">10 restaurantes en Malinalco que un local te recomendaría (y 3 que no)</h3>
          <p class="aexc">La lista honesta, sin patrocinios: qué pedir, cuánto cuesta y para qué ocasión es cada lugar.</p>
          <div class="afoot">
            <span class="adate">12 May 2026 · 7 min</span>
            <span class="aread">Leer <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
          </div>
        </div>
      </a>

      <a href="/historias/malinalco-pueblo-magico-historia" class="acard rv rv-d1" aria-label="Leer: Por qué Malinalco es Pueblo Mágico">
        <div class="acard-img">
          <img src="/img/landing/malinalco-pueblo-magico-historia.webp" alt="Malinalco, Pueblo Mágico" width="600" height="338" loading="lazy">
        </div>
        <div class="acard-body">
          <div class="atag">Historia</div>
          <h3 class="atitle">¿Por qué Malinalco es Pueblo Mágico? La historia que nadie te cuenta</h3>
          <p class="aexc">3,500 años de historia, 7 razones que lo hacen único y cómo se compara con Tepoztlán y Valle de Bravo.</p>
          <div class="afoot">
            <span class="adate">27 Abr 2026 · 8 min</span>
            <span class="aread">Leer <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
          </div>
        </div>
      </a>

      <a href="/historias/casa-de-las-aguilas" class="acard rv rv-d2" aria-label="Leer: La Casa de las Águilas">
        <div class="acard-img">
          <img src="/img/landing/casa-de-las-aguilas.webp" alt="Zona arqueológica de Malinalco" width="600" height="338" loading="lazy">
        </div>
        <div class="acard-body">
          <div class="atag">Mali Prehispánico</div>
          <h3 class="atitle">La Casa de las Águilas: el templo azteca tallado en la montaña</h3>
          <p class="aexc">El único templo monolítico de América. Cómo lo tallaron, qué guarda dentro y cómo visitarlo.</p>
          <div class="afoot">
            <span class="adate">25 Abr 2026 · 7 min</span>
            <span class="aread">Leer <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
          </div>
        </div>
      </a>

      <a href="/historias/48-horas-malinalco" class="acard rv rv-d3" aria-label="Leer: 48 horas en Malinalco">
        <div class="acard-img">
          <img src="/img/landing/48-horas-malinalco.webp" alt="Fin de semana perfecto en Malinalco" width="600" height="338" loading="lazy">
        </div>
        <div class="acard-body">
          <div class="atag">Tu Finde en Mali</div>
          <h3 class="atitle">48 horas en Malinalco: el itinerario que no desperdicia ni un minuto</h3>
          <p class="aexc">Arqueología, mezcal, gastronomía de autor y naturaleza en dos días, hora por hora.</p>
          <div class="afoot">
            <span class="adate">5 Jun 2026 · 9 min</span>
            <span class="aread">Leer <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
          </div>
        </div>
      </a>

    </div>

    <div class="art-all rv">
      <a href="/historias">Ver todas las historias <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></a>
    </div>
  </div>
</section>

<!-- ═══════════════════════ OJO DE JAGUAR · EJEMPLO ═══════════════════════ -->
<section class="sec oj-sec" id="ojo-ejemplo">
  <div class="inner">
    <p class="eyebrow rv">Ojo de Jaguar · así se ve tu reporte</p>
    <h2 class="sec-h rv rv-d1">No solo apareces. <em>Sabes qué hacer</em> para vender más.</h2>
    <p class="sec-p rv rv-d2">Cuánta gente te vio, cuánta te escribió, cuánto vale en pesos y qué hacer la próxima semana.</p>

    <div class="gj rv">
      <div class="gj-g">
        <div class="gj-gh"><span class="gj-gl" aria-hidden="true"></span>Lo que te da Google</div>
        <div class="gj-gk"><div class="n">212</div><div class="l">Vistas del perfil</div></div>
        <div class="gj-gk"><div class="n">23</div><div class="l">Clics para llamar</div></div>
        <div class="gj-gk"><div class="n">41</div><div class="l">Solicitudes de indicaciones</div></div>
        <div class="gj-gc"><div class="gj-gcl">Vistas por mes</div><svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><polyline points="0,40 25,38 50,41 75,36 100,39 125,35 150,38 175,34 200,37" fill="none" stroke="#9aa0a6" stroke-width="2"/></svg></div>
        <div class="gj-gq">“¿Y eso es bueno o malo? ¿Por qué subió? ¿Qué hago con esto?”</div>
        <ul class="gj-gno"><li>✕ No te dice qué hacer</li><li>✕ No lo traduce a pesos</li><li>✕ No te compara con tu pueblo</li></ul>
        <div class="gj-gx">Números sueltos</div>
      </div>
      <div class="gj-j">
        <span class="gj-vs" aria-hidden="true">VS</span>
        <div class="gj-top">
          <div class="gj-jh"><span class="gj-eye">${ojoJaguarSVG(40, 'ojgj')}</span><div><span class="gj-pill">Ojo de Jaguar</span><div class="gj-jt">Lo que Google jamás te dirá</div></div></div>
          <span class="gj-muestra">Ejemplo con números de muestra</span>
        </div>
        <div class="gj-money">
          <div class="gj-bx"><div class="n">$4,140</div><div class="l">en ventas posibles este mes · <strong>16× lo que pagas</strong></div></div>
          <div class="gj-bx r"><div class="n">$1,710</div><div class="l">se quedaron en la mesa: te vieron y no te escribieron</div></div>
        </div>
        <div class="gj-viz gj-mas">
          <div class="gj-card">
            <div class="gj-h">Tendencia · tus días de mayor demanda</div>
            <div class="gj-tend" aria-hidden="true"><i style="height:14%"></i><i style="height:22%"></i><i style="height:18%"></i><i class="pk" style="height:72%"><b>Sáb 8 nov<small>24 vistas</small></b></i><i style="height:20%"></i><i style="height:16%"></i><i style="height:28%"></i><i style="height:12%"></i><i style="height:24%"></i><i class="pk" style="height:100%"><b>Sáb 15 nov<small>33 vistas</small></b></i><i style="height:30%"></i><i style="height:18%"></i><i style="height:14%"></i><i style="height:26%"></i><i style="height:20%"></i><i class="pk" style="height:64%"><b>Sáb 22 nov<small>21 vistas</small></b></i><i style="height:22%"></i><i style="height:16%"></i><i style="height:30%"></i><i style="height:18%"></i><i style="height:12%"></i><i style="height:26%"></i><i style="height:20%"></i><i style="height:34%"></i><i style="height:16%"></i><i style="height:22%"></i><i style="height:18%"></i><i style="height:28%"></i><i style="height:24%"></i><i style="height:20%"></i></div>
            <div class="gj-ax"><span>1 nov</span><span>Hoy</span></div>
          </div>
          <div class="gj-card">
            <div class="gj-h">¿A qué hora te buscan?</div>
            <div class="gj-heat" aria-hidden="true"><em>L</em><span class="h0"></span><span class="h1"></span><span class="h1"></span><span class="h2"></span><span class="h1"></span><span class="h0"></span><span class="h0"></span><span class="h1"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span><em>M</em><span class="h0"></span><span class="h1"></span><span class="h0"></span><span class="h1"></span><span class="h2"></span><span class="h1"></span><span class="h0"></span><span class="h0"></span><span class="h1"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span><em>M</em><span class="h1"></span><span class="h0"></span><span class="h1"></span><span class="h1"></span><span class="h1"></span><span class="h0"></span><span class="h1"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span><em>J</em><span class="h0"></span><span class="h0"></span><span class="h1"></span><span class="h2"></span><span class="h1"></span><span class="h1"></span><span class="h0"></span><span class="h1"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span><em>V</em><span class="h0"></span><span class="h1"></span><span class="h1"></span><span class="h2"></span><span class="h2"></span><span class="h1"></span><span class="h1"></span><span class="h0"></span><span class="h1"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span><em>S</em><span class="h1"></span><span class="h1"></span><span class="h2"></span><span class="h3"></span><span class="h4"></span><span class="h4"></span><span class="h3"></span><span class="h2"></span><span class="h1"></span><span class="h1"></span><span class="h0"></span><span class="h0"></span><em>D</em><span class="h0"></span><span class="h1"></span><span class="h1"></span><span class="h2"></span><span class="h2"></span><span class="h1"></span><span class="h1"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span><span class="h0"></span></div>
            <div class="gj-ax"><span>8 am</span><span>2 pm</span><span>8 pm</span></div>
            <div class="gj-best">🔥 Tu mejor franja: <strong>sábado de 1 a 4 pm</strong></div>
          </div>
        </div>
        <div class="gj-it"><span class="gj-tag fb">Facebook</span><div><strong>Tu fuga está aquí:</strong> te trae 4% de tus visitas; en Tiendas del pueblo, 22%.<span class="gj-do">→ Fija tu enlace y publica los jueves 7 pm · <em>+12 visitas por semana</em></span>
          <div class="gj-post"><span class="gj-post-h">Tu publicación, ya escrita</span>📍 Papelería La Bugambilia en Malinalco: útiles, copias y regalos. Escríbenos directo 👇 enmalinalco.com/negocio/papeleria-labugambilia<button type="button" class="gj-copy" data-post="📍 Papelería La Bugambilia en Malinalco: útiles, copias y regalos. Escríbenos directo 👇 enmalinalco.com/negocio/papeleria-labugambilia" onclick="var b=this,t=b.dataset.post,ok=function(){b.textContent='✓ Copiada: pégala en tus redes';setTimeout(function(){b.textContent='Copiar mi publicación'},2600)};if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(ok,function(){})}else{var x=document.createElement('textarea');x.value=t;x.style.position='fixed';x.style.opacity='0';document.body.appendChild(x);x.select();try{document.execCommand('copy');ok()}catch(e){}document.body.removeChild(x)}">Copiar mi publicación</button></div>
        </div></div>
        <div class="gj-it gj-mas"><span class="gj-tag wa">WhatsApp</span><div><strong>Te ven pero no te escriben:</strong> tu pico es el sábado de 4 a 6 pm y tu ficha dice “cerrado”.<span class="gj-do">→ Extiende el sábado · <em>≈ $900 al mes</em></span></div></div>
        <div class="gj-it gj-mas"><span class="gj-tag hi">Historias</span><div><strong>Ya sabemos qué te trae clientes:</strong> “Regreso a clases en Malinalco” te mandó 41 visitas y 6 mensajes.<span class="gj-do">→ Aparece en la guía de Navidad antes del 15</span></div></div>
        <div class="gj-fin"><span class="gj-ok">✓ ¡Funcionó!</span><span>A los 8 días, Facebook pasó de <strong>4% a 15%</strong> de tus visitas. El Jaguar mide cada consejo que te da.</span></div>
      </div>
    </div>

    <button type="button" class="oj-full" data-oj-open>Ver el reporte completo</button>
    <a href="#negocios" class="live-all">Quiero mi reporte → ver planes</a>
  </div>
</section>

<!-- ═══════════════════════ FAQ ═══════════════════════ -->
<section class="sec faq-sec" id="faq">
  <div class="inner">
    <p class="eyebrow rv">Preguntas frecuentes</p>
    <h2 class="sec-h rv rv-d1">Lo que <em>más nos preguntan</em></h2>
    <p class="sec-p rv rv-d2">Para quien nos visita y para quien tiene un negocio aquí.</p>

    <div class="faq-list rv rv-d2">

      <details class="faq-item">
        <summary>¿Qué es enmalinalco.com?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">enmalinalco.com es la guía y el directorio de Malinalco, hechos por quienes vivimos aquí. Reúne restaurantes, hospedaje, artesanías, cultura y ecoturismo, junto con rutas, historias y recomendaciones locales, para que encuentres todo lo que vale la pena en un solo lugar.</div>
      </details>

      <details class="faq-item">
        <summary>¿Cómo registro mi negocio en el directorio?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">En 4 pasos: 1) en <a href="#negocios">Para negocios</a> elige tu plan y escribe tu correo; 2) abre el enlace y arma tu ficha con la guía (unos 10 minutos); 3) activa tu plan con pago seguro, si eres de los primeros 50 ya con el 30% Fundadores; 4) en cuanto se confirma el pago, tu ficha queda visible al instante. Si prefieres, escríbenos y te ayudamos a armarla.</div>
      </details>

      <details class="faq-item">
        <summary>¿Cuánto cuesta anunciar mi negocio?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">Malinalli $99, Cuāuhtli $249 y Ocēlōtl $449 al mes. Los primeros 50 negocios pagan 30% menos durante sus primeros 3 meses (Programa Fundadores), en el pago mensual del plan que elijan. También hay pago anual: 12 meses por el precio de 10.</div>
      </details>

      <details class="faq-item">
        <summary>¿Puedo pagar todo el año?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">Sí. Pagas 10 meses y recibes 12: Malinalli $990, Cuāuhtli $2,490 y Ocēlōtl $4,490 al año, en un solo cobro. Es otra forma de ahorrar, así que no se suma con el 30% Fundadores, que es para el pago mensual.</div>
      </details>

      <details class="faq-item">
        <summary>¿Cómo cancelo mi plan?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">Tú mismo, en un minuto: 1) entra a tu panel; 2) toca “Cancelar mi plan”; 3) confirma. No hay plazo forzoso ni penalización y no se te vuelve a cobrar. Tu ficha sigue visible hasta terminar lo que ya pagaste, y ${DIAS_GRACIA} días más por si cambias de opinión. Si pagaste el año, los meses restantes no se reembolsan, pero los aprovechas completos.</div>
      </details>

      <details class="faq-item">
        <summary>¿Qué es Ojo de Jaguar y por qué no es como Google Maps?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">Ojo de Jaguar es tu panel de inteligencia con IA, incluido en tu plan. Google Maps te cuenta cuántas vistas tuviste; nosotros te decimos <strong>qué hacer para vender más</strong>: la salud de tu ficha, tu tasa de contacto, tus recomendaciones de la semana por red social, de qué historia o evento llegó cada cliente, a qué horas te buscan y de qué ciudades. No son números sueltos: es un consultor que lee tus datos y te marca el siguiente paso. Lo tienes en tu panel apenas te registras.</div>
      </details>

      <details class="faq-item">
        <summary>¿Qué se puede hacer en Malinalco?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">En Malinalco puedes subir a la zona arqueológica, con su templo azteca tallado en roca viva; recorrer el mercado artesanal; visitar la Parroquia del Divino Salvador y el Museo Mario Schneider; conocer el criadero de truchas y probar la gastronomía local. Es un Pueblo Mágico para caminar con calma, entre calles empedradas y montañas.</div>
      </details>

      <details class="faq-item">
        <summary>¿Cómo llego a Malinalco desde CDMX o Toluca?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">Desde la Ciudad de México son entre 2 y 2.5 horas en auto, normalmente por la ruta hacia Chalma. Desde Toluca es más rápido, alrededor de 1.5 horas. También hay transporte foráneo que conecta con el pueblo, aunque lo más cómodo es llegar en coche para moverte por la zona.</div>
      </details>

      <details class="faq-item">
        <summary>¿Qué hacer en un fin de semana en Malinalco?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">Un plan ideal de dos días: el sábado por la mañana sube a la zona arqueológica, baja a desayunar al centro y recorre el mercado y la parroquia; por la tarde, un museo y un café tranquilo. El domingo, naturaleza: el criadero de truchas, un paseo entre montañas o una visita a Chalma, y comida local antes de volver. Todo a ritmo de pueblo, sin prisas.</div>
      </details>

      <details class="faq-item">
        <summary>¿Dónde comer y hospedarse en Malinalco?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">Hay desde fondas del mercado y trucha fresca hasta restaurantes con vista, y opciones de hospedaje que van de hoteles boutique a casas y cabañas entre montañas. En nuestro <a href="/directorio">directorio</a> encuentras lugares elegidos por locales, con fotos, contacto y ubicación.</div>
      </details>

      <details class="faq-item">
        <summary>¿Cuál es la mejor época para visitar Malinalco?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">Malinalco es bonito todo el año por su clima templado. La temporada de lluvias (verano) deja el paisaje más verde; el otoño e invierno son ideales para caminar sin calor. Los fines de semana largos y puentes son los más concurridos, así que si buscas tranquilidad, entre semana o temprano por la mañana es perfecto.</div>
      </details>

      <details class="faq-item">
        <summary>¿Cómo contacto al equipo de enmalinalco?
          <svg class="faq-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        </summary>
        <div class="faq-a">Escríbenos al correo <a href="mailto:soporte@enmalinalco.com">soporte@enmalinalco.com</a> o usa el formulario de contacto del sitio. Con mucho gusto te ayudamos a registrar tu negocio, corregir información o resolver cualquier duda como visitante.</div>
      </details>

    </div>
  </div>
</section>

<!-- ═══════════════════════ FOOTER ═══════════════════════ -->
<footer>
  <div class="ft-inner">
    <div class="ft-top">
      <div class="ft-brand">
        <a href="#" class="logo" aria-label="En Malinalco — Inicio">
          <svg class="logo-mark" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M2,16 C3,8.5 9,3.5 16,3.5 C23,3.5 29,8.5 30,16 Z" fill="#3F6B4B"/>
            <path d="M2,16 C3,8.5 9,3.5 16,3.5 C23,3.5 29,8.5 30,16" fill="none" stroke="#2E5A3E" stroke-width="0.6"/>
            <path d="M8,18.4 L24,18.4 L28,26.6 L4,26.6 Z" fill="#CBBBA0"/>
            <path d="M6.6,24.3 L25.4,24.3 M7.5,22 L24.5,22 M8.4,19.9 L23.6,19.9" stroke="#9A8A6E" stroke-width="0.7" stroke-linecap="round"/>
            <path d="M8,18.4 L4,26.6 M24,18.4 L28,26.6" stroke="#A99A7E" stroke-width="0.6"/>
            <rect x="7.6" y="12.9" width="16.8" height="5.6" fill="#BBAA8D"/>
            <rect x="9.4" y="14.2" width="2.4" height="4.3" fill="#33281D"/>
            <rect x="20.2" y="14.2" width="2.4" height="4.3" fill="#33281D"/>
            <path d="M14,18.5 L14,14.6 C14,13.6 14.9,13.1 16,13.1 C17.1,13.1 18,13.6 18,14.6 L18,18.5 Z" fill="#2A2016"/>
            <path d="M16,3.2 C18.4,6.8 22,10.6 25,12.9 L7,12.9 C10,10.6 13.6,6.8 16,3.2 Z" fill="#D9A94A"/>
            <path d="M8.8,11.6 Q16,8.8 23.2,11.6 M10.4,9.6 Q16,7.4 21.6,9.6 M12,7.7 Q16,6.2 20,7.7" stroke="#B0863A" stroke-width="0.55" fill="none"/>
            <circle cx="16" cy="3.4" r="0.7" fill="#B0863A"/>
          </svg>
          <span class="logo-name" style="color:#F2EDE3">en<em>malinalco</em></span>
        </a>
        <p>Malinalco contado por su gente. Lo que comemos, lo que celebramos y los rincones que solo conocemos los de aquí.</p>
        <div class="ft-contact">
          <a href="mailto:soporte@enmalinalco.com">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 6 10-6"/></svg>
            soporte@enmalinalco.com
          </a>
        </div>
      </div>

      <div class="ft-col">
        <h5>Directorio</h5>
        <a href="/categoria/restaurantes">Restaurantes</a>
        <a href="/categoria/hospedaje">Hospedaje</a>
        <a href="/categoria/ecoturismo">Experiencias y tours</a>
        <a href="/categoria/cultura">Cultura</a>
      </div>

      <div class="ft-col">
        <h5>Explora</h5>
        <a href="/historias">Historias del pueblo</a>
        <a href="/mapa">Mapa</a>
        <a href="#faq">Preguntas frecuentes</a>
        <a href="#" data-modal="m-contacto">Contacto</a>
      </div>

      <div class="ft-col">
        <h5>Negocio</h5>
        <a href="#negocios">Registrar negocio</a>
        <a href="#negocios" class="ft-gold">Planes y precios</a>
        <a href="#" data-modal="m-privacidad">Aviso de privacidad</a>
        <a href="#" data-modal="m-terminos">Términos de uso</a>
      </div>
    </div>

    <div class="ft-bot">
      <p>© 2026 enmalinalco.com · Todos los derechos reservados</p>
      <p>Hecho con <span class="ft-heart">♥</span> desde Malinalco, México</p>
    </div>
  </div>
</footer>

<!-- Volver arriba -->
<button type="button" class="to-top" id="to-top" aria-label="Volver arriba">
  <span class="tt-ring" aria-hidden="true"></span>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
</button>

`;

// FAQ del SITIO (sobre enmalinalco + Malinalco general). Vive SOLO en el home:
// coincide con las preguntas visibles de la sección #faq y evita el conflicto
// de tener dos FAQPage en una misma URL (antes se inyectaba desde layout.js en
// todas las páginas, chocando con el FAQPage propio de cada artículo/ficha).
const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    { q: "¿Qué es enmalinalco.com?", a: "enmalinalco.com es la guía y el directorio de Malinalco, hechos por quienes vivimos aquí. Reúne restaurantes, hospedaje, artesanías, cultura y ecoturismo, junto con rutas, historias y recomendaciones locales, para que encuentres todo lo que vale la pena en un solo lugar." },
    { q: "¿Cómo registro mi negocio en el directorio?", a: "En 4 pasos: 1) en Para negocios elige tu plan y escribe tu correo; 2) abre el enlace y arma tu ficha con la guía (unos 10 minutos); 3) activa tu plan con pago seguro, si eres de los primeros 50 ya con el 30% Fundadores; 4) en cuanto se confirma el pago, tu ficha queda visible al instante." },
    { q: "¿Cuánto cuesta anunciar mi negocio?", a: "Malinalli $99, Cuāuhtli $249 y Ocēlōtl $449 al mes. Los primeros 50 negocios pagan 30% menos durante sus primeros 3 meses (Programa Fundadores), en el pago mensual del plan que elijan. También hay pago anual: 12 meses por el precio de 10." },
    { q: "¿Puedo pagar todo el año?", a: "Sí. Pagas 10 meses y recibes 12: Malinalli $990, Cuāuhtli $2,490 y Ocēlōtl $4,490 al año, en un solo cobro. Es otra forma de ahorrar, así que no se suma con el 30% Fundadores, que es para el pago mensual." },
    { q: "¿Cómo cancelo mi plan?", a: `Tú mismo, en un minuto: 1) entra a tu panel; 2) toca “Cancelar mi plan”; 3) confirma. No hay plazo forzoso ni penalización y no se te vuelve a cobrar. Tu ficha sigue visible hasta terminar lo que ya pagaste, y ${DIAS_GRACIA} días más por si cambias de opinión. Si pagaste el año, los meses restantes no se reembolsan, pero los aprovechas completos.` },
    { q: "¿Qué se puede hacer en Malinalco?", a: "En Malinalco puedes subir a la zona arqueológica, con su templo azteca tallado en roca viva; recorrer el mercado artesanal; visitar la Parroquia del Divino Salvador y el Museo Mario Schneider; conocer el criadero de truchas y probar la gastronomía local. Es un Pueblo Mágico para caminar con calma, entre calles empedradas y montañas." },
    { q: "¿Cómo llego a Malinalco desde CDMX o Toluca?", a: "Desde la Ciudad de México son entre 2 y 2.5 horas en auto, normalmente por la ruta hacia Chalma. Desde Toluca es más rápido, alrededor de 1.5 horas. También hay transporte foráneo que conecta con el pueblo, aunque lo más cómodo es llegar en coche para moverte por la zona." },
    { q: "¿Qué hacer en un fin de semana en Malinalco?", a: "Un plan ideal de dos días: el sábado por la mañana sube a la zona arqueológica, baja a desayunar al centro y recorre el mercado y la parroquia; por la tarde, un museo y un café tranquilo. El domingo, naturaleza: el criadero de truchas, un paseo entre montañas o una visita a Chalma, y comida local antes de volver. Todo a ritmo de pueblo, sin prisas." },
    { q: "¿Dónde comer y hospedarse en Malinalco?", a: "Hay desde fondas del mercado y trucha fresca hasta restaurantes con vista, y opciones de hospedaje que van de hoteles boutique a casas y cabañas entre montañas. En nuestro directorio encuentras lugares elegidos por locales, con fotos, contacto y ubicación." },
    { q: "¿Cuál es la mejor época para visitar Malinalco?", a: "Malinalco es bonito todo el año por su clima templado. La temporada de lluvias (verano) deja el paisaje más verde; el otoño e invierno son ideales para caminar sin calor. Los fines de semana largos y puentes son los más concurridos, así que si buscas tranquilidad, entre semana o temprano por la mañana es perfecto." },
    { q: "¿Cómo contacto al equipo de enmalinalco?", a: "Escríbenos al correo soporte@enmalinalco.com o usa el formulario de contacto del sitio. Con mucho gusto te ayudamos a registrar tu negocio, corregir información o resolver cualquier duda como visitante." },
  ].map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
};

export default function Home() {
  useEffect(() => {
    document.body.classList.add("on-hero");
    document.documentElement.setAttribute("data-theme", "dark");

    aplicarEventos(document);

    const run = () => {
      /* ──────────────────────────────────────────
         EN MALINALCO V2 — Interaction Layer
      ────────────────────────────────────────── */
      (function(){
      
        /* Theme — único (Cantera al atardecer), sin toggle */
        document.documentElement.setAttribute('data-theme', 'dark');

        /* Progress bar */
        const prog = document.getElementById('prog');
        window.addEventListener('scroll', () => {
          const st = document.documentElement.scrollTop;
          const dh = document.documentElement.scrollHeight - document.documentElement.clientHeight;
          prog.style.width = (st / dh * 100) + '%';
        }, { passive: true });
      
        /* Header behaviour + on-hero class */
        const hdr = document.getElementById('hdr');
        const heroEl = document.getElementById('hero');
        const body = document.body;
        function onScroll() {
          const scrolled = window.scrollY > 60;
          hdr.classList.toggle('scrolled', scrolled);
          const heroBottom = heroEl.getBoundingClientRect().bottom;
          body.classList.toggle('on-hero', heroBottom > 100);
        }
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
      
        /* Hero parallax */
        const heroBg = document.getElementById('hero-bg');
        const heroImg = heroBg && heroBg.querySelector('img');
        window.addEventListener('scroll', () => {
          if (!heroImg) return;
          const sy = window.scrollY;
          if (sy < window.innerHeight * 1.2) {
            heroImg.style.transform = `scale(1.08) translateY(${sy * 0.22}px)`;
          }
        }, { passive: true });
      
        /* Hero entrance animation */
        function runHeroAnim() {
          const eyeb = document.getElementById('heyeb');
          const hh1  = document.getElementById('hh1');
          const hsub = document.getElementById('hsub');
          const hbtns = document.getElementById('hbtns');
          const hstats = document.getElementById('hstats');
          setTimeout(() => eyeb  && eyeb.classList.add('in'), 80);
          setTimeout(() => hh1   && hh1.classList.add('in'),  180);
          setTimeout(() => hsub  && hsub.classList.add('in'),  520);
          setTimeout(() => hbtns && hbtns.classList.add('in'), 660);
          setTimeout(() => hstats && hstats.classList.add('in'), 250);
        }
        // Sin esperar a que cargue la foto del hero (en laptop tardaba segundos).
        runHeroAnim();
      
        /* Custom cursor */
        const cdot  = document.getElementById('cdot');
        const cring = document.getElementById('cring');
        if (cdot && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
          let cx = 0, cy = 0, tx = 0, ty = 0;
          let rx = 0, ry = 0;
          document.addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
          (function tickDot() {
            cdot.style.left = tx + 'px';
            cdot.style.top  = ty + 'px';
            requestAnimationFrame(tickDot);
          })();
          (function tickRing() {
            rx += (tx - rx) * 0.11;
            ry += (ty - ry) * 0.11;
            cring.style.left = rx + 'px';
            cring.style.top  = ry + 'px';
            requestAnimationFrame(tickRing);
          })();
          document.querySelectorAll('a,button,[role=button]').forEach(el => {
            el.addEventListener('mouseenter', () => { cdot.classList.add('hov'); cring.classList.add('hov'); });
            el.addEventListener('mouseleave', () => { cdot.classList.remove('hov'); cring.classList.remove('hov'); });
          });
        }
      
        /* Hamburger menu */
        const hbg  = document.getElementById('hbg');
        const mnav = document.getElementById('mnav');
        hbg.addEventListener('click', () => {
          const isOpen = mnav.classList.toggle('open');
          hbg.classList.toggle('open', isOpen);
          hbg.setAttribute('aria-expanded', isOpen);
          document.body.style.overflow = isOpen ? 'hidden' : '';
        });
        mnav.querySelectorAll('a').forEach(a => {
          a.addEventListener('click', () => {
            mnav.classList.remove('open');
            hbg.classList.remove('open');
            hbg.setAttribute('aria-expanded', 'false');
            document.body.style.overflow = '';
          });
        });
      
        /* Counter animation */
        function animCount(el) {
          const target = parseFloat(el.dataset.count);
          const isDecimal = el.dataset.decimal !== undefined;
          const decVal = isDecimal ? parseFloat(el.dataset.decimal) : 0;
          const fullTarget = isDecimal ? parseFloat(target + '.' + el.dataset.decimal) : target;
          const suffix = el.dataset.suffix || '';
          if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          const dur = 1400;
          const start = performance.now();
          const step = (now) => {
            const pct = Math.min((now - start) / dur, 1);
            const eased = 1 - Math.pow(1 - pct, 3);
            const val = eased * fullTarget;
            el.textContent = isDecimal ? val.toFixed(1) : Math.floor(val) + (pct >= 1 ? suffix : '');
            if (pct < 1) requestAnimationFrame(step);
            else el.textContent = isDecimal ? fullTarget.toFixed(1) : fullTarget + suffix;
          };
          requestAnimationFrame(step);
        }
      
        /* Intersection Observer — scroll reveals + counters */
        let countersRan = false;
        const rvObs = new IntersectionObserver((entries) => {
          entries.forEach(e => {
            if (e.isIntersecting) {
              e.target.classList.add('in');
              rvObs.unobserve(e.target);
            }
          });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      
        document.querySelectorAll('.rv').forEach(el => rvObs.observe(el));
      
        const cntObs = new IntersectionObserver((entries) => {
          entries.forEach(e => {
            if (e.isIntersecting && !countersRan) {
              countersRan = true;
              document.querySelectorAll('[data-count]').forEach(animCount);
            }
          });
        }, { threshold: 0.3 });
        const numsEl = document.getElementById('hstats');
        if (numsEl) cntObs.observe(numsEl);

        // ── "Ver todo" → expande el scroller de categorías a cuadrícula ──
        const seeAll = document.getElementById('cat-seeall');
        const catScroll = document.getElementById('cat-scroll');
        const catWrap = document.getElementById('cat-wrap');
        if (seeAll && catScroll && catWrap) {
          seeAll.addEventListener('click', (e) => {
            e.preventDefault();
            const open = catScroll.classList.toggle('is-grid');
            catWrap.classList.toggle('is-grid', open);
            seeAll.classList.toggle('is-open', open);
            seeAll.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (!open) catScroll.scrollLeft = 0;
          });
        }

        // ── Números vivos del hero (agregados públicos del pueblo) ──
        (async () => {
          try {
            const { data } = await createClient().rpc('hero_stats');
            if (!data) return;
            const fmt = (n) => Number(n || 0).toLocaleString('es-MX');
            const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
            set('hs-negocios', fmt(data.negocios));
            set('hs-visitas', fmt(data.visitas_30d));
            if (data.resenas > 0 && data.calificacion != null) {
              set('hs-cal', Number(data.calificacion).toFixed(1));
              set('hs-cal-lbl', 'Calificación · ' + data.resenas + (data.resenas === 1 ? ' reseña' : ' reseñas'));
            } else {
              const box = document.getElementById('hs-cal-box'); if (box) box.hidden = true;
            }
          } catch (e) { /* sin red: se quedan los puntos */ }
        })();

        // ── Fichas reales en portada: el visitante ve el directorio vivo ──
        (async () => {
          const grid = document.getElementById('live-grid');
          const sec = document.getElementById('en-directorio');
          if (!grid || !sec) return;
          try {
            const supabase = createClient();
            const nowIso = new Date().toISOString();
            const { data: todos } = await supabase.from('businesses')
              .select('id,name,slug,category,giro,plan')
              .or('is_active.eq.true,grace_until.gt.' + nowIso);
            if (!todos || !todos.length) return;
            const biz = todos.slice(0, 6);

            // Mosaico: primero categorías con negocios; las vacías al final como "Disponible".
            const porCat = {};
            for (const b of todos) { const k = slugDeCategoria(b.category); porCat[k] = (porCat[k] || 0) + 1; }
            const scroller = document.getElementById('cat-scroll');
            if (scroller) {
              const cards = [...scroller.querySelectorAll('a.ccard')];
              const slugOf = (a) => a.getAttribute('href').split('/').pop();
              cards.sort((x, y) => (porCat[slugOf(y)] || 0) - (porCat[slugOf(x)] || 0));
              // Captación: categorías sin negocios → "llega primero" (sin prometer competencia que no hay).
              const libres = CATEGORIAS.filter((c) => !porCat[c.slug]);
              const box = document.getElementById('b2b-libres');
              if (box && libres.length) {
                const muestra = libres.slice(0, 4).map((c) => '<span class="libre-chip">' + c.nombre + '</span>').join(' ');
                const mas = libres.length > 4 ? ' y ' + (libres.length - 4) + ' más' : '';
                box.innerHTML = '<strong>Sé el primero de tu categoría.</strong> Aún libres: ' + muestra + mas + '.';
                box.hidden = false;
              }
              cards.forEach((a, i) => {
                a.classList.toggle('ccard-wide', i === 0);
                const n = porCat[slugOf(a)] || 0;
                const hint = a.querySelector('.ccard-n');
                if (hint && !n) hint.textContent = 'Próximamente';
                else if (hint) hint.textContent = n + (n === 1 ? ' negocio' : ' negocios');
                scroller.appendChild(a);
              });
            }
            const { data: photos } = await supabase.from('business_photos')
              .select('business_id,url,sort_order,is_primary')
              .in('business_id', biz.map((b) => b.id))
              .order('is_primary', { ascending: false }).order('sort_order');
            const foto = {};
            for (const ph of photos || []) if (!foto[ph.business_id]) foto[ph.business_id] = ph.url;
            const esc = (t) => String(t || '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
            grid.innerHTML = biz.map((b) => `
              <a class="live-card" href="/negocio/${encodeURIComponent(b.slug)}">
                ${foto[b.id] ? `<img src="${esc(foto[b.id])}" alt="${esc(b.name)}" loading="lazy">` : '<div class="live-ph"></div>'}
                <div class="live-body"><div class="live-cat">${esc(b.giro || b.category)}</div><div class="live-name">${esc(b.name)}</div></div>
              </a>`).join('');
            sec.hidden = false;
          } catch (e) { /* sin red: la sección se queda oculta */ }
        })();

        // ── Buscador: mapea lo que escribe el cliente (o sinónimos) a su categoría ──
        const sInput = document.querySelector('.sbar input[type="search"]');
        const sBtn = document.querySelector('.sbar .sbtn');
        // Siempre al directorio: ahí se cruzan nombre, giro y sinónimos de categoría
        // ("papelería" → Tiendas, "Cantera" → el negocio), y nunca sale vacío.
        const irACategoria = (texto) => {
          const t = (texto || '').trim();
          window.location.href = t ? '/directorio?q=' + encodeURIComponent(t) : '/directorio';
          return true;
        };
        if (sInput) {
          sInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); irACategoria(sInput.value); }
          });
        }
        if (sBtn) sBtn.addEventListener('click', (e) => { e.preventDefault(); irACategoria(sInput ? sInput.value : ''); });
        document.querySelectorAll('.pills .pill').forEach((pill) => {
          pill.addEventListener('click', () => irACategoria(pill.textContent));
        });

        // ── Botón "volver arriba" ──
        const toTop = document.getElementById('to-top');
        if (toTop) {
          const onScrollTop = () => toTop.classList.toggle('show', window.scrollY > 600);
          window.addEventListener('scroll', onScrollTop, { passive: true });
          onScrollTop();
          toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
        }

        // ── pcards del landing → llevan al registro/login (Patrón A) ──
        const pcards = document.getElementById('pcards');
        const perBtns = pcards.querySelectorAll('.per-sw button');
        perBtns.forEach((b) => b.addEventListener('click', () => {
          pcards.dataset.periodo = b.dataset.periodo;
          perBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        }));
        document.querySelectorAll('.pcrd[data-tier]').forEach(card => {
          card.style.cursor = 'pointer';
          const elegir = () => {
            // Recordamos el plan para destacarlo en el panel tras el login.
            try { localStorage.setItem('em_plan_elegido', card.dataset.tier); } catch (e) { /* modo privado */ }
            const anual = pcards.dataset.periodo === 'anual';
            registrarPaso('plan', card.dataset.tier + (anual ? '_anual' : ''));
            window.location.href = '/login?plan=' + card.dataset.tier + (anual ? '&periodo=anual' : '');
          };
          card.setAttribute('role', 'link');
          card.addEventListener('click', elegir);
          card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(); } });
        });

        // ── Modal "¿Cómo funciona?" ──
        const hiw = document.getElementById('hiw');
        const hiwClose = document.getElementById('hiw-close');
        if (hiw && hiwClose) {
          let opener = null;
          const openHiw = (e) => {
            e.preventDefault();
            opener = e.currentTarget;
            hiw.hidden = false;
            hiw.querySelector('.hiw-box').scrollTop = 0;
            document.body.classList.add('hiw-open');
            hiwClose.focus();
          };
          const closeHiw = () => { hiw.hidden = true; document.body.classList.remove('hiw-open'); opener && opener.focus(); };
          document.querySelectorAll('[data-hiw-open]').forEach((b) => b.addEventListener('click', openHiw));
          hiwClose.addEventListener('click', closeHiw);
          document.getElementById('hiw-planes').addEventListener('click', () => { opener = null; closeHiw(); });
          hiw.addEventListener('click', (e) => { if (e.target === hiw) closeHiw(); });
          document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !hiw.hidden) closeHiw(); });
        }

        // ── Ojo de Jaguar en ventana flotante: reutiliza el duelo de #ojo-ejemplo ──
        (() => {
          const ov = document.getElementById('m-jaguar');
          const fuente = document.querySelector('#ojo-ejemplo .gj');
          if (!ov || !fuente) return;
          const slot = ov.querySelector('.ojm-slot');
          let opener = null;
          const abrir = (e) => {
            e.preventDefault();
            opener = e.currentTarget;
            if (!slot.firstChild) { const c = fuente.cloneNode(true); c.classList.remove('rv'); c.classList.add('vis'); slot.appendChild(c); }
            const mn = document.getElementById('mnav'); if (mn) mn.classList.remove('open');
            ov.hidden = false; ov.scrollTop = 0;
            document.body.classList.add('hiw-open');
            ov.querySelector('.ojm-close').focus();
          };
          const cerrar = () => {
            ov.hidden = true;
            if (!document.querySelector('.hiw-overlay:not([hidden])')) document.body.classList.remove('hiw-open');
            opener && opener.focus && opener.focus();
          };
          document.querySelectorAll('[data-oj-open]').forEach((b) => b.addEventListener('click', abrir));
          ov.querySelector('.ojm-close').addEventListener('click', cerrar);
          ov.querySelectorAll('[data-oj-close]').forEach((b) => b.addEventListener('click', cerrar));
          ov.addEventListener('click', (e) => { if (e.target === ov) cerrar(); });
          document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ov.hidden) cerrar(); });
        })();

        // ── Modales del footer (Contacto / Privacidad / Términos) ──
        const docModals = ['m-ingresar', 'm-contacto', 'm-privacidad', 'm-terminos'];
        const closeOv = (ov, opener) => {
          ov.hidden = true;
          if (!document.querySelector('.hiw-overlay:not([hidden])')) document.body.classList.remove('hiw-open');
          opener && opener.focus();
        };
        document.querySelectorAll('[data-modal]').forEach((op) => {
          const openModal = (e) => {
            e.preventDefault();
            const ov = document.getElementById(op.getAttribute('data-modal'));
            if (!ov) return;
            if (ov.id === 'm-ingresar') {
              const fb = document.getElementById('ingresar-form');
              const ob = document.getElementById('ingresar-ok');
              if (fb && ob) { fb.hidden = false; ob.hidden = true; }
            }
            ov.hidden = false;
            document.body.classList.add('hiw-open');
            const c = ov.querySelector('.hiw-close');
            c && c.focus();
            ov._opener = op;
          };
          op.addEventListener('click', openModal);
          if (op.getAttribute('role') === 'button') {
            op.addEventListener('keydown', (e) => {
              if (e.key === 'Enter' || e.key === ' ') openModal(e);
            });
          }
        });
        docModals.forEach((id) => {
          const ov = document.getElementById(id);
          if (!ov) return;
          ov.querySelector('.hiw-close').addEventListener('click', () => closeOv(ov, ov._opener));
          ov.addEventListener('click', (e) => { if (e.target === ov) closeOv(ov, ov._opener); });
        });
        document.addEventListener('keydown', (e) => {
          if (e.key !== 'Escape') return;
          docModals.forEach((id) => {
            const ov = document.getElementById(id);
            if (ov && !ov.hidden) closeOv(ov, ov._opener);
          });
        });

        // Contacto → arma el mensaje y abre WhatsApp
        const cform = document.getElementById('cform');
        if (cform) {
          cform.addEventListener('submit', (e) => {
            e.preventDefault();
            const n = document.getElementById('cf-nombre').value.trim();
            const m = document.getElementById('cf-motivo').value;
            const t = document.getElementById('cf-msg').value.trim();
            const asunto = m + (n ? ' — ' + n : '');
            const cuerpo = 'Nombre: ' + n + '\nMotivo: ' + m + '\n\n' + t;
            window.location.href = 'mailto:soporte@enmalinalco.com?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(cuerpo);
          });
        }

        // ── Ingresar → enlace mágico (Supabase OTP) ──
        const iform = document.getElementById('iform');
        if (iform) {
          const btn = document.getElementById('if-btn');
          const err = document.getElementById('if-error');
          const formBox = document.getElementById('ingresar-form');
          const okBox = document.getElementById('ingresar-ok');
          iform.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('if-email').value.trim();
            if (!email) return;
            err.hidden = true;
            btn.disabled = true;
            const btnHTML = btn.innerHTML;
            btn.textContent = 'Enviando…';
            try {
              const supabase = createClient();
              const { error } = await supabase.auth.signInWithOtp({
                email,
                options: { emailRedirectTo: window.location.origin + '/auth/callback' },
              });
              if (error) throw error;
              registrarPaso('enlace');
              // El código del correo se escribe en /login; si el navegador no
              // guarda el correo (modo privado), queda el aviso de siempre.
              try {
                sessionStorage.setItem(K_CORREO, email);
                window.location.assign('/login?paso=codigo');
                return;
              } catch (e) { /* modo privado */ }
              formBox.hidden = true;
              okBox.hidden = false;
            } catch (ex) {
              err.textContent = mensajeAcceso(ex);
              err.hidden = false;
              btn.disabled = false;
              btn.innerHTML = btnHTML;
            }
          });
        }

      })();
    };
    run();
  }, []);

  // Demanda por giro: la abren los botones [data-demanda] del MARKUP o un enlace
  // directo para mandar por WhatsApp: enmalinalco.com/?giro=balnearios
  const [demanda, setDemanda] = useState(null);
  useEffect(() => {
    const pedido = new URLSearchParams(window.location.search).get('giro');
    const directo = (pedido === 'pueblo' || CATEGORIAS.some((c) => c.slug === pedido))
      && setTimeout(() => setDemanda(pedido), 0);
    const onClick = (e) => {
      const b = e.target.closest?.('[data-demanda]');
      if (b) setDemanda(b.dataset.demanda);
    };
    document.addEventListener('click', onClick);
    return () => { clearTimeout(directo); document.removeEventListener('click', onClick); };
  }, []);
  const cerrarDemanda = useCallback(() => setDemanda(null), []);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <style dangerouslySetInnerHTML={{ __html: STYLE }} />
      <Portada />
      {demanda && <DemandaGiro inicial={demanda} onCerrar={cerrarDemanda} />}
    </>
  );
}

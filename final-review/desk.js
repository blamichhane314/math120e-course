// Explore the final, v4: the desk the start page and the summary sit on (2026-12-06).
// The same window light and leaf shadows as the sheet station (v3/sheet, buildLight and buildLeaves), so the app
// opens and closes in the room the formula sheet lives in. Call FXDesk.mount() once; it rebuilds on resize.
// ?still=1 freezes the motion for screenshots.
(function () {
  const css = `
#fxd-desk{position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(120% 90% at 62% 40%,#f4efe6 0%,#efe9df 70%,#ece5d9 100%)}
#fxd-grain{position:absolute;inset:-4%;width:108%;height:108%;opacity:.32;mix-blend-mode:multiply}
#fxd-light{position:fixed;inset:0;z-index:1;pointer-events:none;mix-blend-mode:screen}
#fxd-haze{position:fixed;inset:0;z-index:2;pointer-events:none;background:radial-gradient(130% 110% at 52% 46%,rgba(248,246,241,0) 52%,rgba(248,246,241,.78) 88%,#f8f6f1 100%)}
#fxd-shade{position:fixed;inset:0;z-index:3;pointer-events:none;mix-blend-mode:multiply}
#fxd-leaves{position:fixed;inset:0;z-index:4;pointer-events:none;mix-blend-mode:multiply;opacity:.085;overflow:hidden}
.fxd-cluster{position:absolute;filter:blur(6.5px);will-change:transform;animation:fxdsway var(--d) ease-in-out infinite alternate}
.fxd-cluster svg{display:block;width:100%;height:100%;overflow:visible}
.fxd-cluster .twig{transform-box:fill-box;transform-origin:0% 0%;animation:fxdflutter var(--t) ease-in-out infinite alternate}
@keyframes fxdsway{0%{transform:rotate(calc(var(--a) * -1)) translate(0,0)}100%{transform:rotate(var(--a)) translate(var(--dx),var(--dy))}}
@keyframes fxdflutter{0%{transform:rotate(-3deg)}100%{transform:rotate(4deg)}}
.fxd-panes{animation:fxddrift 26s ease-in-out infinite alternate,fxdbreathe 17s ease-in-out infinite alternate}
@keyframes fxddrift{0%{transform:translate(0,0)}100%{transform:translate(14px,6px)}}
@keyframes fxdbreathe{0%{opacity:1}100%{opacity:.8}}
html.still .fxd-cluster,html.still .twig,html.still .fxd-panes{animation:none!important}
@media (prefers-reduced-motion:reduce){.fxd-cluster,.fxd-cluster .twig,.fxd-panes{animation:none}}`;
  const phone = () => innerWidth <= 760;
  function rng(seed) { let x = 0; for (const ch of seed) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
  const leafPath = (len, wid) => `M0,0 C${wid * .9},${len * .18} ${wid},${len * .62} 0,${len} C${-wid},${len * .62} ${-wid * .9},${len * .18} 0,0 Z`;

  function light() {
    const W = innerWidth, H = innerHeight;
    const O = phone() ? [W * .02, -H * .06] : [W * .2, -H * .1], A = phone() ? [W * .9, H * .06] : [W * .56, H * .1], B = phone() ? [-W * .2, H * 1.12] : [-W * .15, H * 1.18];
    const P = (u, v) => [O[0] + u * A[0] + v * B[0], O[1] + u * A[1] + v * B[1]];
    const poly = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)].map(p => p.map(n => n.toFixed(0)).join(',')).join(' ');
    const blur = Math.round(Math.min(W, H) * .028);
    const l = document.getElementById('fxd-light'), s = document.getElementById('fxd-shade');
    [l, s].forEach(n => { n.setAttribute('viewBox', `0 0 ${W} ${H}`); n.setAttribute('width', W); n.setAttribute('height', H); });
    l.innerHTML = `<defs><filter id="fxdlb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${blur}"/></filter>
      <radialGradient id="fxdlg" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#fffaf0" stop-opacity=".78"/><stop offset="1" stop-color="#fff6e6" stop-opacity=".5"/></radialGradient></defs>
      <g class="fxd-panes" filter="url(#fxdlb)"><polygon points="${poly}" fill="url(#fxdlg)"/></g>`;
    s.innerHTML = `<defs><filter id="fxdsb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${blur}"/></filter>
      <mask id="fxdsm"><rect width="${W}" height="${H}" fill="#fff"/><g class="fxd-panes" filter="url(#fxdsb)"><polygon points="${poly}" fill="#000"/></g></mask></defs>
      <rect width="${W}" height="${H}" fill="#b09e7a" opacity=".22" mask="url(#fxdsm)"/>`;
  }

  function leaves() {
    const host = document.getElementById('fxd-leaves'); host.innerHTML = '';
    const W = innerWidth, H = innerHeight;
    const specs = phone() ? [
      { x: .42, y: -.06, w: .8, rot: 118, d: 11, a: 2.2, seed: 'p1', n: 9 },
      { x: .62, y: .30, w: .62, rot: 150, d: 14, a: 1.8, seed: 'p2', n: 7 }
    ] : [
      { x: .60, y: -.10, w: .42, rot: 128, d: 11, a: 2.4, seed: 'c1', n: 11 },
      { x: .78, y: .18, w: .34, rot: 156, d: 14, a: 1.8, seed: 'c2', n: 9 },
      { x: .38, y: -.14, w: .30, rot: 102, d: 9.5, a: 2.8, seed: 'c3', n: 8 },
      { x: .70, y: .56, w: .36, rot: 170, d: 13, a: 2.0, seed: 'c4', n: 9 }
    ];
    specs.forEach(sp => {
      const R = rng(sp.seed), size = sp.w * W, d = document.createElement('div');
      d.className = 'fxd-cluster';
      d.style.cssText = `left:${sp.x * W}px;top:${sp.y * H}px;width:${size}px;height:${size}px;--d:${sp.d}s;--a:${sp.a}deg;--dx:${R() * 14 - 7}px;--dy:${R() * 10 - 3}px;animation-delay:${-R() * sp.d}s`;
      const L = 600, by = t => Math.sin(t * 2.4) * L * .06;
      let svg = `<svg viewBox="0 0 ${L} ${L}"><g transform="rotate(${sp.rot - 90} 0 0)"><path d="M0,0 Q${L * .45},${L * .12} ${L * .95},${by(1)}" stroke="#2c2f1e" stroke-width="${7 + R() * 3}" fill="none" stroke-linecap="round"/>`;
      for (let i = 0; i < sp.n; i++) {
        const t = .12 + .84 * i / sp.n + R() * .04, x = t * L * .95, y = by(t) + L * .12 * Math.sin(t * Math.PI) * .9;
        const side = i % 2 ? 1 : -1, ang = side * (38 + R() * 30), len = L * (.13 + R() * .09), wid = len * (.2 + R() * .1), tl = L * (.02 + R() * .04);
        svg += `<g class="twig" style="--t:${(5 + R() * 4).toFixed(1)}s;animation-delay:${(-R() * 6).toFixed(1)}s" transform="translate(${x.toFixed(0)},${y.toFixed(0)}) rotate(${ang.toFixed(0)})">
          <path d="M0,0 L${tl.toFixed(0)},0" stroke="#2c2f1e" stroke-width="3"/><path transform="translate(${tl.toFixed(0)},0) rotate(-90)" d="${leafPath(len, wid)}" fill="#2c2f1e"/>`;
        if (R() > .45) svg += `<path transform="translate(${(tl * .4).toFixed(0)},0) rotate(${(-90 + side * 55).toFixed(0)})" d="${leafPath(len * .75, wid * .85)}" fill="#2c2f1e"/>`;
        svg += `</g>`;
      }
      d.innerHTML = svg + `</g></svg>`;
      host.appendChild(d);
    });
  }

  function mount() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    if (new URLSearchParams(location.search).has('still')) document.documentElement.classList.add('still');
    const wrap = document.createElement('div');
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = `<div id="fxd-desk"><svg id="fxd-grain" preserveAspectRatio="none" viewBox="0 0 1000 1000">
      <filter id="fxdwood" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0011 0.022" numOctaves="4" seed="7"/>
      <feColorMatrix values="0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .32  0 0 0 -1.6 1.05"/></filter>
      <rect width="1000" height="1000" filter="url(#fxdwood)" opacity=".28"/></svg></div>
      <svg id="fxd-light"></svg><div id="fxd-haze"></div><svg id="fxd-shade"></svg><div id="fxd-leaves"></div>`;
    document.body.prepend(wrap);   // the page's own content sits above it at z-index 5 or more
    light(); leaves();
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { light(); leaves(); }, 160); });
  }
  window.FXDesk = { mount };
})();

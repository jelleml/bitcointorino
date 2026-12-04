'use client'

import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Reveal } from '@/components/fx/reveal'

// Seconds for one full pass over the partner list
const LOOP_SECONDS = 40
// Pixels the pointer must travel before a press becomes a drag instead of a click
const DRAG_THRESHOLD = 5

export function Partners() {
  const t = useTranslations('Partners');

  // height = altezza in px dell'immagine, calcolata perché tutti i loghi abbiano la stessa area visiva:
  // a parità di area un logo stretto e alto cresce in altezza, uno largo si abbassa; i loghi pieni
  // (Blox, ToTeM) sono leggermente ridotti, quelli a filo sottile (Osservatorio, BitCuneo) ingranditi.
  // Polo ICT è una scritta molto larga: la sua altezza è limitata dalla larghezza della card.
  // Per BitCuneo, BTCPay e Club Orange l'altezza compensa anche il margine trasparente dentro al file.
  // label: testo sotto al logo, se diverso dal nome (es. per andare a capo)
  const partners: { name: string; label?: string; logo: string; darkLogo?: string; height: number; invertDark?: boolean; href: string }[] = [
    { name: "Plan B Network", logo: "/partners/logo-plan-b-network.svg?v=2", height: 90, href: "https://planb.network" },
    { name: "Blox Space", logo: "/partners/logo-blox.svg?v=2", height: 66, invertDark: true, href: "https://linkedin.com/company/blox-space" },
    { name: "BitCuneo", logo: "/partners/logo-bitcuneo.svg?v=3", height: 93, href: "https://bitcuneo.it" },
    { name: "BitBox", logo: "/partners/logo-bitbox.svg?v=2", height: 74, invertDark: true, href: "https://bitbox.swiss" },
    { name: "BitPolito", logo: "/partners/logo-bitpolito.svg", height: 66, invertDark: true, href: "https://t.me/bitpolito" },
    { name: "Osservatorio Bitcoin PoliTO", logo: "/partners/logo-osservatorio-bitcoin.svg?v=2", height: 74, invertDark: true, href: "https://crypto.polito.it/bitcoin" },
    { name: "CrypTO — PoliTO", logo: "/partners/logo-cyrpto-light.png", darkLogo: "/partners/logo-cyrpto-dark.png", height: 96, href: "https://crypto.polito.it/" },
    { name: "BTCPay Server Italia", logo: "/partners/logo-btcpay-server.svg?v=2", height: 96, href: "https://btcpayserver.org" },
    { name: "Bitcoin4Business", logo: "/partners/logo-b4b.svg?v=2", height: 76, invertDark: true, href: "https://www.bitcoin4business.it" },
    { name: "TaxCare", logo: "/partners/logo-taxcare.svg", height: 74, invertDark: true, href: "https://www.taxcare.it" },
    { name: "Club Orange", logo: "/partners/logo-orange-club.svg", height: 74, href: "https://www.cluborange.org" },
    { name: "Polo di Innovazione ICT", logo: "/partners/logo-polo-ict.svg", height: 19, invertDark: true, href: "https://poloinnovazioneict.org/" },
    { name: "ToTeM — Torino Tech Map", logo: "/partners/logo-totem.png?v=2", height: 60, href: "https://torinotechmap.it" },
    { name: "₿arattolo", logo: "/partners/logo-barattolo.png", height: 76, href: "https://barattolo.store/" },
    { name: "BitVault", logo: "/partners/logo-bitvault.svg", height: 40, invertDark: true, href: "https://www.bitvault.sv/" },
    { name: "SatsList", logo: "/partners/logo-satslist.svg", darkLogo: "/partners/logo-satslist-dark.svg", height: 80, href: "https://satslist.shop/" },
    { name: "Bull Bitcoin", logo: "/partners/logo-bullbitcoin.svg", height: 80, href: "https://www.bullbitcoin.com/" },
    { name: "Bringin", logo: "/partners/logo-bringin.svg?v=2", height: 80, href: "https://bringin.app/" },
  ]

  const trackRef = useRef<HTMLDivElement>(null)
  const offset = useRef(0)
  const paused = useRef(false)
  const drag = useRef<{ startX: number; startOffset: number; pointerId: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  // Logos load only when the section gets close to the viewport, so they don't compete with the hero.
  // (loading="lazy" can't be used: logos clipped by the carousel would pop in while scrolling past)
  const [logosNear, setLogosNear] = useState(false)

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setLogosNear(true)
        io.disconnect()
      }
    }, { rootMargin: '800px 0px' })
    io.observe(track)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    // The track holds two identical copies, so wrapping by half its width is seamless.
    // Width is cached (reading scrollWidth every frame would force a layout each time)
    let half = track.scrollWidth / 2
    const ro = new ResizeObserver(() => { half = track.scrollWidth / 2 })
    ro.observe(track)

    let frame = 0
    let last = 0
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0
      last = now
      if (reducedMotion.matches) {
        track.style.transform = ''
      } else {
        if (!paused.current && !drag.current) offset.current -= (half / LOOP_SECONDS) * dt
        if (half > 0) offset.current = ((offset.current % half) - half) % half
        track.style.transform = `translate3d(${offset.current}px, 0, 0)`
      }
      frame = requestAnimationFrame(tick)
    }

    // Runs only while the carousel is on screen
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !frame) {
        last = 0
        frame = requestAnimationFrame(tick)
      } else if (!entry.isIntersecting && frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
    })
    io.observe(track)

    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    drag.current = { startX: e.clientX, startOffset: offset.current, pointerId: e.pointerId, moved: false }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    const dx = e.clientX - d.startX
    if (!d.moved && Math.abs(dx) > DRAG_THRESHOLD) {
      d.moved = true
      // Capture only once it is a real drag, otherwise plain clicks would lose their link target
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    if (d.moved) offset.current = d.startOffset + dx
  }

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    suppressClick.current = d.moved
    drag.current = null
  }

  const onClickCapture = (e: React.MouseEvent) => {
    if (suppressClick.current) {
      e.preventDefault()
      e.stopPropagation()
      suppressClick.current = false
    }
  }

  return (
    <section
      id="partner"
      className="relative isolate overflow-hidden py-16 md:py-32 bg-gray-50 dark:bg-muted scroll-mt-16"
    >
      <div aria-hidden="true" className="dot-pattern absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <div className="container mx-auto px-4">
        <Reveal className="text-center mb-14">
          <h2 className="text-3xl md:text-6xl font-bold tracking-tight">
            <span className="text-gradient">{t('title')}</span>
          </h2>
        </Reveal>

        {/* Two identical copies side by side: translating by -50% loops seamlessly */}
        <div
          className="relative overflow-hidden py-3 select-none cursor-grab active:cursor-grabbing touch-pan-y motion-reduce:cursor-auto [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
          onMouseEnter={() => { paused.current = true }}
          onMouseLeave={() => { paused.current = false }}
          onFocus={() => { paused.current = true }}
          onBlur={() => { paused.current = false }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={onClickCapture}
        >
          <div ref={trackRef} className="flex w-max will-change-transform motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center">
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                aria-hidden={copy === 1 ? true : undefined}
                className={`flex shrink-0 gap-8 pr-8 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:pr-0 ${copy === 1 ? 'motion-reduce:hidden' : ''}`}
              >
                {partners.map((partner) => (
                  <li
                    key={partner.name}
                    className="w-48 shrink-0 flex items-center justify-center p-6 bg-white/80 dark:bg-card/70 backdrop-blur rounded-2xl border border-gray-200 dark:border-border shadow-sm hover:border-bitcoin-blue/50 hover:shadow-xl hover:shadow-bitcoin-blue/15 hover:-translate-y-1 transition-all duration-300 group"
                  >
                    <a
                      href={partner.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={copy === 1 ? -1 : undefined}
                      draggable={false}
                      className="text-center block w-full h-full"
                    >
                      <div className="w-full h-24 mx-auto mb-3 flex items-center justify-center group-hover:scale-110 transition-transform">
                        {[partner.logo, partner.darkLogo].map((src, i) => src && (
                          <img
                            key={src}
                            src={logosNear ? src : undefined}
                            decoding="async"
                            draggable={false}
                            alt={i === 0 ? `${partner.name} logo` : ''}
                            style={{ height: partner.height }}
                            className={`w-auto max-w-none object-contain ${i === 1 ? 'hidden dark:block' : partner.darkLogo ? 'dark:hidden' : ''} ${i === 0 && partner.invertDark ? 'dark:brightness-0 dark:invert' : ''}`}
                          />
                        ))}
                      </div>
                      <div className="text-sm font-medium text-muted-foreground group-hover:text-bitcoin-blue transition-colors break-words hyphens-auto whitespace-pre-line">
                        {partner.label ?? partner.name}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>

        <div className="text-center mt-12">
          <p className="text-muted-foreground">
            {t('becomePartner')}{" "}
            <a
              href="mailto:info@bitcointorino.to"
              className="nav-link inline-block py-1 text-bitcoin-blue font-bold dark:text-[#93C2F7]"
            >
              {t('contactUs')}
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}

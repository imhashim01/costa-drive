import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { assetUrl } from '../../config/site.js';
import { IMAGES_VERSION, WEBP_IMAGES } from '../../config/webpImages.js';

/**
 * Image with the prototype's navy/gold gradient fallback: if the photo is missing or fails,
 * the gradient shows instead of a broken image.
 */
export function SmartImage({ src, alt = '', className = '', wrapperClassName = '', eager = false, ...props }) {
  const [state, setState] = useState(src ? 'loading' : 'error');
  // Site photos (/images/…) carry a version number: replacing a photo never leaves visitors with an old saved copy.
  const v = (u) => (u && src?.startsWith('/images/') ? `${u}?v=${IMAGES_VERSION}` : u);
  const url = v(assetUrl(src));
  // Site photos have a ~50% smaller WebP copy (less data transfer); other browsers get the JPG.
  const webp = WEBP_IMAGES.has(src) ? v(assetUrl(src.replace(/\.jpe?g$/i, '.webp'))) : null;
  // Don't add `relative` when the caller positions the wrapper absolutely: with both classes the
  // winner depends on CSS order, and a `relative` wrapper without height collapses to 0 px.
  const position = /(^|\s)!?(absolute|fixed)(\s|$)/.test(wrapperClassName) ? '' : 'relative';
  // Reset when the image changes (e.g. content arrives from the API or the admin uploads a new one).
  useEffect(() => setState(src ? 'loading' : 'error'), [src]);
  const img = (
    <img
      src={url}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : undefined}
      ref={(el) => {
        // Cached images can finish loading before React attaches onLoad.
        if (el?.complete && el.naturalWidth > 0 && state === 'loading') setState('loaded');
      }}
      onLoad={() => setState('loaded')}
      onError={() => setState('error')}
      className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${state === 'loaded' ? 'opacity-100' : 'opacity-0'} ${className}`}
      {...props}
    />
  );
  return (
    <div className={`img-fallback ${position} overflow-hidden ${wrapperClassName}`}>
      {url &&
        state !== 'error' &&
        (webp ? (
          <picture>
            <source type="image/webp" srcSet={webp} />
            {img}
          </picture>
        ) : (
          img
        ))}
    </div>
  );
}

/** Fade-up on scroll, as in the prototype. Respects prefers-reduced-motion. */
export function Reveal({ children, delay = 0, y = 22, className = '', as = 'div' }) {
  const reduce = useReducedMotion();
  const C = motion[as] || motion.div;
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <C
      className={className}
      initial={{ opacity: 0.001, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </C>
  );
}

export function SectionHeading({ eyebrow, title, text, light = false, className = '', as: H = 'h2' }) {
  return (
    <div className={`max-w-2xl ${className}`}>
      {eyebrow && (
        <Reveal>
          <p className={`mb-4 inline-flex items-center gap-2.5 text-[14px] font-bold ${light ? 'text-gold' : 'text-gold-600'}`}>
            <span className="h-px w-7 bg-current" />
            {eyebrow}
          </p>
        </Reveal>
      )}
      <Reveal delay={0.05}>
        <H className={`text-[34px] leading-[1.06] font-extrabold tracking-[-0.025em] text-balance md:text-[48px] ${light ? 'text-white' : 'text-navy'}`}>{title}</H>
      </Reveal>
      {text && (
        <Reveal delay={0.1}>
          <p className={`mt-5 text-[17px] leading-relaxed text-pretty ${light ? 'text-white/70' : 'text-muted'}`}>{text}</p>
        </Reveal>
      )}
    </div>
  );
}

export function DemoBadge({ children, className = '' }) {
  return <span className={`rounded-full bg-gold-100 px-3 py-1 text-[12px] font-bold text-navy ${className}`}>{children}</span>;
}

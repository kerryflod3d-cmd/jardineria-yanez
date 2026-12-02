import contact from '../content/contact.json';

// Los datos de contacto proceden del CMS; los metadatos técnicos se mantienen aquí.
export const site = {
  name: 'Jardinería Yáñez',
  url: (process.env.SITE_URL || 'https://jardineria-yanez.vercel.app').replace(/\/$/,''),
  description: 'Servicios de jardinería, mantención de césped, poda y cuidado de áreas verdes en Retiro, Linares, Parral y sectores cercanos de la Región del Maule.',
  phoneLabel: contact.phone.replace(/^(\+56)(9)(\d{4})(\d{4})$/, '$1 $2 $3 $4'),
  phoneE164: contact.phone,
  whatsappNumber: contact.phone.slice(1),
  email: contact.email,
  instagram: contact.instagram,
  locality: 'Retiro',
  region: 'Región del Maule',
  country: 'CL',
} as const;

export const whatsappUrl = (message = 'Hola, quisiera consultar por un servicio de jardinería.') =>
  `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(message)}`;

export const navigation = [
  { label: 'Servicios', href: '#servicios' },
  { label: 'Testimonios', href: '#testimonios' },
  { label: 'Cobertura', href: '#cobertura' },
] as const;

export const mobileNavigation = [
  { label: 'Inicio', href: '' },
  ...navigation,
  { label: 'Contacto', href: '#contacto' },
] as const;

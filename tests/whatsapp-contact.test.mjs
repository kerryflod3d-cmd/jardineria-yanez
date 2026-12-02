import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildWhatsAppInquiry } from '../src/lib/whatsapp-message.mjs';

test('la consulta contiene nombre, servicio y mensaje sin datos añadidos', () => {
  assert.equal(
    buildWhatsAppInquiry({ name: '  Ana   Pérez ', service: 'Poda ornamental', message: '  Quiero cotizar una poda.  ' }),
    'Hola, soy Ana Pérez.\nServicio: Poda ornamental\nConsulta: Quiero cotizar una poda.'
  );
});

test('no genera consultas sin los tres datos requeridos', () => {
  assert.throws(() => buildWhatsAppInquiry({ name: '', service: 'Poda', message: 'Hola' }), TypeError);
  assert.throws(() => buildWhatsAppInquiry({ name: 'Ana', service: '', message: 'Hola' }), TypeError);
  assert.throws(() => buildWhatsAppInquiry({ name: 'Ana', service: 'Poda', message: '  ' }), TypeError);
});

test('la cotización activa prepara WhatsApp sin pedir datos innecesarios', () => {
  const contact = readFileSync('src/components/cinematic/Closing.astro', 'utf8');
  assert.match(contact, /id="contact-form"/);
  assert.match(contact, /name="name"/);
  assert.match(contact, /name="locality"/);
  assert.match(contact, /name="message"/);
  assert.match(contact, /buildWhatsAppInquiry/);
  assert.match(contact, /window\.location\.assign\('https:\/\/wa\.me\//);
  assert.doesNotMatch(contact, /formsubmit\.co|name="email"|name="phone"/);
  const reviews = readFileSync('src/components/cinematic/Reviews.astro', 'utf8');
  assert.match(reviews, /formsubmit\.co/);
});

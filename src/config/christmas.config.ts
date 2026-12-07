import type { ChristmasTemplateConfig } from '../types/christmas';

export const christmasConfig: ChristmasTemplateConfig = {
  recipientName: 'Nurani Yuningtyas',
  senderName: 'Your Man',
  occasionLabel: '25 Desember',
  musicSrc: '/audio/backsound.mp3',
  letterHeading: 'Merry Christmas, Nurani Yuningtyas.',
  letterParagraphs: [
    'Haii sayangku, semoga Natal tahun ini terasa hangat, damai, dan penuh hal baik buat kamu. Thank you for staying by my side through all the quiet days, random laughs, and busy weeks.',
    'Aku bikin halaman kecil ini khusus buat kamu buka kapan saja dari HP. Selain surat pendek ini, di bawah ada pohon Natal kecil yang bisa kamu susun, nyalakan lampunya, dan hias sesuka hati.',
    'Keep smiling and take care of yourself. Wishing you a cozy, gentle Christmas and a brighter year ahead together.',
  ],
  closingLine: 'With all my love,',
  photos: [
    {
      id: 'photo-1',
      src: '/photos/ayy1.jpg',
      caption: 'Little moments worth keeping.',
      dateLabel: '01 / 06',
    },
    {
      id: 'photo-2',
      src: '/photos/ayy2.webp',
      caption: 'Favoritku setiap kali lihat kamu senyum.',
      dateLabel: '02 / 06',
    },
    {
      id: 'photo-3',
      src: '/photos/ayy3.jpg',
      caption: 'Another warm frame to remember.',
      dateLabel: '03 / 06',
    },
    {
      id: 'photo-4',
      src: '/photos/ayy4.jpg',
      caption: 'Hari biasa yang selalu terasa spesial bareng kamu.',
      dateLabel: '04 / 06',
    },
    {
      id: 'photo-5',
      src: '/photos/ayy5.jpg',
      caption: 'One of my favorite snapshots of us.',
      dateLabel: '05 / 06',
    },
    {
      id: 'photo-6',
      src: '/photos/ayy6.jpg',
      caption: 'Simpan terus cerita kita tahun ini.',
      dateLabel: '06 / 06',
    },
  ],
  defaultTree: {
    tiers: 4,
    snowDusted: true,
    stand: 'terracotta',
    theme: 'nordic-spruce',
    lightsOn: true,
    lightColor: 'warm-amber',
    lightPattern: 'twinkle',
    topper: 'star',
    ornaments: [
      { id: 'init-1', kind: 'bauble-crimson', x: 148, y: 155, rotation: -6 },
      { id: 'init-2', kind: 'bauble-gold', x: 178, y: 175, rotation: 5 },
      { id: 'init-3', kind: 'candy-cane', x: 132, y: 225, rotation: -12 },
      { id: 'init-4', kind: 'ribbon-bow', x: 192, y: 240, rotation: 8 },
      { id: 'init-5', kind: 'brass-bell', x: 158, y: 280, rotation: -4 },
    ],
  },
};

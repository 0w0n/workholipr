export type Notice = {
  id: number;
  title: string;
  content: string;
  date: string;
  category: 'general' | 'maintenance' | 'event';
  isPinned: boolean;
};

export const MOCK_NOTICES: Notice[] = [
  {
    id: 1,
    title: 'Pool Maintenance Notice',
    content: 'The outdoor pool will be temporarily closed for maintenance on June 25–26. We apologize for the inconvenience and appreciate your understanding. The indoor pool remains open during this period.',
    date: 'Jun 20, 2026',
    category: 'maintenance',
    isPinned: true,
  },
  {
    id: 2,
    title: 'Summer Gala Evening – June 30',
    content: 'Join us for our exclusive Summer Gala Evening on June 30th at 7 PM in the Grand Ballroom. Enjoy live music, a curated menu, and complimentary welcome drinks. Formal attire is requested.',
    date: 'Jun 18, 2026',
    category: 'event',
    isPinned: false,
  },
  {
    id: 3,
    title: 'Updated Check-in & Check-out Times',
    content: 'Starting July 1, our check-in time will be updated to 3:00 PM and check-out to 12:00 PM. Early check-in and late check-out may be available upon request, subject to availability.',
    date: 'Jun 15, 2026',
    category: 'general',
    isPinned: false,
  },
];

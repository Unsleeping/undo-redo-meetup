import type { Food, User } from './domain';

export const users: User[] = [
  { id: 'maya', name: 'Maya Chen', handle: '@maya', role: 'Product', initials: 'MC', color: '#df6b55' },
  { id: 'omar', name: 'Omar Haddad', handle: '@omar', role: 'Design', initials: 'OH', color: '#6f62d9' },
  { id: 'ines', name: 'Ines Silva', handle: '@ines', role: 'Data', initials: 'IS', color: '#278f78' },
  { id: 'noah', name: 'Noah Brooks', handle: '@noah', role: 'Frontend', initials: 'NB', color: '#d59a2f' },
  { id: 'aya', name: 'Aya Cohen', handle: '@aya', role: 'Growth', initials: 'AC', color: '#c05f96' },
  { id: 'liam', name: 'Liam Walsh', handle: '@liam', role: 'Platform', initials: 'LW', color: '#4e87bd' },
];

export const foods: Food[] = [
  { id: 'ramen', name: 'Ramen', emoji: '🍜', family: 'Comfort' },
  { id: 'tacos', name: 'Tacos', emoji: '🌮', family: 'Street' },
  { id: 'sushi', name: 'Sushi', emoji: '🍣', family: 'Fresh' },
  { id: 'curry', name: 'Curry', emoji: '🍛', family: 'Spiced' },
  { id: 'pizza', name: 'Pizza', emoji: '🍕', family: 'Classic' },
  { id: 'salad', name: 'Green bowl', emoji: '🥗', family: 'Light' },
  { id: 'dumplings', name: 'Dumplings', emoji: '🥟', family: 'Shared' },
  { id: 'gelato', name: 'Gelato', emoji: '🍨', family: 'Sweet' },
];

const seededPreferences: Record<string, string[]> = {
  maya: ['sushi', 'salad'],
  omar: ['tacos'],
  ines: ['curry', 'dumplings'],
  noah: ['pizza'],
  aya: ['ramen'],
  liam: ['gelato', 'tacos'],
};

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));

const deterministicLatency = (key: string, minimum: number, spread: number) => {
  const hash = [...key].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return minimum + (hash % spread);
};

export async function fetchUsers(): Promise<User[]> {
  await wait(650);
  return users;
}

export async function fetchFoods(): Promise<Food[]> {
  await wait(420);
  return foods;
}

export async function fetchPreferences(userId: string): Promise<string[]> {
  await wait(deterministicLatency(userId, 700, 850));
  return [...(seededPreferences[userId] ?? [])];
}

export async function persistPreference(userId: string, foodId: string): Promise<void> {
  await wait(deterministicLatency(`${userId}:${foodId}`, 1_050, 1_250));
}

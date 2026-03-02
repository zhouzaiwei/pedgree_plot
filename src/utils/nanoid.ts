const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function nanoid(size = 12): string {
  let id = '';
  const length = ALPHABET.length;
  for (let i = 0; i < size; i += 1) {
    const index = Math.floor(Math.random() * length);
    id += ALPHABET[index];
  }
  return id;
}


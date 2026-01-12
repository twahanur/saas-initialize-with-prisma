export default function slugify(input: string): string {
  if (!input) return '';
  return input
    .toString()
    .normalize('NFKD')
    .replace(/\s+/g, '-') // Replace spaces with -
    .replace(/[^a-zA-Z0-9-_.]/g, '') // Remove invalid chars
    .replace(/-+/g, '-') // Collapse dashes
    .replace(/^-+|-+$/g, '') // Trim dashes
    .toLowerCase();
}

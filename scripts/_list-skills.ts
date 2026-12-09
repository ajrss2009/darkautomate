import { BUILTIN_SKILLS } from '../src/main/skills-builtin';

const rows = BUILTIN_SKILLS.map((k) => ({
  id: k.id,
  name: k.name,
  description: k.description,
  routeId: k.routeId,
  aspect: k.aspect,
  durationSec: k.durationSec,
  appearance: k.appearance,
  tags: (k as unknown as { tags?: string[] }).tags,
}));
process.stdout.write(JSON.stringify(rows, null, 2));

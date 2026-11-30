import type { Metadata } from 'next';
import { PlayExperience } from '@/components/ui/PlayExperience';

export const metadata: Metadata = { title: 'Играть' };

export default function PlayPage() {
  return <PlayExperience />;
}

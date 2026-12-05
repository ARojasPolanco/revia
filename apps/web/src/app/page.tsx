import { cookies } from 'next/headers';
import { StartupIntro } from '@/components/loading/StartupIntro';
import { HomeContent } from './home-content';

export default async function HomePage() {
  const cookieStore = await cookies();
  const introSeen = cookieStore.get('rebia_intro')?.value === '1';

  return (
    <>
      <StartupIntro initialActive={!introSeen} />
      <HomeContent />
    </>
  );
}

import { useSession } from '../../src/auth/session';
import { ProfileView } from '../../src/components/ProfileView';

export default function MeScreen() {
  const { me } = useSession();
  return me ? <ProfileView handle={me.handle} /> : null;
}

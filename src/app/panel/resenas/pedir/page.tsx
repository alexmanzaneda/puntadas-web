import InviteForm from '@/components/panel/InviteForm';
import { requireAdmin } from '@/lib/panel';

export default async function NewInvitePage() {
  await requireAdmin();

  return (
    <main className="pt-6">
      <InviteForm />
    </main>
  );
}
